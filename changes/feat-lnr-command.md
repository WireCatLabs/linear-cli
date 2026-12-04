### Changed — may break callers

- **The command is `lnr` now**, so it no longer takes the name of other Linear tools. Profiles, sign-ins, copied issues
  and sync timers stay where they were. The MCP tools are `lnr_read`, `lnr_write` and `lnr_tools_search`, and the
  server's entry is `lnr-<profile>`: an agent that allowed the `linear_*` tools asks again.
  `lnr <profile> mcp add claude-code` (or `codex`) adds the new entry.

### Deprecated

- **`linear` works until 0.11.0**: it prints a warning and runs `lnr`. An agent that runs `linear mcp serve` keeps
  working too; remove its old `linear` server once `lnr` is added.
