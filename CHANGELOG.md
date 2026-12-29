# Changelog

Notable changes to `@wirecat/linear-cli`. One section per version, newest first.

## 0.14.0 — 29.12.2026

### Changed — may break callers

- **`session end` fails when the keyring is locked** (cli-core 3.23.0), with `provider_unavailable` and reason
  `credentials.unreachable` (exit 12). It answered that nothing was signed in, with exit 0, and the sign-in was there
  again after the unlock. Watch for: a script that signs out must unlock the keyring first and run it again.
- **A change Linear answers with `success: false` fails**, in `documents create`, `documents update` and every `api`
  command that writes, with exit 11. They printed the answer as if the change had been made, because Linear sends it with
  no error. Watch for: a script that read such an answer from stdout now gets an error.
- **`sync` lists a document of more than a million characters under `skipped`**, with the reason in words. It kept the
  first million as if they were all of it. Watch for: such a document is found by its name only, also one that was
  copied before, from the next time `sync` reads it.
- **An answer of Linear without its list carries the reason `source.no-list`.** It carried the general reason of its
  code. Watch for: a script that matched the general reason must match this one.

### Fixed

- **A sync stops at the first refusal of the sign-in or the pace** (cli-core 3.23.0). After a 401 or a 429 it asked for
  every document left and listed the same refusal for each. It now names it once, in `errors` and `stopped`, and the next
  sync goes on with the documents left.
- **A service that is down is no longer reported as a locked keyring** (cli-base 3.9.0). The error's reason is
  `provider.unavailable`; since the last version it was `credentials.unreachable`.
- **A connection that breaks while an answer is read is `network_error` or `timeout`**, not an internal error.
- Built on @wirecat/cli-core 3.23.1 and @wirecat/cli-base 3.9.0 (were 3.22.0 and 3.8.0).
- **`sync` saves comments again** (cli-core 3.23.1). It stopped at
  `UNIQUE constraint failed: involvement_pending.indexable_type, involvement_pending.id` when a comment it had already
  copied was waiting for its search words, and failed the same way on every next run. The first command of this version
  moves the local store to version 96; older WireCat tools go on reading and writing it.

## 0.13.0 — 14.12.2026

### Changed — may break callers

- **A locked or unreachable keyring is its own error, never "not signed in"** (cli-core 3.22.0, cli-base 3.8.0). The
  command fails with `provider_unavailable` and reason `credentials.unreachable` (exit 12) and asks to unlock the
  keyring. It was `configuration_error` with `keyring.unreachable` (exit 3). Watch for: a script that matched the old
  reason or exit 3 must match the new ones.

## 0.12.1 — 10.12.2026

### Fixed

- **The people of your issues are people.** Each Linear user becomes a person in WireCat with the issues they
  created, were assigned or commented on, and joins the person who already has their e-mail address. A user nobody
  else knows stays a stranger, out of `people list` and the person results of `search all`. The user the sync signs
  in as is linked to you (cli-core 3.20.11).
- **cli-core 3.20.11** (from 3.20.4): contacts never list the owner as a contact of their own, and the shared store
  moves to version 93, so every other WireCat CLI that opens it needs a version that speaks it (`<cli> upgrade`).

## 0.12.0 — 09.12.2026

### Added

- **`lnr <profile> account remove`.** Removes a profile from this computer: its API key from the keyring, its section
  of the config file, its chosen projects and the files cli-core keeps for it. Say what happens to the issues and
  documents it copied: `--keep-data` leaves them searchable, `--delete-data` deletes them. `--dry-run` lists what
  would go and changes nothing. Linear keeps the API key itself; revoke it in Linear's settings. WireCat Desktop uses
  this command to remove an account (WC-ACCT-14).

### Changed — may break callers

- **`readonly` stops only a change of the service, in the terminal and over MCP alike** (cli-core 3.18 and 3.19). A
  change that stays on this computer, such as tags, notes or an export, now counts as a read and runs through the MCP
  read tool. The terminal checks the profile's levels before every command, as MCP does, so `deny` on a key now stops
  the command in a terminal too.
- **`mcp add` installs a profile that may write without `--allow-writes`** (cli-core 3.20). It says on stderr how many
  tools may write and how to turn writes off. `--allow-writes` is still accepted and does nothing.

### Fixed

- **Fewer "database is locked" waits in a store shared with other WireCat tools** (cli-core 3.20.3 and 3.20.4). Store
  writes hold the write lock for less time, and on a slow disk the write-ahead log is synced outside the lock.
- **`serve` no longer keeps one CPU core busy** (cli-core 3.19.2).
- Built on @wirecat/cli-core 3.20.4 and @wirecat/cli-base 3.5.0 (were 3.17.5 and 3.3.2).
- **Sign-in asks for a Linear key with Read and Write access.** `lnr` reads and writes by default, but the install
  steps, the README and WireCat Desktop's sign-in text suggested a key with Read access alone, so an agent could not
  change an issue even where your settings allowed it. To keep `lnr` read only, run `lnr config set writes off`, or
  give the key Read access alone. See [installation](docs/installation.md#make-a-personal-api-key).

## 0.11.2 — 08.12.2026

### Fixed

- **Built on @wirecat/cli-core 3.17.5 and @wirecat/cli-base 3.3.2 (were 3.12.12 and 3.2.9).** Search by meaning uses
  `embeddinggemma-gpu` by default: the same EmbeddingGemma model through llama.cpp, 3-5x faster where a GPU answers,
  and a store moves to it a part per sync. Every WireCat tool that shares the store must be on this core, or it
  embeds the old vectors again. No console window flashes on Windows when a tool starts a program or a schedule
  runs. `mcp add hermes` adds the profile's MCP server to Hermes Agent.
- **Every `sync` indexes what it saved for search by meaning, until its time limit.** `--embed` is no longer needed;
  it is still accepted and changes nothing. Without the model the sync still saves and answers complete, and names
  the download in `missing` and `next`.
- **A refused write names the line that allows it.** A permission level, a write switch or the read-only lock now
  refuses with the reason `permission.level`, `permission.ceiling` or `permission.read-only-lock` and the command the
  owner runs, with the real profile. A caller that matched the old refusal text sees new words.
- **A write refuses a token from the environment when the computer has several profiles.** The variable signs in
  whichever profile runs, so a write under one could go out as another's account. Such a write answers
  `configuration_error` with `session.shared-token`; reads go on, and one profile writes as before.

## 0.11.1 — 07.12.2026

### Fixed

- **The agent skill names the `lnr` command.** Its metadata still asked for a `linear` command, which 0.11.0 removed,
  so OpenClaw could take the skill for unusable. It now asks for `lnr`.

## 0.11.0 — 05.12.2026

### Removed

- **The `linear` command.** It has run `lnr` with a warning since 0.10.0. Run `lnr` instead; an agent's old `linear`
  MCP server needs `lnr <profile> mcp add claude-code` (or `codex`). `wcat linear` still works.

## 0.10.0 — 04.12.2026

### Changed — may break callers

- **The command is `lnr` now**, so it no longer takes the name of other Linear tools. Profiles, sign-ins, copied issues
  and sync timers stay where they were. The MCP tools are `lnr_read`, `lnr_write` and `lnr_tools_search`, and the
  server's entry is `lnr-<profile>`: an agent that allowed the `linear_*` tools asks again.
  `lnr <profile> mcp add claude-code` (or `codex`) adds the new entry.
- **`linear` works until 0.11.0**: it prints a warning and runs `lnr`. An agent that runs `linear mcp serve` keeps
  working too; remove its old `linear` server once `lnr` is added.

## 0.9.0 — 03.12.2026

### Added

- **Documents can be written**: `documents create` and `documents update`, answered with the document's `url`.
- **Milestones**: `milestones list` and `create`, `milestone:` in `issues list`, `--milestone` on an issue.
- **Due days**: `due:2026-12-04`, a range or `due:none` in `issues list`, and `--due` on an issue.
- **Names where an id was needed**: a handle, a first name, part of a project's name or `P-ENG-12`, in the filters, the
  writes and the raw `api` writes.

### Changed — may break callers

- **A raw `api` write that gives an issue to anyone but you needs `issues.assign-others`**, as `issues update` does. It is
  refused by default: `linear <profile> config set permissions.issues.assign-others allow` lifts it.
- **`--dry-run` refuses an id or a name Linear's copy does not have**, instead of reporting success.

### Fixed

- **A raw `api` write answers the `url`** and `slugId` of what it made, and the copy has the change at once.
- **The skill is found for projects, milestones and documents too**, not only for issues.

## 0.8.4 — 03.12.2026

### Fixed

- **Built on @wirecat/cli-core 3.9.0** (was 3.8.10) and **@wirecat/cli-base 3.2.1** (was 3.1.7). Times in text output
  now show in the computer's time zone with the offset, as `2026-01-15 00:30 +01:00`, instead of UTC with no mark.
  A `--json` answer keeps every UTC field and adds `<field>_local` beside it, with the zone in `meta.timezone`.
  `--compact` rows print the whole date with its year and offset. `linear --help` points agents to the skill first,
  and `linear api --help` lists the API's groups instead of every command. The API skill reference of a big group is
  split into numbered parts, such as `api-issue-1.md`.
- **The skill's description sends every read and search to `wcat search all`**, even when the question names Linear;
  `linear`'s own search and reads are the fallback when wcat is not installed. In a test, an agent picked a skill by
  its description and never tried wcat.
- **A shorter agent skill that matches the commands.** `skill show` prints the core, the typical flow and the common
  mistakes in 3.4 KB. It says to search with `wcat search all` first and to use `linear`'s own search when wcat is
  not installed. It no longer says that `issues list` fields take only ids: they take a name too, as
  `issues list --help` says.
- **`linear --help` lists what you can do** with linear, in seven lines.

## 0.8.3 — 01.12.2026

### Added

- **An issue keeps Linear's own GitHub links.** A sync stores each issue's branch name, its attachments (the pull
  requests, issues and commits Linear's GitHub integration linked, by URL and source) and its relations to other
  issues (blocks, duplicate, related, similar), and `issues show` answers them, so a GitHub CLI can join Linear issues
  to pull requests. Issues are read 25 a page instead of 50 to stay within Linear's complexity limit
  ([DESIGN.md](docs/dev/DESIGN.md#further-answers)).

### Fixed

- **Built on @wirecat/cli-core 3.8.10** (was 3.6.3) and **@wirecat/cli-base 3.1.7** (was 3.1.4). The `tracker:` ref
  that `search all` and `issues search` print now opens the issue in `issues show`, `issues assign`, `issues update`
  and `issues comments create`; before, they answered that the copy had no such issue. `search all` also puts a newer
  record that may correct a hit under it, and puts a named person's private chat on top. `issues show` and `issues
  list` mark the text of an issue's links untrusted, since a pull request's title is anyone's text. An issue key such
  as `ENG-214` in a message, a note or a document now links to the synced issue with that key. The first command
  after the upgrade moves the local store to version 85 once; older builds still open it.
- **A mistyped profile is named as one.** A tracker command on a profile this computer has never seen answered
  "not signed in" with an unregistered reason. It now answers `not_found` with `profile.unknown` and the profiles
  here, and keeps the sign-in hint for a profile that is new on purpose, as every other WireCat CLI does.

### Security

- **cross-spawn 7.1.0** through cli-base 3.1.7 (GHSA-ghv9-86vm-4v8m, critical on Windows), so the published package
  passes `npm audit` again.

## 0.8.2 — 30.11.2026

### Added

- **`linear store migrate`, `linear store info` and `linear store recover`.** A search that finds the local store
  behind this build says to run `linear store migrate`, and this CLI had no such command. A damaged store now names
  `linear store recover`.

### Fixed

- **Built on @wirecat/cli-core 3.6.3 and @wirecat/cli-base 3.1.4** (were 3.4.1 and 2.1.0).
- **A search never writes to the local store**, so a store this CLI may not write is searched too. A command that
  writes indexes what it stored when it closes the store.
- **`session end` after `session start --credential-storage file` deletes `credentials.json`** when it held the last
  sign-in. It was left behind as `{}`. A file that still holds another profile's sign-in is kept.
- **The release checks keep passing after 2026-12-11.** cli-base 2.x's audit named shared differences due on
  2026-11-27, which cli-base 3.1.4 has reviewed.
- **Built on @wirecat/cli-core 3.6.3** (was 3.6.0). A read-only open no longer builds indexes, so the first search
  after an upgrade reads the store as it is.

## 0.8.1 — 30.11.2026

### Security

- **Search by meaning no longer lets ONNX Runtime report to Microsoft** (cli-core 3.4.1, was 3.2.0). Microsoft's ONNX
  Runtime runs the meaning models once a WireCat tool's `models download` placed them. Its usage telemetry is on by
  default: on Linux and macOS it kept a device id and an event queue in
  `~/.cache/Microsoft/DeveloperTools/.onnxruntime/` (macOS:
  `~/Library/Application Support/Microsoft/DeveloperTools/.onnxruntime/`) and sent usage events to Microsoft. linear
  now turns it off before the runtime loads. A folder written before this release stays until you delete it. Measured
  before and after in
  [cli-testing](https://github.com/WireCatLabs/cli-testing/blob/main/performance/search/onnx-telemetry/README.md).

## 0.8.0 — 29.11.2026

### Fixed

- **AI agents get shorter answers from linear over MCP.** `linear_tools_search` returns at most 5 matches, with full
  arguments for the first 2 only; an exact name with `schema: true` gives a command's whole schema. Records an agent
  reads leave out empty fields. The terminal, `--json` and `--full` answers stay the same. Built on
  @wirecat/cli-core 3.2.0.

## 0.7.0 — 28.11.2026

### Added

- **WireCat Desktop reads linear's sign-in and MCP port from linear itself.** The manifest (`linear --wcat-describe`)
  now names the MCP server's port, 8757, and the sign-in Desktop runs: a personal API key, typed on stdin.
- **The agent skill has one API page per entity** (cli-base 1.2.0). An agent that wants to archive an issue reads
  `linear skill show api-issue`, not the 4,000-line `api-mutation` page. `api show` prints both tags, and
  `api list tag:issue` works. Commands, their names and permission keys stay the same.

### Fixed

- **linear's package is smaller: it no longer carries its own copy of cli-core.** Built on `@wirecat/cli-core` 3.0.0
  and `@wirecat/cli-base` 2.1.0. Needed for the WireCat store version 79 (`memo` became `wcat`).

## 0.6.0 — 27.11.2026

### Changed — may break callers

- **linear is built on cli-core 2.0.0.** After its first run the shared store is at version 78, and only tools on
  cli-core 2.0 open it: upgrade every WireCat CLI on this computer together. In the store, AI agents are now
  `agent:<id>` with type `agent` (before `bot:<id>` and `bot`), and sender bots are `bot:<id>` (before
  `sender-bot:<id>`). The migration keeps a rollback copy first.
- **`session status` and `session list` are cli-core's own commands now.** They work as before. The MCP snapshot
  `contracts/mcp-catalogue.json` no longer lists them as this CLI's own, and `linear --help` now lists `session list`.

### Fixed

- The README searched issues with quoted words, which this version matches as one phrase, and promised meaning search that `issues search` does not have yet: the examples pass the words unquoted, and meaning search is named as `memo`'s.

## 0.5.0 — 25.11.2026

### Changed — may break callers

- **linear is built on cli-core 1.0.0 and cli-base 1.0.0.** After its first run the store is at version 73, and only
  tools on cli-core 1.0 open it: upgrade every WireCat CLI on this computer together. The migration keeps a rollback
  copy, and refuses to run when it cannot write one.
- **`sync --rescan` no longer lets a sync mark most of the issues or documents deleted.** It only lists everything
  again. When the guard holds a pass, `sync --allow-deletions <count>` lets it mark at most that many deleted. The
  flag is for the owner in a terminal; the MCP server does not offer it.
- **An MCP call that names a refused folder answers `permission_error`**, not `validation_error`.

## 0.4.1 — 25.11.2026

### Fixed

- An agent reading `linear skill show` now learns the main jobs: sync, searching issues with keywords, filters by id, the issue writes, and where archive, relations, attachments and milestones live in the `api` group. It was the template's stub.

## 0.4.0 — 25.11.2026

### Added

- **Linear's cycles, as sprints.** `sync` copies each team's cycles, `sprints list` lists them with their number,
  start and end, and `issues list sprint:<id>` (or `sprint:none`) narrows the issues. An unnamed cycle is shown as
  `Sprint <number>`.
- **An issue moved to Linear's trash leaves the local copy.** Trashing does not change an issue's edit time, so a sync
  that reads only changes never saw it. The daily check for deleted issues now leaves trashed issues out, so they and
  their comments leave the copy, and an issue restored from the trash comes back at the next daily check. The `sync`
  answer says when that check last ran and is next due (`deletions`).
- **A document restored from Linear's trash comes back without `--rescan`.** Once a week `sync` walks the chosen
  folders in full and brings it back.

### Fixed

- **Issues in a Duplicate state are kept.** Their state was dropped, so they pointed at a state the copy did not hold;
  `issues list type:duplicate` now lists them, and a task from such an issue closes.
- **A `sync` with nothing new says so.** Its counts name only the rows that changed, so Desktop shows it up to date. A
  kind the key cannot read is named in `meta.issues`.

## 0.3.1 — 24.11.2026

### Fixed

- **A document moved to Linear's trash leaves the local copy on the next sync.** Trashing a document does not change
  its edit time, so a plain `sync` used to miss it until `sync --rescan`. The sync now also reads the workspace's audit
  log of deleted documents. If Linear refuses the audit log to your key (it needs audit-log access), the sync still
  succeeds and warns `source.deletions-unchecked`; `sync --rescan` then finds the trashed documents. A document you
  restore from the trash comes back only with `sync --rescan`.

## 0.3.0 — 23.11.2026

### Added

- **Linear documents, synced beside the issues.** The same `sync` copies them into the local store, and cli-core's
  shared documents commands read them offline: `folders` chooses the projects (`linear:all` for every project and the
  documents outside them), `documents list|show|export|history|context`, `search`, `status`, `changes`, `catalog`,
  and the `tags`, `notes`, `memories`, `facts`, `relationships` and `identities` groups. `linear <profile> search`
  finds them by words and by meaning, and memo's `search all` finds them in the notes lane as kind `document`. Only a
  document Linear put in the trash is removed; an archived, hidden or no longer visible one keeps its text.
- **Issues, projects and comments found by meaning.** `sync --embed` indexes them with a model already downloaded,
  and memo's `search all` then finds them by meaning as well as by words (cli-core 0.730.0).
- **Issues found by other forms of a word and by its start.** `search all` and `issues search` find "invoices" for
  "invoice" and "export" for "exp…" (four letters or more); comments are found by meaning together with their issue's
  key and title, and two sign-ins to one workspace show each issue once (cli-core 0.736.0).
- **Create, update and comment on Linear issues.** `linear <profile> issues create --title …`, `issues update <issue>`
  and `issues comments create <issue> --text …`, from cli-core's tracker writes. A team, state, label, project or user is
  named by its id or by a name only one row of the local copy has; each write checks its own key (`issues.create`,
  `issues.update`, `issues.comments.create`) and the API operation's key, `--dry-run` previews and sends nothing, and giving
  an issue to someone other than yourself also checks `issues.assign-others`, denied unless your profile allows it.

## 0.2.0 — 21.11.2026

### Added

- **Linear issues assigned to you become your WireCat tasks.** After each `sync`, every open issue assigned to the
  signed-in user is a task in the shared store, titled with its key and title (`ENG-12 Fix login`), so WireCat
  Desktop's Tasks page and your agent see it. The task closes when the issue is completed, canceled, archived,
  deleted, unassigned or assigned to someone else, and opens again when the issue comes back to you. A task you
  closed yourself stays closed, and one you reopened is not closed again. The sync's answer says what it did in
  `tasks`. Nothing is written back to Linear.

### Changed — may break callers

- **`issues assign` gives its task the issue's key and title**, which each sync keeps current; before, the task
  copied none of the issue's text. Assigning an issue the sync already made a task of makes that task yours and
  opens it again if it was closed, and the issue going to someone else no longer closes it.
- **An `api` call whose permission key is `deny` (or `readonly`, for a write) refuses before its body is read**, with
  `permission_error` (exit 5). Before, a missing or invalid body answered `validation_error` (exit 2) first.

### Fixed

- **The `api` group's help names Linear's GraphQL schema**, not an OpenAPI document.
- **`api show` takes an operation by its quoted name, its old name or its operation id.**
- **The sign-in steps name the right page.** A Linear personal API key is made under Settings → Account → Security &
  access; the steps left out Account.
- **The security and configuration pages no longer name the template's sample.** They spoke of a made-up address and
  a `comments` command that linear does not have.

## 0.1.0 — 18.11.2026

### Added

- Started from `@wirecat/cli-template` 0.31.0.
- Built from one file, `wirecat.config.ts`, with no hooks.
- **`linear <profile> sync` copies your Linear workspace into WireCat's local store**: teams, users, workflow
  states, labels, projects, issues and comments, archived ones marked. After the first run it reads only what changed,
  and once a day it finds what Linear deleted. The copy belongs to the user whose personal API key signed in, since
  Linear shows each member other teams.
- **`linear <profile> issues`, `projects`, `teams`, `users`, `states` and `labels` read the copy**, offline too.
  `issues assign ENG-12` makes an issue your task: the task points at the issue and copies none of its text.
- **`linear <profile> api` reaches every query and mutation of Linear's GraphQL schema**, one command each; a write
  asks for its permission key, a delete or archive for `linear.delete`.
- Sign in with a Linear personal API key on stdin: `linear <profile> session start`. It is kept in the system
  keyring, never as an argument.
