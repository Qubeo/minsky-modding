const fs = require('fs');
const path = require('path');
const child_process = require('child_process');
const readline = require('readline');

const { isPatched, applyPatches, findGuiJsRoot } = require('./patch-base');

// Ask user a yes/no question
function askQuestion(question) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    return new Promise((resolve) => {
        rl.question(question + ' (y/n): ', (answer) => {
            rl.close();
            resolve(answer.toLowerCase().trim() === 'y' || answer.toLowerCase().trim() === 'yes');
        });
    });
}

const args = process.argv.slice(2);
const autoPatch = args.includes('--patch');
const filteredArgs = args.filter(arg => arg !== '--patch');

if (filteredArgs.length === 0) {
    console.error('Usage: bun tools/install-mod.js [--patch] <mod-id or absolute-path>');
    console.error('  --patch   : Automatically patch installation if not patched');
    console.error('');
    console.error('Mods are installed as npm packages via "bun add" or "npm install".');
    process.exit(1);
}

// Wrap main logic in async function to use await
(async () => {
const modIdentifier = filteredArgs[0];
let sourcePath;
let modId;

if (path.isAbsolute(modIdentifier)) {
    sourcePath = modIdentifier;
    modId = path.basename(modIdentifier);
} else {
    modId = modIdentifier;
    sourcePath = path.resolve(__dirname, '../mods', modId);
}

const GUI_JS_ROOT = findGuiJsRoot();
console.log(`Using gui-js at: ${GUI_JS_ROOT}`);

// Check if installation is patched for modding
if (!isPatched(GUI_JS_ROOT)) {
    console.log('\n⚠️  This Minsky installation is not patched for modding.');
    console.log('The modding system requires base code patches to work.');
    console.log('Backups will be created with .modding-backup extension.\n');

    let shouldPatch = false;
    if (autoPatch) {
        shouldPatch = true;
    } else if (process.stdin.isTTY) {
        shouldPatch = await askQuestion('Would you like to patch the installation now?');
    } else {
        console.log('Non-interactive mode: skipping patching. Use --patch flag to patch automatically.');
        process.exit(1);
    }

    if (!shouldPatch) {
        console.log('Installation cancelled. Mods will not work without patching.');
        process.exit(1);
    }

    applyPatches(GUI_JS_ROOT);
    console.log('');
}

if (!fs.existsSync(sourcePath)) {
    console.error(`Error: Mod source not found at ${sourcePath}`);
    process.exit(1);
}

// Check that the mod has a package.json with proper name
const modPackageJson = path.join(sourcePath, 'package.json');
if (!fs.existsSync(modPackageJson)) {
    console.error(`Error: Mod at ${sourcePath} does not have a package.json`);
    console.error('Each mod must have a package.json with "name": "@minsky/<mod-id>"');
    process.exit(1);
}

const modPackage = JSON.parse(fs.readFileSync(modPackageJson, 'utf8'));
if (!modPackage.name || !modPackage.name.startsWith('@minsky/')) {
    console.error(`Error: Mod package.json must have a name starting with "@minsky/"`);
    console.error(`Current name: ${modPackage.name || '(none)'}`);
    process.exit(1);
}

// Copy mods to libs/mods/ (inside gui-js, within rootDir)
// This keeps files as part of the project, not as node_modules dependencies,
// avoiding Vite's dependency pre-bundling which can't resolve TS relative imports

const modName = path.basename(sourcePath);
const targetDir = path.join(GUI_JS_ROOT, 'libs', 'mods', modName);

console.log(`Installing ${modPackage.name} by copying to libs/mods/`);

// Ensure libs/mods directory exists
const modsDir = path.join(GUI_JS_ROOT, 'libs', 'mods');
if (!fs.existsSync(modsDir)) {
    fs.mkdirSync(modsDir, { recursive: true });
}

// Remove existing installation
if (fs.existsSync(targetDir)) {
    console.log(`Removing existing installation at ${targetDir}`);
    fs.rmSync(targetDir, { recursive: true, force: true });
}

// Copy the mod source
try {
    console.log(`Copying ${sourcePath} to ${targetDir}`);
    fs.cpSync(sourcePath, targetDir, { recursive: true });
    console.log(`\n✅ Installed ${modPackage.name} successfully.`);
} catch (e) {
    console.error(`Failed to install mod ${modId}:`, e.message);
    process.exit(1);
}

// Update package.json to track the mod (for later uninstall/regeneration)
const pkgJsonPath = path.join(GUI_JS_ROOT, 'package.json');
if (fs.existsSync(pkgJsonPath)) {
    const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    if (!pkgJson.devDependencies) pkgJson.devDependencies = {};
    pkgJson.devDependencies[modPackage.name] = `file:${path.relative(GUI_JS_ROOT, sourcePath)}`;
    fs.writeFileSync(pkgJsonPath, JSON.stringify(pkgJson, null, 2) + '\n');
    console.log(`Updated package.json with ${modPackage.name}`);
}

// Update tsconfig.base.json to add path mapping for this mod
const tsconfigPath = path.join(GUI_JS_ROOT, 'tsconfig.base.json');
if (fs.existsSync(tsconfigPath)) {
    const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
    if (!tsconfig.compilerOptions.paths) {
        tsconfig.compilerOptions.paths = {};
    }
    // Add path mapping for the mod package name
    tsconfig.compilerOptions.paths[modPackage.name] = [`libs/mods/${modName}/src/index.ts`];
    tsconfig.compilerOptions.paths[`${modPackage.name}/*`] = [`libs/mods/${modName}/*`];
    fs.writeFileSync(tsconfigPath, JSON.stringify(tsconfig, null, 2) + '\n');
    console.log(`Updated tsconfig.base.json with path mapping for ${modPackage.name}`);
}

// Trigger config regeneration
console.log('\nRegenerating mod config...');
try {
    child_process.execSync('bun generate-mod-config.js', {
        cwd: __dirname, // Run from tools folder
        stdio: 'inherit'
    });
} catch (e) {
    console.error('Failed to regenerate config.');
}
})();
