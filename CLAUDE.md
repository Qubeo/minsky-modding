# Minsky Modding System

Extensible modding framework for adding features to Minsky without modifying core codebase.

## Tech Stack
- Runtime: Bun (preferred) or Node.js
- Language: TypeScript (Angular 17+)
- UI Framework: Angular with Material
- Backend: Electron IPC

## Commands (from modding/tools/)
- `node install-mod.js <path>` - Install a mod
- `node install-mod.js --patch <path>` - Install with auto-patching
- `node uninstall-mod.js <mod-id>` - Remove a mod
- `node generate-mod-config.js` - Regenerate config (automatic)

## Build Commands (from gui-js/)
- `bun start` - Development server (web + electron)
- `bun run build:web` - Build web only
- `bun run build:electron` - Build electron only

## Architecture
```
/modding
├── /docs           - Documentation
│   ├── ARCHITECTURE.md   - System overview
│   ├── MANIFEST.md       - Manifest schema
│   ├── BUILD_SETUP.md    - Build environment
│   └── COMMIT_GUIDE.md   - What to commit
├── /tools          - Installer scripts
└── CLAUDE.md       - This file

/gui-js/libs/mods/  - Installed mods (not committed)
/gui-js/libs/shared/src/lib/modding/  - Runtime infrastructure
```

## Mod Structure
```
my-mod/
├── package.json      # "@minsky/my-mod"
├── manifest.json     # Contributions declaration
└── src/
    ├── index.ts      # Frontend exports only
    └── lib/
        ├── *.module.ts
        ├── *.component.ts
        └── ipc-handlers.ts  # Backend (not exported from index)
```

## Key Patterns
- **Copy, not symlink**: Mods are copied to libs/mods/ (Angular compiler limitations)
- **Path mappings**: Each mod gets explicit tsconfig paths (no wildcards)
- **Frontend/backend split**: index.ts exports frontend only; IPC handlers loaded directly
- **Manifest file paths**: Routes must specify `file` property for direct module imports

## Conventions
- Mod package names: `@minsky/<mod-id>`
- Menu commands: `<mod-id>.<action>`
- IPC channels: `<mod-id>:<action>`
- Keep UI consistent with Minsky Material theme

## Verification
After installing a mod:
1. `bun start` in gui-js
2. Check menu integration (Simulation menu)
3. Test mod window opens
4. Verify IPC handlers work

## Gotchas

### Angular/esbuild Limitations
- Files must be within `rootDir` (gui-js/)
- Vite pre-bundling can't resolve TS relative imports
- That's why we copy mods instead of symlinking

### Backend Code Separation
- Never export ipc-handlers.ts from index.ts
- Would pull Node.js modules (fs, path) into browser bundle
- Backend imports use direct paths: `@minsky/mod/src/lib/ipc-handlers`

### Re-installing After Changes
Mods are copied, not symlinked. Re-run installer after source changes:
```bash
node install-mod.js /path/to/mod
```

## Key Decisions
1. **Copy approach** chosen over npm packages/symlinks due to Angular compiler issues
2. **Explicit path mappings** instead of wildcards for reliability
3. **Manifest file paths** required to avoid barrel import resolution issues
4. **Generated configs** tracked in .gitignore (regenerated on install)
