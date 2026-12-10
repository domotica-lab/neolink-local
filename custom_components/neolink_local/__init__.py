"""Neolink Local: Reolink cameras (battery and P2P too) from the Neolink Local add-on."""

from __future__ import annotations

from pathlib import Path

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_HOST, Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .api import NeolinkClient
from .const import CARD_URL, CONF_API_PORT, DOMAIN
from .coordinator import NeolinkCoordinator

PLATFORMS = [Platform.CAMERA, Platform.BINARY_SENSOR, Platform.SENSOR]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
CARD_FILE = Path(__file__).parent / "frontend" / "neolink-camera-card.js"

type NeolinkConfigEntry = ConfigEntry[NeolinkCoordinator]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the Neolink camera card and load it on every dashboard."""
    if hass.http is None or "frontend" not in hass.config.components:
        return True
    from homeassistant.components.frontend import add_extra_js_url
    from homeassistant.components.http import StaticPathConfig

    await hass.http.async_register_static_paths(
        [StaticPathConfig(CARD_URL, str(CARD_FILE), True)]
    )
    version = (await async_get_integration(hass, DOMAIN)).version
    # The version in the URL makes browsers fetch the new card after an update.
    add_extra_js_url(hass, f"{CARD_URL}?v={version}")
    return True


async def async_setup_entry(hass: HomeAssistant, entry: NeolinkConfigEntry) -> bool:
    """Connect to the add-on and create the camera devices."""
    client = NeolinkClient(
        async_get_clientsession(hass), entry.data[CONF_HOST], entry.data[CONF_API_PORT]
    )
    coordinator = NeolinkCoordinator(hass, entry, client)
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: NeolinkConfigEntry) -> bool:
    """Remove the devices' entities."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def _async_reload(hass: HomeAssistant, entry: NeolinkConfigEntry) -> None:
    """Options changed (for example the stream quality): reload."""
    await hass.config_entries.async_reload(entry.entry_id)
