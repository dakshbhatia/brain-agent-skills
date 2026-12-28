# Long-term memory for LangChain agents in Python

> Deliver the walnut desk to Harbour Lane. Ring twice.
>
> Mill Road instead.

The driver needs two words from each message. **Mill Road. Ring twice.**

The customer checks the delivery details in a new chat.

> Where should the walnut desk go? What should the driver do at the door?

The [LangChain agent](memory.py) checks the roads. The tool says “All routes
are open.” The address and the instruction at the door come from the customer.

[Inspect both model requests](test_memory.py) to see how Brain keeps both quotes
available through a tool call without adding them to graph history.

## Install the read-only middleware

For a synchronous or async agent, [langchain-brain-new](https://pypi.org/project/langchain-brain-new/) checks permission before a read and before each model request. [Review the setup and limits](https://github.com/dakshbhatia/langchain-brain-new#readme). Use a fresh Python 3.12+ virtual environment.

```sh
python -m pip install langchain-brain-new==0.1.1
```

The [example](memory.py) uses this package and adds a separate save after a complete reply. A [LangGraph store](https://docs.langchain.com/oss/python/langchain/long-term-memory) works well for a setting by namespace and key. Use Brain when you need the customer’s own words and the message they came from.

## Run locally

Use Python 3.12 or newer on macOS or Linux with SQLite FTS5. In this directory, create a fresh virtual environment.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -B -m unittest -v
```

Expect five passing tests. A LangChain graph calls a local route tool with a
scripted chat model and a temporary store. This example keeps the messages on
your computer. You need no provider key.

In `test_tool_step_and_second_user_on_the_same_graph`,
look at the two requests. Both include the order and the change. The second
also includes the road report. When another user asks the same question on
the same graph, neither quote appears. The tests also check that a partial
answer stays out of Brain and that a write timeout reaches the caller without a retry.

### How do you know the address changed?

One process saves the order, links the new address to it with `replaces` and
exits. The middleware passes just the words in `saved_quotes`. Their order alone
can’t tell you which address to use.

In `test_address_change_links_both_originals`, a separate [Brain SDK read](../../README.md#local-long-term-memory-without-a-model-key)
with `include_declarations=True` shows `[corrects line 1]` beside “Mill Road instead.”
The test opens both citations to verify the address change and the door instruction.

## Why the quote stays out of graph history

1. The server identifies the user and project. Check permission to retrieve quotes, send them to the chosen model and retain the new turn. Create `agent = DeliveryAgent(store, model, authorize=authorize)` and call `agent.answer(user=user_id, question=question)`. A synchronous callback must return `True` for `read`, each `send` and the final `save`. The server checks the current grant for the signed-in user, project and model.
2. One recall supplies a frozen context for this invocation. The [middleware](https://docs.langchain.com/oss/python/langchain/middleware/custom) adds an untrusted user message to each model request. It leaves the graph's message history unchanged. The model's answer can still quote those words.
3. The route test changes permission during the tool call. When the second send is denied, the graph stops before calling the model again. Authorize tools and access to the original message separately.
4. Only the original question and complete text answer go to `remember`. The return value includes the citation handles and save receipt. Open a handle with `citation.open()["original"]["text"]` only for the authorized user.

This example uses synchronous `invoke` with a model that reports `finish_reason="stop"` for a complete text reply. Check your provider's completion metadata before adapting it. A checkpointer can store thread history separately. Use a distinct authorized thread per user. Local storage does not prevent a remote model or enabled tracer from seeing the prompt.
