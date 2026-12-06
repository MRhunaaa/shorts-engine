#!/usr/bin/env bash
# Refresh the graphify knowledge graphs (code: no LLM, ~15 s; vault: headings + [[links]]).
# Run at the start of every task. Optional: needs `graphify` on PATH; skips quietly if missing.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if ! command -v graphify >/dev/null 2>&1; then echo "graphify not installed: skipping (optional)"; exit 0; fi
cd "$ROOT" && graphify update . --no-cluster >/dev/null 2>&1 && graphify cluster-only . --no-label --no-viz >/dev/null 2>&1
cd "$ROOT/vault" && graphify update . >/dev/null 2>&1
n() { python3 -c "import json,sys;print(len(json.load(open(sys.argv[1]))['nodes']))" "$1" 2>/dev/null || echo "?"; }
echo "graphs refreshed: engine $(n "$ROOT/graphify-out/graph.json") nodes · vault $(n "$ROOT/vault/graphify-out/graph.json") nodes"
