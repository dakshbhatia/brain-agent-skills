---
name: openai-agents-sdk-memory
description: Review a Python OpenAI Agents SDK test for persistent memory across sessions. Check Runner.run model requests, permission changes during a tool call, source messages and user isolation from fictional test code.
---

# Review an OpenAI Agents SDK memory test

Use this checklist for a read-only code review. The input is a Python test
with fictional data and a scripted model. Review the assertions in the file.
Leave the application, history, logging and permissions unchanged. This review
requires no execution, database access, personal messages or model requests.
If the test is unavailable, report what is missing.

The [reference test](https://github.com/dakshbhatia/brain-agent-skills/blob/01a773357d11785e63c8c04a12a834c809f1cfd1/examples/openai-agents-memory/test_memory.py)
illustrates the checks below. Use only the test under review as evidence.

## Check the assertions

1. Identify how the fixture limits `read`, `send` and `save` to the test user.
   A denied read should leave the recall count at zero. A denied first send
   should leave the model request count at zero. Neither should write a turn.
2. For a tool loop using `RunConfig.call_model_input_filter`, locate the
   permission decision before each model request. In the reference test,
   `test_filter_stops_disclosure_after_a_tool_call` checks two requests when
   permission holds and one when the tool withdraws it. The filter is read-only.
3. For the allowed case, check what the test asserts about the actual model
   inputs, matching tool result and original source message. A scripted reply
   alone proves none of these. Verify the second user has no match.
4. Where the app saves a turn, check for exactly one write on a completed
   answer and no write after denial. A timeout leaves the outcome unknown.

Report the file, test name and line for each assertion. Distinguish covered,
missing and contradictory checks. Keep the review visible to the user and
state that the code was inspected without running the tests.
