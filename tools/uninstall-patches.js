const fs = require('fs');
const path = require('path');
const { findGuiJsRoot } = require('./patch-base');

// Restore files from backups
function restoreBackups(guiJsRoot) {
    console.log('Restoring files from backups...');
    
    const filesToRestore = [
        'libs/shared/src/index.ts',
        'libs/menu/src/lib/simulation/simulation-routing.module.ts',
        'apps/minsky-electron/src/app/managers/ApplicationMenuManager.ts',
        'apps/minsky-electron/src/app/events/electron.events.ts',
        'tsconfig.base.json',
        'libs/shared/tsconfig.lib.json',
        'apps/minsky-electron/tsconfig.app.json',
        'apps/minsky-web/tsconfig.app.json'
    ];
    
    let restored = 0;
    for (const file of filesToRestore) {
        const filePath = path.join(guiJsRoot, file);
        const backupPath = filePath + '.modding-backup';
        
        if (fs.existsSync(backupPath)) {
            fs.copyFileSync(backupPath, filePath);
            fs.unlinkSync(backupPath);
            console.log(`  Restored: ${file}`);
            restored++;
        }
    }
    
    // Remove ModRegistry if it exists
    const modRegistryPath = path.join(guiJsRoot, 'libs/shared/src/lib/modding/ModRegistry.ts');
    if (fs.existsSync(modRegistryPath)) {
        fs.unlinkSync(modRegistryPath);
        console.log('  Removed: ModRegistry.ts');
    }
    
    // Remove modding directory if empty
    const moddingDir = path.join(guiJsRoot, 'libs/shared/src/lib/modding');
    try {
        const entries = fs.readdirSync(moddingDir);
        // Only remove if only generated files remain (or empty)
        const nonGenerated = entries.filter(e => 
            !e.includes('.generated.') && e !== 'ModRegistry.ts'
        );
        if (nonGenerated.length === 0) {
            // Remove generated files
            entries.forEach(e => {
                if (e.includes('.generated.')) {
                    fs.unlinkSync(path.join(moddingDir, e));
                }
            });
            // Try to remove directory (might fail if not empty, that's ok)
            try {
                fs.rmdirSync(moddingDir);
                console.log('  Removed: modding directory');
            } catch (e) {
                // Directory not empty, that's fine
            }
        }
    } catch (e) {
        // Directory doesn't exist or can't be read, that's fine
    }
    
    if (restored > 0) {
        console.log(`\n✅ Restored ${restored} file(s) from backups.`);
        console.log('Modding system patches have been removed.');
    } else {
        console.log('\n⚠️  No backup files found. Installation may not have been patched.');
    }
}

// Main
if (require.main === module) {
    try {
        const guiJsRoot = findGuiJsRoot();
        console.log(`Uninstalling modding patches from: ${guiJsRoot}\n`);
        restoreBackups(guiJsRoot);
    } catch (e) {
        console.error('Error:', e.message);
        process.exit(1);
    }
}

module.exports = { restoreBackups };
