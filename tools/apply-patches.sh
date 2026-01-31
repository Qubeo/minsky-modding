#!/bin/bash
# Apply modding system patches to a fresh Minsky installation
# Usage: ./apply-patches.sh [path/to/minsky]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODDING_ROOT="$(dirname "$SCRIPT_DIR")"
MINSKY_DIR="${1:-../minsky}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}Minsky Modding System - Patch Applicator${NC}"
echo ""

# Validate Minsky directory
if [ ! -d "$MINSKY_DIR/gui-js" ]; then
    echo -e "${RED}Error: Minsky not found at $MINSKY_DIR${NC}"
    echo "Usage: $0 [path/to/minsky]"
    echo "Example: $0 ../minsky"
    exit 1
fi

MINSKY_DIR="$(cd "$MINSKY_DIR" && pwd)"
echo "Target: $MINSKY_DIR"
echo ""

# Check if patches directory exists
if [ ! -d "$MODDING_ROOT/patches" ]; then
    echo -e "${YELLOW}Warning: No patches/ directory found${NC}"
    echo "This might be the first time setting up. Will only copy overlay files."
    SKIP_PATCHES=true
fi

# Apply patches
if [ "$SKIP_PATCHES" != "true" ]; then
    echo "Applying patches..."
    patch_count=0

    for patch in "$MODDING_ROOT/patches"/*.patch; do
        if [ -f "$patch" ]; then
            patch_name=$(basename "$patch")
            echo -e "  ${GREEN}→${NC} Applying $patch_name..."

            if patch -d "$MINSKY_DIR" -p1 --forward --dry-run < "$patch" > /dev/null 2>&1; then
                patch -d "$MINSKY_DIR" -p1 < "$patch"
                ((patch_count++))
            else
                echo -e "    ${YELLOW}⚠${NC} Patch already applied or conflicts detected"
            fi
        fi
    done

    echo -e "${GREEN}✓${NC} Applied $patch_count patches"
    echo ""
fi

# Copy overlay files
if [ -d "$MODDING_ROOT/overlay" ]; then
    echo "Copying overlay files..."

    # Copy ModRegistry and related files
    if [ -d "$MODDING_ROOT/overlay/gui-js" ]; then
        cp -r "$MODDING_ROOT/overlay/gui-js"/* "$MINSKY_DIR/gui-js/"
        echo -e "${GREEN}✓${NC} Copied overlay files"
    fi
    echo ""
fi

# Update .gitignore
echo "Updating .gitignore..."
if ! grep -q "# Modding system" "$MINSKY_DIR/.gitignore" 2>/dev/null; then
    cat >> "$MINSKY_DIR/.gitignore" << 'EOF'

# Modding system
gui-js/libs/mods/
gui-js/libs/shared/src/lib/modding/*.generated.ts
*.modding-backup
EOF
    echo -e "${GREEN}✓${NC} Updated .gitignore"
else
    echo -e "  ${YELLOW}⚠${NC} .gitignore already contains modding entries"
fi
echo ""

# Success message
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Modding system patches applied!${NC}"
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo ""
echo "Next steps:"
echo "  1. cd $MINSKY_DIR/gui-js"
echo "  2. bun install"
echo "  3. Install mods:"
echo "     node $SCRIPT_DIR/install-mod.js /path/to/mod"
echo "  4. bun start"
echo ""
