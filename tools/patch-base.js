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

// Check if installation is already patched
function isPatched(guiJsRoot) {
    const modRegistryPath = path.join(guiJsRoot, 'libs/shared/src/lib/modding/ModRegistry.ts');
    const sharedIndexPath = path.join(guiJsRoot, 'libs/shared/src/index.ts');
    const simRoutingPath = path.join(guiJsRoot, 'libs/menu/src/lib/simulation/simulation-routing.module.ts');
    const appMenuPath = path.join(guiJsRoot, 'apps/minsky-electron/src/app/managers/ApplicationMenuManager.ts');
    const electronEventsPath = path.join(guiJsRoot, 'apps/minsky-electron/src/app/events/electron.events.ts');
    const tsconfigPath = path.join(guiJsRoot, 'tsconfig.base.json');
    
    // Check if ModRegistry exists
    if (!fs.existsSync(modRegistryPath)) return false;
    
    // Check if shared/index.ts exports ModRegistry
    if (fs.existsSync(sharedIndexPath)) {
        const content = fs.readFileSync(sharedIndexPath, 'utf8');
        if (!content.includes("modding/ModRegistry")) return false;
    } else return false;
    
    // Check if simulation-routing uses ModRegistry
    if (fs.existsSync(simRoutingPath)) {
        const content = fs.readFileSync(simRoutingPath, 'utf8');
        if (!content.includes("ModRegistry.getRoutes()")) return false;
    } else return false;
    
    // Check if ApplicationMenuManager uses ModRegistry
    if (fs.existsSync(appMenuPath)) {
        const content = fs.readFileSync(appMenuPath, 'utf8');
        if (!content.includes("ModRegistry")) return false;
    } else return false;
    
    // Check if electron.events registers IPC handlers
    if (fs.existsSync(electronEventsPath)) {
        const content = fs.readFileSync(electronEventsPath, 'utf8');
        if (!content.includes("modIpcHandlers")) return false;
    } else return false;
    
    // Note: With npm package approach, we no longer need tsconfig wildcard paths
    // Mods are resolved via node_modules like any npm package

    return true;
}

// Create backup of a file
function backupFile(filePath) {
    if (!fs.existsSync(filePath)) return;
    const backupPath = filePath + '.modding-backup';
    if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(filePath, backupPath);
        console.log(`  Backed up: ${path.relative(process.cwd(), filePath)}`);
    }
}

// Note: Removed symlink-related helper functions
// With npm package approach, mods are installed as regular npm packages

// Apply patches
function applyPatches(guiJsRoot) {
    console.log('Applying modding system patches...');
    
    // 1. Create ModRegistry.ts
    const moddingDir = path.join(guiJsRoot, 'libs/shared/src/lib/modding');
    if (!fs.existsSync(moddingDir)) {
        fs.mkdirSync(moddingDir, { recursive: true });
    }
    
    const modRegistryPath = path.join(moddingDir, 'ModRegistry.ts');
    const modRegistryContent = `import { activeMods, topLevelMenus, menuItems, commands, modRoutes } from './mod-config.frontend.generated';

export interface TopLevelMenu {
    id: string;
    label: string;
    after?: string;
    modId: string;
}

export interface MenuItem {
    menu: string;
    label: string;
    command: string;
    modId: string;
}

export interface Command {
    id: string;
    route?: string;
    window?: { width: number; height: number; title?: string };
    modId: string;
}

export class ModRegistry {
    static getActiveMods(): string[] {
        return activeMods;
    }

    static getRoutes(): any[] {
        return modRoutes;
    }

    static getTopLevelMenus(): TopLevelMenu[] {
        return topLevelMenus as TopLevelMenu[];
    }

    static getMenuItems(): MenuItem[] {
        return menuItems as MenuItem[];
    }

    static getCommands(): Command[] {
        return commands as Command[];
    }

    static getCommand(id: string): Command | undefined {
        return (commands as Command[]).find(c => c.id === id);
    }
}
`;
    if (!fs.existsSync(modRegistryPath)) {
        fs.writeFileSync(modRegistryPath, modRegistryContent);
        console.log('  Created: ModRegistry.ts');
    }

    // 1b. Create stub generated config files (so TypeScript can compile with zero mods)
    const frontendStubPath = path.join(moddingDir, 'mod-config.frontend.generated.ts');
    const frontendStub = `// AUTO-GENERATED STUB - Will be overwritten when mods are installed
import { Routes } from '@angular/router';

export const activeMods: string[] = [];
export const topLevelMenus: any[] = [];
export const menuItems: any[] = [];
export const commands: any[] = [];
export const modRoutes: Routes = [];
`;
    if (!fs.existsSync(frontendStubPath)) {
        fs.writeFileSync(frontendStubPath, frontendStub);
        console.log('  Created: mod-config.frontend.generated.ts (stub)');
    }

    const backendStubPath = path.join(moddingDir, 'mod-config.backend.generated.ts');
    const backendStub = `// AUTO-GENERATED STUB - Will be overwritten when mods are installed
export const modIpcHandlers: { channel: string; handler: (...args: any[]) => any }[] = [];
`;
    if (!fs.existsSync(backendStubPath)) {
        fs.writeFileSync(backendStubPath, backendStub);
        console.log('  Created: mod-config.backend.generated.ts (stub)');
    }
    
    // 2. Patch shared/src/index.ts
    const sharedIndexPath = path.join(guiJsRoot, 'libs/shared/src/index.ts');
    backupFile(sharedIndexPath);
    if (fs.existsSync(sharedIndexPath)) {
        let content = fs.readFileSync(sharedIndexPath, 'utf8');
        if (!content.includes("modding/ModRegistry")) {
            // Add export at the end
            content = content.trim() + '\nexport * from \'./lib/modding/ModRegistry\';\n';
            fs.writeFileSync(sharedIndexPath, content);
            console.log('  Patched: shared/src/index.ts');
        }
    }
    
    // 3. Patch simulation-routing.module.ts
    const simRoutingPath = path.join(guiJsRoot, 'libs/menu/src/lib/simulation/simulation-routing.module.ts');
    backupFile(simRoutingPath);
    if (fs.existsSync(simRoutingPath)) {
        let content = fs.readFileSync(simRoutingPath, 'utf8');
        if (!content.includes("ModRegistry.getRoutes()")) {
            // Add import
            if (!content.includes("import { ModRegistry }")) {
                const importMatch = content.match(/import.*from '@minsky\/shared'/);
                if (importMatch) {
                    content = content.replace(
                        /import.*from '@minsky\/shared'/,
                        "import { ModRegistry } from '@minsky/shared'"
                    );
                } else {
                    // Add import after other imports - find last line starting with "import "
                    const lines = content.split('\n');
                    let lastImportIndex = -1;
                    for (let i = 0; i < lines.length; i++) {
                        if (/^\s*import\s+/.test(lines[i])) {
                            lastImportIndex = i;
                        }
                    }
                    if (lastImportIndex >= 0) {
                        lines.splice(lastImportIndex + 1, 0, "import { ModRegistry } from '@minsky/shared';");
                        content = lines.join('\n');
                    }
                }
            }
            // Add routes
            content = content.replace(
                /const routes: Routes = \[([\s\S]*?)\];/,
                (match, routesContent) => {
                    // Trim and ensure proper comma placement
                    const trimmed = routesContent.trim();
                    // If content doesn't end with comma, add one
                    const withComma = trimmed.endsWith(',') ? trimmed : trimmed + ',';
                    return `const routes: Routes = [${withComma}\n  ...ModRegistry.getRoutes(),\n];`;
                }
            );
            fs.writeFileSync(simRoutingPath, content);
            console.log('  Patched: simulation-routing.module.ts');
        }
    }
    
    // 4. Patch ApplicationMenuManager.ts
    const appMenuPath = path.join(guiJsRoot, 'apps/minsky-electron/src/app/managers/ApplicationMenuManager.ts');
    backupFile(appMenuPath);
    if (fs.existsSync(appMenuPath)) {
        let content = fs.readFileSync(appMenuPath, 'utf8');
        if (!content.includes("ModRegistry")) {
            // Add ModRegistry to existing @minsky/shared import
            const sharedImportMatch = content.match(/import\s*\{([^}]+)\}\s*from\s*'@minsky\/shared';/s);
            if (sharedImportMatch) {
                const originalImport = sharedImportMatch[0];
                const imports = sharedImportMatch[1];
                // Add ModRegistry before the closing brace
                const newImport = originalImport.replace(
                    /(\s*)\}\s*from\s*'@minsky\/shared';/,
                    '$1  ModRegistry,\n} from \'@minsky/shared\';'
                );
                content = content.replace(originalImport, newImport);
            } else {
                // If no @minsky/shared import exists, add a new one
                const lines = content.split('\n');
                let lastImportIndex = -1;
                for (let i = 0; i < lines.length; i++) {
                    if (/^\s*import\s+/.test(lines[i])) {
                        lastImportIndex = i;
                    } else if (lastImportIndex >= 0 && lines[i].trim() !== '' && !lines[i].trim().startsWith('//')) {
                        break;
                    }
                }
                if (lastImportIndex >= 0) {
                    lines.splice(lastImportIndex + 1, 0, "import { ModRegistry } from '@minsky/shared';");
                    content = lines.join('\n');
                }
            }
            
            // Add menu integration after menu creation
            const menuCreation = content.indexOf('Menu.buildFromTemplate([');
            if (menuCreation !== -1) {
                const menuEnd = content.indexOf(']);', menuCreation);
                const afterMenu = content.indexOf('\n', menuEnd);
                const insertionPoint = afterMenu + 1;
                
                const menuIntegration = `
    // [Modding] Create top-level menus from mods
    const menuLabels = ['File', 'Edit', 'Bookmarks', 'Insert', 'Options', 'Simulation', 'Help'];
    for (const menuDef of ModRegistry.getTopLevelMenus()) {
      const afterIndex = menuDef.after 
        ? menuLabels.findIndex(l => l.toLowerCase() === menuDef.after.toLowerCase())
        : menuLabels.length - 1;
      const insertAt = afterIndex >= 0 ? afterIndex + 1 : menuLabels.length;
      
      menu.insert(insertAt, new MenuItem({
        id: menuDef.id,
        label: menuDef.label,
        submenu: []
      }));
      menuLabels.splice(insertAt, 0, menuDef.label);
    }

    // [Modding] Add menu items to menus (existing or newly created)
    for (const item of ModRegistry.getMenuItems()) {
      const targetMenu = menu.items.find(m => 
        m.id === item.menu || m.label?.toLowerCase() === item.menu.toLowerCase()
      );
      if (targetMenu && targetMenu.submenu) {
        const command = ModRegistry.getCommand(item.command);
        targetMenu.submenu.append(new MenuItem({
          label: item.label,
          click: () => {
            if (command?.route) {
              const win = command.window || { width: 600, height: 500, title: item.label };
              WindowManager.createPopupWindowWithRouting({
                width: win.width,
                height: win.height,
                title: win.title || item.label,
                url: \`#/headless/menu/simulation/\${command.route}\`,
              });
            }
          }
        }));
      }
    }

`;
                content = content.slice(0, insertionPoint) + menuIntegration + content.slice(insertionPoint);
            }
            fs.writeFileSync(appMenuPath, content);
            console.log('  Patched: ApplicationMenuManager.ts');
        }
    }
    
    // 5. Patch electron.events.ts
    const electronEventsPath = path.join(guiJsRoot, 'apps/minsky-electron/src/app/events/electron.events.ts');
    backupFile(electronEventsPath);
    if (fs.existsSync(electronEventsPath)) {
        let content = fs.readFileSync(electronEventsPath, 'utf8');
        if (!content.includes("modIpcHandlers")) {
            // Add import - find last complete import statement (ending with ;)
            const lines = content.split('\n');
            let lastImportIndex = -1;
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                // Track lines that have import and end with semicolon, or continuation lines
                if (/^\s*import\s+/.test(line) || (lastImportIndex >= 0 && lastImportIndex === i - 1 && !lines[i-1].includes(';'))) {
                    lastImportIndex = i;
                    // If this line ends with semicolon, we found a complete import
                    if (line.includes(';')) {
                        // Continue to next to find if there are more imports
                    }
                } else if (lastImportIndex >= 0 && line.trim() !== '' && !line.trim().startsWith('//') && !line.trim().startsWith('*') && !line.trim().startsWith('}')) {
                    // Stop when we hit non-import content
                    break;
                }
            }
            if (lastImportIndex >= 0) {
                lines.splice(lastImportIndex + 1, 0, "import { modIpcHandlers } from '../../../../../libs/shared/src/lib/modding/mod-config.backend.generated';");
                content = lines.join('\n');
            }
            
            // Add IPC handler registration in bootstrapElectronEvents
            content = content.replace(
                /static bootstrapElectronEvents\(\): Electron\.IpcMain \{[\s\S]*?return ipcMain;/,
                (match) => {
                    return match.replace(
                        'return ipcMain;',
                        `    // [Modding] Register Mod IPC Handlers
    modIpcHandlers.forEach(h => {
      console.log(\`[Modding] Registering IPC handle: \${h.channel}\`);
      ipcMain.handle(h.channel, h.handler);
    });

    return ipcMain;`
                    );
                }
            );
            fs.writeFileSync(electronEventsPath, content);
            console.log('  Patched: electron.events.ts');
        }
    }
    
    // Note: With npm package approach, we no longer need to patch tsconfig files
    // Mods are resolved via node_modules like any npm package
    // The paths are already set up correctly in the original tsconfig.base.json

    console.log('Patches applied successfully!');
}

// Main
if (require.main === module) {
    const guiJsRoot = findGuiJsRoot();
    
    if (isPatched(guiJsRoot)) {
        console.log('Installation is already patched for modding.');
        process.exit(0);
    }
    
    console.log('Installation is not patched for modding.');
    console.log('This will modify base Minsky files to enable the modding system.');
    console.log('Backups will be created with .modding-backup extension.');
    
    // In interactive mode, we'd ask here, but for now we'll just apply
    applyPatches(guiJsRoot);
}

module.exports = { isPatched, applyPatches, findGuiJsRoot };
