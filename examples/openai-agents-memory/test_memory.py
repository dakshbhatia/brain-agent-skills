"""Real runner and tool, scripted model, temporary local store. No provider calls."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from copy import deepcopy
from unittest.mock import patch

os.environ["BRAIN_TELEMETRY_DISABLED"] = "1"
os.environ["OPENAI_AGENTS_DISABLE_TRACING"] = "1"
os.environ.pop("BRAIN_API_KEY", None)
os.environ.pop("OPENAI_API_KEY", None)

from agents import Model, ModelResponse, Usage
from brain import Brain
from openai.types.responses import ResponseFunctionToolCall, ResponseOutputMessage, ResponseOutputText

from memory import answer

FACT = "My usual coffee is an iced oat latte."
QUESTION = "Is my usual coffee on the menu?"
REPLY = "Yes, the iced oat latte is available."


class ScriptedModel(Model):
    def __init__(self, *, partial=False):
        self.calls = []
        self.partial = partial

    async def get_response(self, system_instructions, input, **kwargs):
        self.calls.append((system_instructions, deepcopy(input)))
        if len(self.calls) == 1:
            item = ResponseFunctionToolCall(
                type="function_call", name="menu", arguments="{}", call_id="menu_1"
            )
        else:
            item = ResponseOutputMessage(
                id="msg_1", type="message", role="assistant",
                status="incomplete" if self.partial else "completed",
                content=[ResponseOutputText(
                    type="output_text", annotations=[], text="Yes, the" if self.partial else REPLY
                )],
            )
        return ModelResponse(output=[item], usage=Usage(), response_id=None)

    async def stream_response(self, *args, **kwargs):
        raise NotImplementedError("This example tests non-streaming responses")


class TestRunner(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        # The writer exits before the next session starts.
        subprocess.run([sys.executable, "-I", "-c", """
import sys
from brain import Brain
app = Brain(project="coffee", local_path=sys.argv[1])
app.remember([{"role": "user", "content": sys.argv[2]}], user="ada")
""", root.name, FACT], check=True)
        self.store = Brain(project="coffee", local_path=root.name)

    async def test_memory_across_tool_calls(self):
        model = ScriptedModel()
        with patch.object(self.store, "recall", wraps=self.store.recall) as read, \
             patch.object(self.store, "remember", wraps=self.store.remember) as write:
            text, citations, receipt = await answer(self.store, model, user="ada", question=QUESTION)
        read.assert_called_once_with(QUESTION, user="ada")
        write.assert_called_once()
        self.assertEqual(len(model.calls), 2)
        for instructions, items in model.calls:
            self.assertNotIn(FACT, instructions)
            user_inputs = [i["content"] for i in items if i.get("role") == "user"]
            self.assertEqual([json.loads(x) for x in user_inputs], [{"question": QUESTION, "quotes": [FACT]}])
        result = model.calls[1][1][-1]
        self.assertEqual(result["type"], "function_call_output")
        self.assertEqual(result["call_id"], "menu_1")
        self.assertIn("espresso", str(result["output"]))
        self.assertEqual(text, REPLY)
        self.assertEqual(citations[0].open()["original"]["text"], FACT)
        self.assertEqual(len(receipt.saved), 2)
        self.assertCountEqual([(m["role"], m["content"]) for m in self.store.export(user="ada")],
                              [("user", FACT), ("user", QUESTION), ("assistant", REPLY)])

    async def test_second_user_and_incomplete_reply(self):
        model = ScriptedModel(partial=True)
        with self.assertRaisesRegex(ValueError, "No complete answer"):
            await answer(self.store, model, user="ben", question=QUESTION)
        self.assertEqual(len(model.calls), 2)
        for _, items in model.calls:
            self.assertNotIn(FACT, str(items))
        self.assertEqual(self.store.export(user="ben"), [])

    async def test_unknown_outcome_is_not_retried(self):
        with patch.object(self.store, "remember", side_effect=TimeoutError) as write:
            with self.assertRaises(TimeoutError):
                await answer(self.store, ScriptedModel(), user="ada", question=QUESTION)
            write.assert_called_once()
