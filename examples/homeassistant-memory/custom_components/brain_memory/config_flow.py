"""One form. It says what is kept, where, and who gets to see it."""

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from . import DOMAIN, FOLDER


class BrainMemoryConfigFlow(ConfigFlow, domain=DOMAIN):
    """Ask for nothing except a yes."""

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show the form, then add the memory."""
        if user_input is None:
            return self.async_show_form(
                step_id="user",
                description_placeholders={"folder": self.hass.config.path(FOLDER)},
            )
        return self.async_create_entry(title="Brain Memory", data={})
