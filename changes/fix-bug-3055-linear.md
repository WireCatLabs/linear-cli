### Fixed

- `sync` no longer keeps the first million characters of a longer document as if they were all of it. Such a document
  is now listed under `skipped` with the reason, and is found by its name only.
- `documents create` and `documents update` fail when Linear answers `success: false`. Before, they printed the document
  as if it had been changed, because Linear sends that answer with no error.
- The two errors of the documents sync (a list Linear left out, a document over the text limit) carry their own reason.
  Before, `commands info` did not list them, and they carried only the general reason of their code.
