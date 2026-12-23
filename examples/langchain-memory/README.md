# Persistent memory for a LangChain agent in Python

Use [create_agent with middleware](memory.py) to carry a preference across sessions and a tool call. [Inspect the tests](test_memory.py) to see the model inputs, graph messages and saved turn separately.

## Install the read-only middleware

For a synchronous or async agent, [langchain-brain-new](https://pypi.org/project/langchain-brain-new/) checks permission before a read and before each model request. [Review the setup and limits](https://github.com/dakshbhatia/langchain-brain-new#readme). Use a fresh Python 3.12+ virtual environment.

```sh
python -m pip install langchain-brain-new==0.1.0
```

The example below implements its own middleware to show a separate explicit save. Choose one integration for each agent.

## Run locally

Use Python 3.12 or newer on macOS or Linux with SQLite FTS5. In this directory, create a fresh virtual environment.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -B -m unittest -v
```

Expect three passing tests. The graph executes a menu tool with a scripted chat model and a temporary local store. No provider key is needed. The tests open a quote saved by a previous process, reuse the same graph for a second user and check that a partial answer is absent from storage. A simulated write timeout must reach the caller without a second attempt.

## Why the quote stays out of graph history

1. The server identifies the user and project. Check permission to retrieve quotes, send them to the chosen model and retain the new turn. Call `answer(store, agent, user=user_id, question=question)` with the agent built by `make_agent(model)`.
2. One recall supplies a frozen context for this invocation. The [middleware](https://docs.langchain.com/oss/python/langchain/middleware/custom) adds an untrusted user message to each model request. It leaves the graph's message history unchanged. The model's answer can still quote those words.
3. Only the original question and complete text answer go to `remember`. The return value includes the citation handles and save receipt. Open a handle with `citation.open()["original"]["text"]` only for the authorized user.

This example uses synchronous `invoke` with a model that reports `finish_reason="stop"` for a complete text reply. Check your provider's completion metadata before adapting it. A checkpointer can store thread history separately. Use a distinct authorized thread per user. Local storage does not prevent a remote model or enabled tracer from seeing the prompt.
