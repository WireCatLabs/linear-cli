### Fixed

- **Sign-in asks for a Linear key with Read and Write access.** `lnr` reads and writes by default, but the install
  steps, the README and WireCat Desktop's sign-in text suggested a key with Read access alone, so an agent could not
  change an issue even where your settings allowed it. To keep `lnr` read only, run `lnr config set writes off`, or
  give the key Read access alone. See [installation](../docs/installation.md#make-a-personal-api-key).
