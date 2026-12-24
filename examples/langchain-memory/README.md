# Local long-term memory for LangChain create_agent in Python

Use [create_agent with middleware](memory.py) to carry a preference across sessions and a tool call. [Inspect the tests](test_memory.py) to see the model inputs, graph messages and saved turn separately.

## Install the read-only middleware

For a synchronous or async agent, [langchain-brain-new](https://pypi.org/project/langchain-brain-new/) checks permission before a read and before each model request. [Review the setup and limits](https://github.com/dakshbhatia/langchain-brain-new#readme). Use a fresh Python 3.12+ virtual environment.

```sh
python -m pip install langchain-brain-new==0.1.0
```

The [example](memory.py) uses this package and adds a separate save after a complete reply. A [LangGraph store](https://docs.langchain.com/oss/python/langchain/long-term-memory) works well for a setting by namespace and key. This example handles a different question. Which source message supplied the preference, and may the model still see it after the tool returns?

## Run locally

Use Python 3.12 or newer on macOS or Linux with SQLite FTS5. In this directory, create a fresh virtual environment.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -B -m unittest -v
```

Expect four passing tests. The graph executes a menu tool with a scripted chat model and a temporary local store. No provider key is needed. The tests open a quote saved by a previous process, reuse the same graph for a second user and check that a partial answer is absent from storage. A simulated write timeout must reach the caller without a second attempt.

## Why the quote stays out of graph history

1. The server identifies the user and project. Check permission to retrieve quotes, send them to the chosen model and retain the new turn. Create `agent = CoffeeAgent(store, model, authorize=authorize)` and call `agent.answer(user=user_id, question=question)`. A synchronous callback must return `True` for `read`, each `send` and the final `save`. The server checks the current grant for the signed-in user, project and model.
2. One recall supplies a frozen context for this invocation. The [middleware](https://docs.langchain.com/oss/python/langchain/middleware/custom) adds an untrusted user message to each model request. It leaves the graph's message history unchanged. The model's answer can still quote those words.
3. The local menu test changes permission during the tool call. When the second send is denied, the graph stops before calling the model again. Authorize tools and access to the original message separately.
4. Only the original question and complete text answer go to `remember`. The return value includes the citation handles and save receipt. Open a handle with `citation.open()["original"]["text"]` only for the authorized user.

This example uses synchronous `invoke` with a model that reports `finish_reason="stop"` for a complete text reply. Check your provider's completion metadata before adapting it. A checkpointer can store thread history separately. Use a distinct authorized thread per user. Local storage does not prevent a remote model or enabled tracer from seeing the prompt.
