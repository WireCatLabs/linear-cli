#!/usr/bin/env node
// A file of its own, not a shell alias: npm's Windows shim runs node on the bin's target, so only a separate target
// can tell the old name from the new one.
process.stderr.write("linear is now lnr: the linear command goes away in the next minor release. Run lnr instead.\n")
await import("./lnr.js")
