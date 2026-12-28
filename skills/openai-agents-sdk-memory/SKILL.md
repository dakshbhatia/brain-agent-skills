---
name: openai-agents-sdk-memory
description: Review an OpenAI Agents SDK test for memory across sessions. Inspect Python assertions about Runner.run inputs, citations, consent during tool calls and user isolation. Read fictional test code only.
---

# Review an OpenAI Agents SDK memory test

> Deliver the walnut desk to Harbour Lane. Ring twice.
>
> Mill Road instead.

The driver needs two words from each message. **Mill Road. Ring twice.**

A scripted model could give that answer without seeing either message.
Check both model requests. Did the agent still have the new address and
the instruction to ring twice after the route tool returned?

Use this checklist for a read-only code review. The input is a Python test
with fictional data and a scripted model. Review the assertions in the file.
Leave the application, history, logging and permissions unchanged. This review
requires no execution, database access, personal messages or model requests.
If the test is unavailable, report what is missing.

The [reference test](https://github.com/dakshbhatia/brain-agent-skills/blob/5195e64dd6c507f16e6363e6cce0100044e02ff6/examples/openai-agents-memory/test_memory.py)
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
   inputs, matching tool result and original message behind each citation.
   The reference filter sends the two quotes. A separate SDK read in
   `test_address_change_links_both_originals` checks which message corrects
   the other. Verify that a second user sees neither quote.
4. Where the app saves a turn, check for exactly one write on a completed
   answer and no write after denial. A timeout leaves the outcome unknown.

Report the file, test name and line for each assertion. Distinguish covered,
missing and contradictory checks. Keep the review visible to the user and
state that the code was inspected without running the tests.
