### Added

- **Documents can be written**: `documents create` and `documents update`, answered with the document's `url`.
- **Milestones**: `milestones list` and `create`, `milestone:` in `issues list`, `--milestone` on an issue.
- **Due days**: `due:2026-12-04`, a range or `due:none` in `issues list`, and `--due` on an issue.
- **Names where an id was needed**: a handle, a first name, part of a project's name or `P-ENG-12`, in the filters, the
  writes and the raw `api` writes.

### Fixed

- **A raw `api` write answers the `url`** and `slugId` of what it made, and the copy has the change at once.
- **`--dry-run` refuses an id or a name Linear's copy does not have**, instead of reporting success.
- **The skill is found for projects, milestones and documents too**, not only for issues.
