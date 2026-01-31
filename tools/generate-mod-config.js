const fs = require('fs');
const path = require('path');

// Detect the correct gui-js location
function findGuiJsRoot() {
    const moddingRoot = path.resolve(__dirname, '../..');
    const candidates = [
        // New structure: minsky-dev/minsky/gui-js
        path.join(moddingRoot, 'minsky', 'gui-js'),
        // Old structure: minsky-new/gui-js
        path.join(moddingRoot, 'gui-js'),
        // Alternative: minsky-src/gui-js
        path.join(moddingRoot, 'minsky-src', 'gui-js')
    ];

    for (const candidate of candidates) {
        const packageJson = path.join(candidate, 'package.json');
        if (fs.existsSync(packageJson)) {
            return candidate;
        }
    }

    throw new Error(
        `Could not find gui-js directory with package.json. ` +
        `Checked: ${candidates.join(', ')}`
    );
}

const GUI_JS_ROOT = findGuiJsRoot();
const PACKAGE_JSON_PATH = path.join(GUI_JS_ROOT, 'package.json');
const OUTPUT_FRONTEND = path.join(GUI_JS_ROOT, 'libs/shared/src/lib/modding/mod-config.frontend.generated.ts');
const OUTPUT_BACKEND = path.join(GUI_JS_ROOT, 'libs/shared/src/lib/modding/mod-config.backend.generated.ts');

// Find installed mods from package.json devDependencies
// Mods are packages starting with "@minsky/" that are local paths
// Supports both "file:../../path" (npm) and "../../path" (bun) formats
function findInstalledMods() {
    if (!fs.existsSync(PACKAGE_JSON_PATH)) {
        console.log('No package.json found at', PACKAGE_JSON_PATH);
        return [];
    }

    const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
    const devDeps = pkg.devDependencies || {};
    const mods = [];

    for (const [name, version] of Object.entries(devDeps)) {
        // Check if it's a @minsky/* package with local path
        // Exclude core libraries like @minsky/menu, @minsky/core, etc.
        const coreLibs = ['@minsky/menu', '@minsky/core', '@minsky/shared', '@minsky/minsky-server', '@minsky/ui-components'];
        if (!name.startsWith('@minsky/') || coreLibs.includes(name)) {
            continue;
        }

        // Check if it's a local path (with or without file: prefix)
        let relativePath = version;
        if (version.startsWith('file:')) {
            relativePath = version.replace('file:', '');
        } else if (!version.startsWith('.') && !version.startsWith('/')) {
            // Not a local path (probably npm version), skip
            continue;
        }

        const absolutePath = path.resolve(GUI_JS_ROOT, relativePath);
        const manifestPath = path.join(absolutePath, 'manifest.json');

        if (fs.existsSync(manifestPath)) {
            mods.push({
                name,
                path: absolutePath,
                manifestPath
            });
        } else {
            console.warn(`Warning: Mod ${name} has no manifest.json at ${absolutePath}`);
        }
    }

    return mods;
}

// Collected data
const mods = [];
const topLevelMenus = [];
const menuItems = [];
const commands = [];
const routes = [];
const ipcHandlers = [];

// Process each installed mod
for (const modInfo of findInstalledMods()) {
    const manifest = JSON.parse(fs.readFileSync(modInfo.manifestPath, 'utf8'));
    if (!manifest.id) {
        console.warn(`Warning: Mod at ${modInfo.path} has no id in manifest.json`);
        continue;
    }

    console.log(`Processing: ${manifest.id} (${modInfo.name})`);
    mods.push(manifest.id);

    const c = manifest.contributes || {};

    // Menus
    for (const m of c.menus?.topLevel || []) {
        topLevelMenus.push({ ...m, modId: manifest.id });
    }
    for (const m of c.menus?.items || []) {
        menuItems.push({ ...m, modId: manifest.id });
    }

    // Commands
    for (const cmd of c.commands || []) {
        commands.push({ ...cmd, modId: manifest.id });
    }

    // Routes - use direct file path to avoid barrel import issues
    for (const r of c.routes || []) {
        routes.push({
            path: r.path,
            module: r.module,
            modId: manifest.id,
            packageName: modInfo.name,
            // Use direct file path if specified, otherwise fall back to package root
            importPath: r.file ? `${modInfo.name}/${r.file}` : modInfo.name
        });
    }

    // IPC - use npm package path for import
    for (const ipc of c.ipc || []) {
        ipcHandlers.push({
            channel: ipc.channel,
            modId: manifest.id,
            packageName: modInfo.name
        });
    }
}

// Generate frontend config
const frontend = `// AUTO-GENERATED - DO NOT EDIT
import { Routes } from '@angular/router';

export const activeMods = ${JSON.stringify(mods)};
export const topLevelMenus = ${JSON.stringify(topLevelMenus, null, 2)};
export const menuItems = ${JSON.stringify(menuItems, null, 2)};
export const commands = ${JSON.stringify(commands, null, 2)};

export const modRoutes: Routes = [
${routes.map(r => `  { path: '${r.path}', loadChildren: () => import('${r.importPath}').then(m => m.${r.module}) },`).join('\n')}
];
`;

// Generate backend config
const backend = `// AUTO-GENERATED - DO NOT EDIT
export const modIpcHandlers = [
${ipcHandlers.map(h => `  { channel: '${h.channel}', handler: async (e: any, ...args: any[]) => ((await import('${h.packageName}/src/lib/ipc-handlers')).ipcHandlers['${h.channel}'] as any)(...args) },`).join('\n')}
];
`;

fs.mkdirSync(path.dirname(OUTPUT_FRONTEND), { recursive: true });
fs.writeFileSync(OUTPUT_FRONTEND, frontend);
fs.writeFileSync(OUTPUT_BACKEND, backend);

console.log(`Generated configs. Mods: ${mods.length}, Menus: ${topLevelMenus.length}, Items: ${menuItems.length}`);
