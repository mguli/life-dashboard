#!/bin/zsh

PROJECT_DIR="${0:A:h}"
NODE_BIN="/Users/manasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin"

cd "$PROJECT_DIR" || exit 1
PATH="$NODE_BIN:$PROJECT_DIR/node_modules/.bin:$PATH" \
WATCHPACK_POLLING=true \
./node_modules/.bin/next dev -p 3000
