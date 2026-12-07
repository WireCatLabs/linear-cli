### Fixed

- **The agent skill names the `lnr` command.** Its metadata still asked for a `linear` command, which 0.11.0 removed,
  so OpenClaw could take the skill for unusable. It now asks for `lnr`.
