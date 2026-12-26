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

from memory import CoffeeAgent


FACT = "My usual coffee is an iced oat latte."
QUESTION = "Is my usual coffee on the menu?"
REPLY = "Yes, the iced oat latte is available."


class ScriptedModel(GenericFakeChatModel):
    _calls: list = PrivateAttr(default_factory=list)

    def bind_tools(self, tools, **kwargs):
        return self

    def _generate(self, messages, **kwargs):
        self._calls.append(list(messages))
        return super()._generate(messages, **kwargs)


def responses(partial=False):
    yield AIMessage(content="", tool_calls=[{"name": "menu", "args": {}, "id": "menu_1"}])
    yield AIMessage(content="Yes, the" if partial else REPLY,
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
app = Brain(project="coffee", local_path=sys.argv[1])
app.remember([{"role": "user", "content": sys.argv[2]}], user="user_123")
""", root.name, FACT], check=True)
        self.store = Brain(project="coffee", local_path=root.name)

    def test_tool_step_and_second_user_on_the_same_graph(self):
        model = ScriptedModel(messages=iter([*responses(), *responses(partial=True)]))
        agent = CoffeeAgent(self.store, model, authorize=allow_fixture)
        with patch.object(self.store, "recall", wraps=self.store.recall) as read, \
             patch.object(self.store, "remember", wraps=self.store.remember) as write:
            text, citations, receipt = agent.answer(user="user_123", question=QUESTION)
        read.assert_called_once_with(QUESTION, user="user_123")
        write.assert_called_once()
        self.assertEqual(text, REPLY)
        self.assertEqual(len(model._calls), 2)
        for messages in model._calls:
            prompts = [m.content for m in messages if isinstance(m, HumanMessage)]
            self.assertEqual(len(prompts), 2)
            self.assertEqual(json.loads(prompts[0]), {"saved_quotes": [FACT]})
            self.assertEqual(prompts[1], QUESTION)
            self.assertNotIn(FACT, str([m.content for m in messages if isinstance(m, SystemMessage)]))
        tool = model._calls[1][-1]
        self.assertIsInstance(tool, ToolMessage)
        self.assertEqual(tool.tool_call_id, "menu_1")
        self.assertIn("espresso", str(tool.content))
        self.assertEqual(citations[0].open()["original"]["text"], FACT)
        self.assertEqual(len(receipt.saved), 2)
        self.assertCountEqual([(m["role"], m["content"]) for m in self.store.export(user="user_123")],
                              [("user", FACT), ("user", QUESTION), ("assistant", REPLY)])
        with self.assertRaisesRegex(ValueError, "No complete answer"):
            agent.answer(user="user_456", question=QUESTION)
        self.assertEqual(len(model._calls), 4)
        for messages in model._calls[2:]:
            self.assertEqual([m.content for m in messages if isinstance(m, HumanMessage)], [QUESTION])
            self.assertNotIn(FACT, str(messages))
        self.assertEqual(self.store.export(user="user_456"), [])

    def test_context_is_not_written_back_to_graph_messages(self):
        model = ScriptedModel(messages=responses())
        agent = CoffeeAgent(self.store, model, authorize=allow_fixture)
        context, _ = agent.memory.prepare(user="user_123", question=QUESTION)
        result = agent.graph.invoke({"messages": [HumanMessage(content=QUESTION)]}, context=context)
        self.assertEqual([m.content for m in result["messages"] if isinstance(m, HumanMessage)], [QUESTION])
        self.assertIn(FACT, str(model._calls[1]))

    def test_unknown_outcome_is_not_retried(self):
        agent = CoffeeAgent(self.store, ScriptedModel(messages=responses()), authorize=allow_fixture)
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

                def menu() -> list[str]:
                    """Return the menu and record the permission boundary."""
                    events.append("tool")
                    return ["iced oat latte"]

                agent = CoffeeAgent(self.store, model, authorize=authorize, menu_tool=menu)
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
