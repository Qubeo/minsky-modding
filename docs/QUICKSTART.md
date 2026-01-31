# Quick Start Guide

Get started with Minsky modding in 5 minutes.

## Prerequisites

- Bun or Node.js installed
- Git
- Minsky source code

## Installation (Current Structure)

```bash
# 1. Install a mod
cd /home/qubeo/prog/minsky-dev/modding/tools
bun install-mod.js /path/to/minsky-mods/scenario-grower

# 2. Build and run
cd ../../gui-js
bun install
bun start

# 3. Test
# Open Minsky → Simulation menu → "Grow Scenario Infrastructure..."
```

## Creating Your First Mod

```bash
# Use the scaffolder
cd modding/tools
./create-mod.sh my-first-mod

# Or manually create:
mkdir -p ~/minsky-mods/my-mod
cd ~/minsky-mods/my-mod

# Create package.json
cat > package.json << 'EOF'
{
  "name": "@minsky/my-mod",
  "version": "1.0.0",
  "main": "src/index.ts",
  "types": "src/index.ts",
  "peerDependencies": {
    "@angular/core": ">=17.0.0"
  }
}
EOF

# Create manifest.json
cat > manifest.json << 'EOF'
{
  "id": "my-mod",
  "name": "My First Mod",
  "version": "1.0.0",
  "contributes": {
    "menus": {
      "items": [
        {
          "menu": "simulation",
          "label": "My Feature...",
          "command": "my-mod.open"
        }
      ]
    },
    "commands": [
      {
        "id": "my-mod.open",
        "route": "my-feature"
      }
    ],
    "routes": [
      {
        "path": "my-feature",
        "module": "MyModModule",
        "file": "src/lib/my-mod.module"
      }
    ]
  }
}
EOF

# Create module structure
mkdir -p src/lib
# ... add your Angular components
```

## Common Tasks

### Update a Mod After Changes

```bash
# Re-install to copy updated files
bun install-mod.js /path/to/mod
```

### Remove a Mod

```bash
# Delete from libs/mods and regenerate config
rm -rf gui-js/libs/mods/my-mod
bun generate-mod-config.js
```

### Share with Colleagues

See [PACKAGING.md](PACKAGING.md) for building distributable packages.

## Next Steps

- Read [ARCHITECTURE.md](ARCHITECTURE.md) to understand how it works
- See [MANIFEST.md](MANIFEST.md) for full manifest schema
- Check [MIGRATION.md](MIGRATION.md) for new directory structure

## Troubleshooting

**Build errors after installing mod**
```bash
# Clear caches
rm -rf gui-js/.angular gui-js/dist
bun install
bun start
```

**Mod doesn't appear in menu**
- Check manifest.json syntax
- Verify generate-mod-config.js ran successfully
- Check browser console for errors

**"Cannot find module '@minsky/my-mod'"**
- Check tsconfig.base.json has path mapping for your mod
- Re-run install-mod.js
