# Minsky Modding Framework

Extensible modding system for adding features to Minsky without modifying the core codebase.

## Quick Start

See [CLAUDE.md](./CLAUDE.md) for comprehensive documentation on:
- Architecture and conventions
- Installation and usage
- Development workflow
- Key patterns and gotchas

## Installation

```bash
# Install a mod
bun run install-mod /path/to/mod

# Or with auto-patching
bun tools/install-mod.js --patch /path/to/mod

# Generate mod configuration
bun run generate-config

# Run verification (lint + test)
bun run verify
```

## Tools

- `install-mod.js` - Install a mod into Minsky
- `generate-mod-config.js` - Generate mod configuration files
- `patch-base.js` - Apply base patches to Minsky for modding support
- `uninstall-patches.js` - Remove modding patches

## Documentation

- [CLAUDE.md](./CLAUDE.md) - Main development documentation
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) - System architecture
- [docs/MANIFEST.md](./docs/MANIFEST.md) - Manifest schema reference
- [docs/BUILD_SETUP.md](./docs/BUILD_SETUP.md) - Build environment setup

## License

MIT
