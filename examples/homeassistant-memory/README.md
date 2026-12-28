# Memory for Home Assistant conversations

> Deliver the walnut desk to Harbour Lane. Ring twice.
>
> Mill Road instead.

The driver needs two words from each message. **Mill Road. Ring twice.**

“Ring twice” is for one delivery. What should your home remember for everyone?

Try a detail about the garage door. Tell Home Assistant it’s slow. Once you
confirm, Brain saves the fact so you can ask about the door in a new
conversation, correct the detail or ask the agent to forget it.

This example supports English conversations with an agent that uses Home Assistant’s LLM API.
Use Home Assistant 2026.12.3 with internet access during installation. The test uses a scripted model.
It does not run a real home, voice speaker or DeepSeek model.

**Before you enable it**, check who can talk to the agent and which provider runs it. Every selected
agent receives saved facts in its prompt. Anyone who can talk to that agent can hear or change household
facts. Try it first with invented facts in a test home.

## Try it in a test home

1. Copy the folder `custom_components/brain_memory` into `/config/custom_components/` and restart Home Assistant.
2. Open **Settings > Devices & services > Add integration**, choose **Brain Memory** and submit the one form.
3. Open the settings of your agent. In the field **Home Assistant API**, tick **Brain Memory** and leave **Assist** ticked.
4. Say: *Remember that the garage door is slow.* The agent reads the fact back and asks. Answer *yes*.
5. Start a **new** conversation and ask: *What do you know about the garage door?*

To remove the fact, say *Forget the thing about the garage door.* Check the confirmation question before you agree.

## What it does

- **It asks first.** The tool gives the agent a question with the words and who can hear them.
  A save, correction or erasure requires the agent to repeat that question exactly and the next reply
  to be *yes*, *yes please* or *yes, please*. A changed question, a negative answer or an unrelated
  reply stops the change. A shared speaker cannot distinguish people who share its account.
- **Two kinds of facts.** Facts of the household are for everyone. Facts of one person are saved, shown and forgotten
  only when Home Assistant knows who is speaking (its user id). Without that there are only facts of the household.
- **A short list in the prompt.** The newest facts, up to 4,000 characters. The agent finds older ones with a search.
- **If the store is unavailable**, the integration tells the agent to answer without memory.

## What it cannot do

- **Saved facts go to your model's provider.** The local store is in `/config/brain_memory`, without an
  account. They are part of the prompt of every agent that has the box ticked.
- Home Assistant has one list for all agents, so the box also appears, not ticked, in the settings of your other agents.
  DeepSeek Conversation took its own web search off that list for this reason
  ([issue 38](https://github.com/leofleischmann/Homeassistant-Deepseek-Integration/issues/38)).
- Each fact can have up to 500 characters. The tool shows the current version. Erasing it removes earlier versions too.
- Most voice speakers do not tell Home Assistant who is talking. They get facts of the household only. A tablet that is
  signed in as one person counts as that person.
- Anyone who can talk to the agent can save, correct and forget facts of the household. There is no admin check.
- The list in the prompt is read when a conversation starts. A new fact is in it from the next conversation on, and a
  forgotten one can stand there until the running conversation ends.
- The search goes by words: *bins* finds "The bins go out on Tuesday", *trash day* does not. With no hit the agent gets
  the facts that its list left out.
- Forgetting does not reach the backups you made before.
- There is no page to look at the facts. Ask the agent.
- The store does not run on Windows. Home Assistant itself runs on Linux, so this matters only for the test below.
- The package is installed when you add the integration, and again after an update of Home Assistant. If that fails,
  the memory is off until the next restart.
- On Home Assistant 2026.10.0 the first version passed its tests too, but Python itself crashed when the test process
  ended. It comes from the test that restarts a home, and the cause is not known yet. That is why this page asks for
  2026.12.

**To remove it:** untick Brain Memory in every agent *first*. An agent answers every sentence with an error while
something it has ticked is missing. Then delete the integration, and the folder `/config/brain_memory` with the facts.

## Run the test

It needs Python 3.14 on Linux, macOS or WSL, about 800 MB of disk and no running home. In this folder:

```sh
python3.14 -m venv venv
venv/bin/pip install homeassistant==2026.12.3 brain-new==0.4.43 hassil home-assistant-intents gazetteer-matcher \
  -c https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/package_constraints.txt
venv/bin/python -m unittest -v test_brain_memory
```

For an optional test with the [DeepSeek Conversation integration](https://github.com/leofleischmann/Homeassistant-Deepseek-Integration), copy its `custom_components/deepseek_conversation`
next to `brain_memory` and install `openai "voluptuous-openapi>=0.2.0,<0.5" "h2>=4.1.0,<5"`.

The test uses Home Assistant's own code for users, settings, conversations and tools. Two parts are stand-ins: the web
server is a mock, and the model says what the test tells it to say.

Made by the people of Brain. The facts are stored by our package
[brain-new](https://pypi.org/project/brain-new/), pinned to 0.4.43.
