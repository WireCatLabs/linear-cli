### Fixed

- **`sync` saves comments again** (cli-core 3.23.1). It stopped at
  `UNIQUE constraint failed: involvement_pending.indexable_type, involvement_pending.id` when a comment it had already
  copied was waiting for its search words, and failed the same way on every next run. The first command of this version
  moves the local store to version 96; older WireCat tools go on reading and writing it.
