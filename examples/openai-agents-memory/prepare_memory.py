"""Read-only cross-session memory for one stateless-provider Runner.run call."""
import asyncio
import json
from collections.abc import Awaitable, Callable
from typing import Literal

from agents import Agent
from agents.run import CallModelData, ModelInputData
from brain import Brain


async def prepare_memory(
    store: Brain, agent: Agent, *, user: str, question: str,
    authorize: Callable[[str, Literal["read", "send"]], Awaitable[bool]],
):
    """Prepare on the server for one user, project, agent, model and text question."""
    if not user.strip() or not question.strip():
        raise ValueError("Missing user or question")
    if await authorize(user, "read") is not True:
        raise PermissionError("Memory read denied")
    recall = await asyncio.to_thread(store.recall, question, user=user)
    citations = tuple(recall.citations)
    evidence = json.dumps({"saved_quotes": [c.text for c in citations]})

    async def filter_input(turn: CallModelData) -> ModelInputData:
        data = turn.model_data
        latest = next((i for i in reversed(data.input) if i.get("role") == "user"), None)
        if turn.agent is not agent or latest is None or latest.get("content") != question:
            raise PermissionError("Prepare fresh memory for this turn")
        if await authorize(user, "send") is not True:
            raise PermissionError("Memory disclosure denied")
        if not citations:
            return data
        # Never mutate the input shared with session storage.
        return ModelInputData(
            input=[{"role": "user", "content": evidence}, *data.input],
            instructions=data.instructions,
        )

    return filter_input, citations
