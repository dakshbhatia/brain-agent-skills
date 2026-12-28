"""Real graph, middleware and tool. Only the model is scripted."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

os.environ["BRAIN_TELEMETRY_DISABLED"] = "1"
os.environ["LANGSMITH_TRACING"] = "false"
os.environ["LANGCHAIN_TRACING_V2"] = "false"
os.environ.pop("BRAIN_API_KEY", None)

from brain import Brain
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage, ToolMessage
from pydantic import PrivateAttr

from memory import DeliveryAgent


ORDER = "Deliver the walnut desk to Harbour Lane. Ring twice."
CHANGE = "Mill Road instead."
QUESTION = "Where should the walnut desk go? What should the driver do at the door?"
REPLY = "Mill Road. Ring twice."


class ScriptedModel(GenericFakeChatModel):
    _calls: list = PrivateAttr(default_factory=list)

    def bind_tools(self, tools, **kwargs):
        return self

    def _generate(self, messages, **kwargs):
        self._calls.append(list(messages))
        return super()._generate(messages, **kwargs)


def responses(partial=False):
    yield AIMessage(content="", tool_calls=[{"name": "route_status", "args": {}, "id": "route_1"}])
    yield AIMessage(content="The driver" if partial else REPLY,
                    response_metadata={"finish_reason": "length" if partial else "stop"})


def allow_fixture(user, action):
    return user in {"user_123", "user_456"} and action in {"read", "send", "save"}


class TestMemory(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        subprocess.run([sys.executable, "-I", "-c", """
import sys
from brain import Brain
app = Brain(project="delivery", local_path=sys.argv[1])
order, = app.remember([{"role": "user", "content": sys.argv[2]}], user="user_123").saved
change, = app.remember([{
    "role": "user", "content": sys.argv[3], "replaces": order.version,
}], user="user_123").saved
""", root.name, ORDER, CHANGE], check=True)
        self.store = Brain(project="delivery", local_path=root.name)

    def test_address_change_links_both_originals(self):
        # The model sees raw quotes. Read the link separately to verify which one changed.
        result = self.store.recall(QUESTION, user="user_123", include_declarations=True)
        self.assertIn("[corrects line 1]", result.text)
        self.assertEqual([c.open()["original"]["text"] for c in result.citations], [ORDER, CHANGE])

    def test_tool_step_and_second_user_on_the_same_graph(self):
        model = ScriptedModel(messages=iter([*responses(), *responses(partial=True)]))
        agent = DeliveryAgent(self.store, model, authorize=allow_fixture)
        with patch.object(self.store, "recall", wraps=self.store.recall) as read, \
             patch.object(self.store, "remember", wraps=self.store.remember) as write:
            text, citations, receipt = agent.answer(user="user_123", question=QUESTION)
        read.assert_called_once_with(QUESTION, user="user_123")
        write.assert_called_once()
        self.assertEqual(text, REPLY)
        self.assertEqual(len(model._calls), 2)
        self.assertCountEqual([c.text for c in citations], [ORDER, CHANGE])
        for messages in model._calls:
            prompts = [m.content for m in messages if isinstance(m, HumanMessage)]
            self.assertEqual(len(prompts), 2)
            self.assertEqual(json.loads(prompts[0]), {"saved_quotes": [c.text for c in citations]})
            self.assertEqual(prompts[1], QUESTION)
            system = [m.content for m in messages if isinstance(m, SystemMessage)]
            for quote in (ORDER, CHANGE):
                self.assertNotIn(quote, str(system))
                self.assertEqual(str(messages).count(quote), 1)
        tool = model._calls[1][-1]
        self.assertIsInstance(tool, ToolMessage)
        self.assertEqual(tool.tool_call_id, "route_1")
        self.assertEqual(tool.content, "All routes are open.")
        self.assertEqual([c.open()["original"]["text"] for c in citations], [c.text for c in citations])
        self.assertEqual(len(receipt.saved), 2)
        self.assertCountEqual([(m["role"], m["content"]) for m in self.store.export(user="user_123")],
                              [("user", ORDER), ("user", CHANGE), ("user", QUESTION), ("assistant", REPLY)])
        with self.assertRaisesRegex(ValueError, "No complete answer"):
            agent.answer(user="user_456", question=QUESTION)
        self.assertEqual(len(model._calls), 4)
        for messages in model._calls[2:]:
            self.assertEqual([m.content for m in messages if isinstance(m, HumanMessage)], [QUESTION])
            for quote in (ORDER, CHANGE):
                self.assertNotIn(quote, str(messages))
        self.assertEqual(self.store.export(user="user_456"), [])

    def test_context_is_not_written_back_to_graph_messages(self):
        model = ScriptedModel(messages=responses())
        agent = DeliveryAgent(self.store, model, authorize=allow_fixture)
        context, _ = agent.memory.prepare(user="user_123", question=QUESTION)
        result = agent.graph.invoke({"messages": [HumanMessage(content=QUESTION)]}, context=context)
        self.assertEqual([m.content for m in result["messages"] if isinstance(m, HumanMessage)], [QUESTION])
        for quote in (ORDER, CHANGE):
            self.assertIn(quote, str(model._calls[1]))
            self.assertNotIn(quote, str(result["messages"]))

    def test_unknown_outcome_is_not_retried(self):
        agent = DeliveryAgent(self.store, ScriptedModel(messages=responses()), authorize=allow_fixture)
        with patch.object(self.store, "remember", side_effect=TimeoutError) as write:
            with self.assertRaises(TimeoutError):
                agent.answer(user="user_123", question=QUESTION)
            write.assert_called_once()

    def test_permission_change_during_tool_call(self):
        for deny in ("read", "first send", "second send", "save", "none"):
            with self.subTest(deny=deny):
                events = []
                model = ScriptedModel(messages=responses())

                def authorize(user, action):
                    self.assertEqual(user, "user_123")
                    if action == "send":
                        action = "second send" if "tool" in events else "first send"
                    events.append(action)
                    return action != deny

                def route_status() -> str:
                    """Check the routes and record the permission boundary."""
                    events.append("tool")
                    return "All routes are open."

                agent = DeliveryAgent(self.store, model, authorize=authorize, route_tool=route_status)
                with (patch.object(self.store, "recall", wraps=self.store.recall) as read,
                      patch.object(self.store, "remember", wraps=self.store.remember) as write):
                    if deny == "none":
                        agent.answer(user="user_123", question=QUESTION)
                    else:
                        with self.assertRaises(PermissionError):
                            agent.answer(user="user_123", question=QUESTION)
                allowed = ["read", "first send", "tool", "second send", "save"]
                self.assertEqual(events, allowed if deny == "none" else allowed[:allowed.index(deny)+1])
                self.assertEqual(read.call_count, 0 if deny == "read" else 1)
                self.assertEqual(write.call_count, 1 if deny == "none" else 0)
                expected = {"read": 0, "first send": 0, "second send": 1}.get(deny, 2)
                self.assertEqual(len(model._calls), expected)
