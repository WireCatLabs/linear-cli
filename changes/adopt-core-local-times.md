### Fixed

- **Built on @wirecat/cli-core 3.9.0** (was 3.8.10) and **@wirecat/cli-base 3.2.1** (was 3.1.7). Times in text output
  now show in the computer's time zone with the offset, as `2026-01-15 00:30 +01:00`, instead of UTC with no mark.
  A `--json` answer keeps every UTC field and adds `<field>_local` beside it, with the zone in `meta.timezone`.
  `--compact` rows print the whole date with its year and offset. `linear --help` points agents to the skill first,
  and `linear api --help` lists the API's groups instead of every command. The API skill reference of a big group is
  split into numbered parts, such as `api-issue-1.md`.
