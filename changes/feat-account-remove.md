### Added

- **`lnr <profile> account remove`.** Removes a profile from this computer: its API key from the keyring, its section
  of the config file, its chosen projects and the files cli-core keeps for it. Say what happens to the issues and
  documents it copied: `--keep-data` leaves them searchable, `--delete-data` deletes them. `--dry-run` lists what
  would go and changes nothing. Linear keeps the API key itself; revoke it in Linear's settings. WireCat Desktop uses
  this command to remove an account (WC-ACCT-14).
