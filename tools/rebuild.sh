#!/usr/bin/env bash
# Ricostruisce il VSIX dai sorgenti (richiede Node.js e connessione per npm ci).
set -euo pipefail
cd "$(dirname "$0")/../source"
npm ci
npm run typecheck
npm run package
