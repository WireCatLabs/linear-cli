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
