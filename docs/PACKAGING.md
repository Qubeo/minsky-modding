# Cross-Platform Packaging

Build distributable Minsky packages with mods for colleagues.

## Quick Reference

| Platform | Build Command | Output |
|----------|--------------|--------|
| Linux | `npx electron-builder --linux AppImage` | `dist/*.AppImage` |
| Windows | `npx electron-builder --win` | `dist/win-unpacked/` |
| macOS | `npx electron-builder --mac` | `dist/*.dmg` |

## Linux Builds (Native)

Works directly since you have the Linux backend:

```bash
cd gui-js
bun run build:electron
npx electron-builder --linux AppImage

# Share the AppImage
ls dist/*.AppImage
```

## Windows Builds (From Linux)

The frontend builds cross-platform, but the **backend binary** (`minskyRESTService.node`) must be Windows-native.

### Step 1: Build the Frontend

```bash
cd gui-js
bun run build:electron
npx electron-builder --win --x64
# Ignore the Wine error - unpacked app is created
```

### Step 2: Swap the Backend Binary

The build creates `dist/win-unpacked/` with a Linux `.node` file. Replace it:

```bash
# Download official Minsky Windows release
# Extract minskyRESTService.node from it

# Replace Linux binary with Windows binary
cp /path/to/windows/minskyRESTService.node \
   dist/win-unpacked/resources/build/minskyRESTService.node
```

### Step 3: Package for Distribution

```bash
# Option A: Zip the folder (no installer needed)
cd dist
zip -r minsky-modded-win64.zip win-unpacked/

# Option B: Create installer (requires Wine)
sudo pacman -S wine  # or apt install wine
npx electron-builder --win --x64
# Creates dist/minsky-Setup-X.X.X.exe
```

## macOS Builds

Can build from Linux but **code signing** requires macOS for distribution:

```bash
npx electron-builder --mac --x64
# Creates unsigned .app - works locally but may show security warnings
```

For signed distribution, build on macOS with Apple Developer credentials.

## Verifying the Package

Before sharing, test that the package works:

1. **Linux**: Run the AppImage on a different machine
2. **Windows**: Run in a VM or ask colleague to test
3. **Check**: Mods appear in Simulation menu, windows open correctly

## Automated Builds (Future)

For regular releases, set up GitHub Actions:

```yaml
# .github/workflows/release.yml
name: Build Release
on:
  push:
    tags: ['v*']

jobs:
  build:
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest, macos-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v1
      - run: bun install
      - run: bun run build:electron
      - run: npx electron-builder
      - uses: actions/upload-artifact@v4
        with:
          name: dist-${{ matrix.os }}
          path: dist/*
```

## Troubleshooting

### "Wine is required"
Only needed for creating .exe installer, not the app itself. Use `dist/win-unpacked/` directly.

### App crashes on Windows
Backend binary mismatch. Ensure `minskyRESTService.node` is Windows PE format:
```bash
file dist/win-unpacked/resources/build/minskyRESTService.node
# Should say: PE32+ executable (DLL)
# NOT: ELF 64-bit LSB shared object
```

### Missing dynamic libraries
Check if `node-addons/` or `dynamic_libraries/` folders are needed from the official release.
