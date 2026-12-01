### Added

- **An issue keeps Linear's own GitHub links.** A sync stores each issue's branch name, its attachments (the pull
  requests, issues and commits Linear's GitHub integration linked, by URL and source) and its relations to other
  issues (blocks, duplicate, related, similar), and `issues show` answers them, so a GitHub CLI can join Linear issues
  to pull requests. Issues are read 25 a page instead of 50 to stay within Linear's complexity limit
  ([DESIGN.md](../docs/dev/DESIGN.md#further-answers)).

### Fixed

- **Built on @wirecat/cli-core 3.8.2** (was 3.6.3) and **@wirecat/cli-base 3.1.5** (was 3.1.4). The `tracker:` ref
  that `search all` and `issues search` print now opens the issue in `issues show`, `issues assign`, `issues update`
  and `issues comments create`; before, they answered that the copy had no such issue. `search all` also puts a newer
  record that may correct a hit under it, and puts a named person's private chat on top.
