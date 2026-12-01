### Fixed

- **A mistyped profile is named as one.** A tracker command on a profile this computer has never seen answered
  "not signed in" with an unregistered reason. It now answers `not_found` with `profile.unknown` and the profiles
  here, and keeps the sign-in hint for a profile that is new on purpose, as every other WireCat CLI does.
