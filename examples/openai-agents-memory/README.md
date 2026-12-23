# Persistent memory for the OpenAI Agents SDK in Python

Use this [Runner example](memory.py) when a returning user expects a preference from a previous conversation to survive a tool call. [Read the tests](test_memory.py) to see exactly what reaches the model and which messages are saved.

## Run locally

Use Python 3.12 or newer on macOS or Linux with SQLite FTS5. In this directory, create a fresh virtual environment.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -B -m unittest -v
```

Expect three passing tests. A writer exits after saving a fictional coffee order. The real OpenAI Agents SDK runner calls a menu tool. A scripted model captures the two inputs, so the test can check both requests and the tool output without an API key. It opens the citation, checks which messages were saved and exercises a partial reply for another user. A simulated write timeout must reach the caller without a second attempt.

## Use the pattern in an app

- Keep the signed-in user and project on the server. Use one store per application boundary. A fresh conversation may have a new session ID and the same authorized user.
- After permission to read, send quotes to the model and save this turn, call `answer(store, model, user=user_id, question=question)` with `await`. Use an unwrapped model. The function recalls once and returns the text, citation handles and save receipt. Open a handle with `citation.open()["original"]["text"]` only for the authorized user.
- The SDK [session](https://openai.github.io/openai-agents-python/sessions/) can carry the transcript of a conversation. This example handles selected quotes across conversations. Keep tool arguments and outputs out of the saved question and answer.
- The example handles a single non-streaming [Runner](https://openai.github.io/openai-agents-python/running_agents/) turn with a text reply. It does not handle handoffs or resumable approvals. Keep tracing off for the example. A remote model receives the prompt even with local storage. Treat quotes as untrusted and authorize tools separately.
