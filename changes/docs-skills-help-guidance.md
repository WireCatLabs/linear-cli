### Fixed

- **A shorter agent skill that matches the commands.** `skill show` prints the core, the typical flow and the common
  mistakes in 3.4 KB. It says to search with `wcat search all` first and to use `linear`'s own search when wcat is
  not installed. It no longer says that `issues list` fields take only ids: they take a name too, as
  `issues list --help` says.
- **`linear --help` lists what you can do** with linear, in seven lines.
