# Modding Architecture

## Overview

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   manifest.json │────▶│  install-mod.js  │────▶│  Minsky Build   │
│   + package.json│     │  + path mappings │     │                 │
│   + src/        │     │  + config gen    │     │                 │
└─────────────────┘     └──────────────────┘     └─────────────────┘
       Mod                   Installer              Application
```

## How Mod Installation Works

1. **install-mod.js** copies the mod source to `gui-js/libs/mods/{mod-name}/`
2. Adds the mod to `package.json` devDependencies for tracking
3. Adds TypeScript path mappings to `tsconfig.base.json`
4. Runs **generate-mod-config.js** to create the integration config

### Why Copy Instead of Symlink?

Angular's esbuild compiler has issues with:
- Files outside the project's `rootDir` (causes cryptic TypeScript errors)
- Vite's dependency pre-bundling can't resolve TypeScript relative imports

By copying mods into `libs/mods/`, we keep everything within the project tree and avoid these build tool limitations.

## Core Components

### 1. Mod Structure

Each mod requires:

```
my-mod/
├── package.json          # Must have name: "@minsky/my-mod"
├── manifest.json         # Declares contributions
└── src/
    ├── index.ts          # Barrel exports (frontend only!)
    └── lib/
        ├── my-mod.module.ts
        ├── my-mod.component.ts
        └── ipc-handlers.ts   # Backend-only (not exported from index)
```

**Important**: The `index.ts` should NOT export backend code (ipc-handlers) because it would pull Node.js modules into the browser bundle.

### 2. Manifest (`manifest.json`)

Declares what the mod contributes:

```json
{
  "id": "my-mod",
  "name": "My Mod",
  "version": "1.0.0",
  "contributes": {
    "menus": {
      "items": [
        { "menu": "simulation", "label": "My Feature...", "command": "my-mod.open" }
      ]
    },
    "commands": [
      { "id": "my-mod.open", "route": "my-feature", "window": { "width": 800, "height": 600 } }
    ],
    "routes": [
      { "path": "my-feature", "module": "MyModModule", "file": "src/lib/my-mod.module" }
    ],
    "ipc": [
      { "channel": "my-mod:do-something" }
    ]
  }
}
```

**Note**: The `file` property in routes is required to specify the direct path to the module file (avoids barrel import resolution issues).

### 3. Config Generator (`tools/generate-mod-config.js`)

Scans `package.json` devDependencies for `@minsky/*` packages with local paths and generates:

- `mod-config.frontend.generated.ts` - menus, commands, routes
- `mod-config.backend.generated.ts` - IPC handlers

### 4. ModRegistry (`gui-js/libs/shared/src/lib/modding/ModRegistry.ts`)

Runtime interface for accessing mod contributions:

```typescript
ModRegistry.getTopLevelMenus()  // New menus to create
ModRegistry.getMenuItems()      // Items to add to existing menus
ModRegistry.getCommand(id)      // Get command config by ID
ModRegistry.getRoutes()         // Angular routes for lazy loading
```

### 5. Integration Hooks

**ApplicationMenuManager.ts**:
- Creates top-level menus from `getTopLevelMenus()`
- Adds menu items via `getMenuItems()` + `getCommand()`

**Routing** (simulation-routing.module.ts):
- `modRoutes` spread into Angular router config

**IPC** (electron.events.ts):
- `modIpcHandlers` registered in Electron main process

## File Locations

```
minsky-new/
├── modding/
│   ├── docs/                         # Documentation
│   │   ├── ARCHITECTURE.md           # This file
│   │   ├── MANIFEST.md               # Manifest schema reference
│   │   └── BUILD_SETUP.md            # Build environment setup
│   └── tools/
│       ├── install-mod.js            # Mod installer
│       ├── uninstall-mod.js          # Mod uninstaller
│       ├── generate-mod-config.js    # Config generator
│       ├── patch-base.js             # Applies base code patches
│       └── create-mod.sh             # Scaffolds new mod
│
└── gui-js/
    ├── libs/
    │   ├── mods/                     # Installed mods (COPIED here)
    │   │   └── {mod-name}/
    │   │       ├── manifest.json
    │   │       ├── package.json
    │   │       └── src/
    │   │
    │   └── shared/src/lib/modding/
    │       ├── ModRegistry.ts
    │       ├── mod-config.frontend.generated.ts
    │       └── mod-config.backend.generated.ts
    │
    ├── tsconfig.base.json            # Path mappings added per mod
    └── package.json                  # Mod tracking in devDependencies
```

## Path Resolution

Each installed mod gets explicit path mappings in `tsconfig.base.json`:

```json
{
  "compilerOptions": {
    "paths": {
      "@minsky/my-mod": ["libs/mods/my-mod/src/index.ts"],
      "@minsky/my-mod/*": ["libs/mods/my-mod/*"]
    }
  }
}
```

This allows:
- Importing the mod: `import { MyModModule } from '@minsky/my-mod'`
- Importing subpaths: `import { ipcHandlers } from '@minsky/my-mod/src/lib/ipc-handlers'`

## TypeScript Compilation

The app tsconfig files include mod sources:

```json
{
  "include": [
    "src/**/*.d.ts",
    "../../libs/mods/*/src/**/*.ts"
  ],
  "exclude": [
    "../../libs/mods/*/src/**/ipc-handlers.ts"  // Web build excludes backend code
  ]
}
```

## Development Workflow

1. Create mod in external directory (e.g., `~/minsky-mods/my-mod`)
2. Install: `node modding/tools/install-mod.js ~/minsky-mods/my-mod`
3. Build/run: `bun start`
4. To update after changes: re-run install-mod.js (it will re-copy)
5. Uninstall: `node modding/tools/uninstall-mod.js my-mod`
