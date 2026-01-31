# Managing Upstream Minsky Repository

This guide explains how to manage the upstream Minsky repository while maintaining your modding patches.

## Overview

The Minsky modding system requires patches to the base Minsky codebase. This document describes the recommended workflow for:
- Tracking upstream Minsky releases
- Maintaining your patched version
- Syncing with upstream updates
- Contributing fixes back to upstream

## Why Fork Instead of Direct Clone?

### Fork + Upstream Remote (Recommended)
- ✅ Push your patched version to your fork
- ✅ Easy sync when upstream releases new versions
- ✅ Can create PRs for bug fixes or improvements
- ✅ Maintains working state between upstream updates
- ✅ Clear separation: upstream = clean, fork = patched

### Direct Clone (Not Recommended)
- ❌ Can't push your modding patches anywhere
- ❌ Lose patched state if you need to re-clone
- ❌ Harder to track "what did I change?"
- ❌ No backup of your working version

---

## Initial Setup

### Step 1: Fork on GitHub

**Option A: Using GitHub CLI**
```bash
gh repo fork highperformancecoder/minsky --clone=false --remote=false
```

**Option B: Using GitHub Web Interface**
1. Visit https://github.com/highperformancecoder/minsky
2. Click "Fork" button (top right)
3. Select your account as destination

### Step 2: Clone Your Fork

```bash
# Navigate to minsky-dev directory
cd ~/prog/minsky-dev

# Backup existing installation (if any)
if [ -d "minsky" ]; then
  mv minsky minsky.backup.$(date +%Y%m%d)
fi

# Clone your fork
gh repo clone Qubeo/minsky minsky
cd minsky
```

### Step 3: Add Upstream Remote

```bash
# Add the original repository as "upstream"
git remote add upstream https://github.com/highperformancecoder/minsky.git

# Fetch upstream branches and tags
git fetch upstream --tags

# Verify remotes are set up correctly
git remote -v
```

**Expected output:**
```
origin    https://github.com/Qubeo/minsky.git (fetch)
origin    https://github.com/Qubeo/minsky.git (push)
upstream  https://github.com/highperformancecoder/minsky.git (fetch)
upstream  https://github.com/highperformancecoder/minsky.git (push)
```

### Step 4: Choose Your Base Version

**Option A: Stable Release (Recommended)**
```bash
# List available release tags
git tag | grep -E "^v?[0-9]+\.[0-9]+\.[0-9]+$" | sort -V | tail -10

# Checkout the desired release (e.g., 3.22.0)
git checkout tags/v3.22.0 -b minsky-3.22.0-modded
```

**Option B: Development Branch**
```bash
# Checkout develop branch for latest features
git checkout -b modded-develop upstream/develop
```

**Recommendation:** Use stable releases (Option A) for production modding work.

### Step 5: Apply Modding Patches

```bash
# Apply patches using the patch tool
cd ~/prog/minsky-dev/modding/tools
./apply-patches.sh

# Return to minsky directory
cd ~/prog/minsky-dev/minsky

# Review what was patched
git status
git diff
```

### Step 6: Commit and Push Patched Version

```bash
# Add all patched files
git add .

# Commit with descriptive message
git commit -m "Apply modding system patches for v3.22.0

- Add ModRegistry for runtime mod access
- Patch ApplicationMenuManager for mod menus
- Patch simulation routing for mod routes
- Add IPC handler registration in electron.events
- Update shared exports for modding infrastructure

Patches maintained in: https://github.com/Qubeo/minsky-modding
Applied via: modding/tools/apply-patches.sh"

# Push to your fork
git push -u origin minsky-3.22.0-modded
```

### Step 7: Build and Test

```bash
# Install dependencies
cd gui-js
bun install

# Start development server
bun start

# Verify modding system is working
# (Test by installing a sample mod)
```

---

## Branch Strategy

Maintain this structure in your fork:

```
Qubeo/minsky (your fork)
│
├── main (or master)           → Track upstream/main (clean, no patches)
├── develop                    → Track upstream/develop (clean, no patches)
│
└── minsky-3.22.0-modded      → Your working branch (patched)
    minsky-3.23.0-modded      → Future versions (patched)
```

**Rules:**
- Keep `main`/`develop` clean (mirror upstream exactly)
- Do all work in `*-modded` branches
- One branch per upstream version
- Never commit modding patches to `main`/`develop`

---

## Ongoing Workflow

### Daily Development

```bash
# Your daily work happens in:
~/prog/minsky-dev/modding/   # Modding framework
~/prog/minsky-dev/mods/       # Your mods

# The minsky/ directory stays relatively stable
# Only touch it when updating patches
```

### Updating Modding Patches

When you improve the modding patches in `modding/tools/patch-base.js`:

```bash
# 1. Test new patches on a clean checkout first
cd ~/prog/minsky-dev/minsky
git stash  # Save current state

# 2. Reset to clean state
git reset --hard HEAD
cd ~/prog/minsky-dev/modding/tools
./uninstall-patches.js  # Remove old patches

# 3. Apply new patches
./apply-patches.sh

# 4. Test thoroughly
cd ~/prog/minsky-dev/minsky/gui-js
bun start

# 5. If working, commit
cd ~/prog/minsky-dev/minsky
git add .
git commit -m "Update modding patches: <description>"
git push origin minsky-3.22.0-modded
```

### Syncing with Upstream Updates

Check for upstream updates periodically:

```bash
cd ~/prog/minsky-dev/minsky

# Fetch latest from upstream
git fetch upstream --tags

# See what's new since your base version
git log HEAD..upstream/develop --oneline --graph

# Check for new releases
git tag -l "v3.*" | sort -V | tail -5
```

### Upgrading to New Upstream Release

When a new version is released (e.g., v3.23.0):

**Method 1: New Branch (Recommended)**
```bash
# Create new branch from new release
git checkout tags/v3.23.0 -b minsky-3.23.0-modded

# Re-apply patches
cd ~/prog/minsky-dev/modding/tools
./apply-patches.sh

# Test thoroughly
cd ~/prog/minsky-dev/minsky/gui-js
bun install
bun start

# Commit and push
cd ~/prog/minsky-dev/minsky
git add .
git commit -m "Apply modding patches to v3.23.0"
git push -u origin minsky-3.23.0-modded
```

**Method 2: Rebase Existing Branch**
```bash
# Fetch latest
git fetch upstream --tags

# Rebase your patches onto new version
git checkout minsky-3.22.0-modded
git rebase tags/v3.23.0

# If conflicts, resolve them:
# - Edit conflicted files
# - git add <resolved-files>
# - git rebase --continue

# Test thoroughly, then push
git push origin minsky-3.22.0-modded --force-with-lease
```

**Recommendation:** Use Method 1 (new branch) for major version changes. Use Method 2 (rebase) for minor updates.

### Contributing Fixes to Upstream

If you find and fix a bug in Minsky core:

```bash
# 1. Create a clean branch from upstream
git checkout upstream/develop -b fix-bug-description

# 2. Make your fix (WITHOUT modding patches)
# Edit files...
git add <fixed-files>
git commit -m "Fix: <clear description of bug fix>"

# 3. Push to your fork
git push -u origin fix-bug-description

# 4. Create PR to upstream
gh pr create --repo highperformancecoder/minsky \
  --title "Fix: <description>" \
  --body "Description of fix and testing done"

# 5. Return to your working branch
git checkout minsky-3.22.0-modded
```

---

## Common Operations

### Check Current Version

```bash
cd ~/prog/minsky-dev/minsky

# Show current branch
git branch --show-current

# Show base version tag
git describe --tags

# Show upstream remote status
git remote -v
```

### Clean Reset to Patched State

```bash
# Discard all uncommitted changes
git reset --hard HEAD

# Clean untracked files
git clean -fd

# Verify patches are intact
cd gui-js/libs/shared/src/lib/modding
ls -la  # Should see ModRegistry.ts and generated configs
```

### View Patch Diff

```bash
# See what patches changed from base version
git diff tags/v3.22.0 HEAD

# See only modding-related changes
git diff tags/v3.22.0 HEAD -- \
  gui-js/libs/shared/src/lib/modding/ \
  gui-js/libs/shared/src/index.ts \
  gui-js/apps/minsky-electron/src/app/
```

### Backup Your Patches

```bash
# Export patches as files (for sharing or backup)
git format-patch tags/v3.22.0..HEAD -o ~/minsky-patches/

# Later, apply patches to fresh clone:
cd ~/new-clone
git apply ~/minsky-patches/*.patch
```

---

## Troubleshooting

### "My patches got lost after git pull"

**Cause:** Pulled from upstream instead of your fork.

**Fix:**
```bash
# Check current remote tracking
git branch -vv

# Should track your fork (origin), not upstream
# If tracking upstream, fix it:
git branch --set-upstream-to=origin/minsky-3.22.0-modded

# Re-apply patches if lost
cd ~/prog/minsky-dev/modding/tools
./apply-patches.sh
git add . && git commit -m "Re-apply modding patches"
```

### "Conflicts when rebasing on new version"

**Cause:** Upstream changed files that patches also modify.

**Fix:**
```bash
# During rebase conflict:
git status  # See conflicted files

# Edit each file to resolve conflicts
# Look for <<<<<<< HEAD markers

# After resolving:
git add <resolved-files>
git rebase --continue

# If too complex, abort and use new branch instead:
git rebase --abort
git checkout tags/v3.23.0 -b minsky-3.23.0-modded
# Re-apply patches fresh
```

### "Can't find release tag v3.22.0"

**Cause:** Tag might be named differently.

**Fix:**
```bash
# List all tags
git tag | grep 3.22

# Common patterns:
# - v3.22.0 (with v prefix)
# - 3.22.0 (without v)
# - release-3.22.0
# - 3.22.0-stable

# Use the correct tag name
git checkout tags/<actual-tag-name> -b minsky-3.22.0-modded
```

### "Patches fail to apply"

**Cause:** Base code structure changed significantly.

**Fix:**
```bash
# Check patch-base.js for file paths
cd ~/prog/minsky-dev/modding/tools
cat patch-base.js | grep "path.join"

# Update paths in patch-base.js if files moved
# Then re-run:
./apply-patches.sh
```

---

## Quick Reference

### Common Commands

```bash
# Check status
git status
git remote -v
git branch --show-current

# Sync with upstream
git fetch upstream --tags
git log HEAD..upstream/develop --oneline

# Apply/re-apply patches
cd ~/prog/minsky-dev/modding/tools
./apply-patches.sh

# Push changes
git add .
git commit -m "description"
git push origin <branch-name>

# Create new version branch
git checkout tags/v3.X.Y -b minsky-3.X.Y-modded
```

### Directory Structure

```
~/prog/minsky-dev/
├── minsky/              # Forked & patched Minsky (this doc)
│   ├── .git/           # Git repo tracking your fork
│   └── gui-js/         # Angular/Electron frontend
├── modding/            # Modding framework & tools
│   ├── tools/          # Patch scripts
│   └── docs/           # Documentation (including this file)
└── mods/               # Your mod collection
```

---

## Best Practices

1. **Always work from tagged releases** for stability
2. **Keep one branch per upstream version** for clarity
3. **Document patch changes** in commit messages
4. **Test thoroughly** after applying/updating patches
5. **Commit patched state** to your fork for backup
6. **Keep clean branches** (`main`/`develop`) tracking upstream
7. **Use descriptive branch names** (`minsky-3.22.0-modded`)

---

## Related Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) - How the modding system works
- [COMMIT_GUIDE.md](./COMMIT_GUIDE.md) - What to commit where
- [BUILD_SETUP.md](./BUILD_SETUP.md) - Building Minsky from source
- [../CLAUDE.md](../CLAUDE.md) - Development workflow and conventions

---

## Support

- **Minsky Upstream:** https://github.com/highperformancecoder/minsky
- **Modding Framework:** https://github.com/Qubeo/minsky-modding
- **Your Mods:** https://github.com/Qubeo/minsky-mods
- **Your Fork:** https://github.com/Qubeo/minsky

For issues with:
- Modding patches → Open issue in `minsky-modding` repo
- Upstream Minsky → Open issue in upstream repo (after testing on clean version)
- Your mods → Open issue in `minsky-mods` repo
