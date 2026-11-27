#!/usr/bin/env bash
# Refresh the graphify knowledge graphs (code: no LLM, ~15 s; vault: headings + [[links]]). Run at the start of every task.
set -e
cd "$(dirname "$0")/.." && graphify update . --no-cluster >/dev/null 2>&1 && graphify cluster-only . --no-label --no-viz >/dev/null 2>&1
cd ../vault && graphify update . >/dev/null 2>&1
echo "graphs refreshed: engine $(python3 -c "import json;g=json.load(open('/home/user/karakter/shorts-engine/graphify-out/graph.json'));print(len(g['nodes']))") nodes · vault $(python3 -c "import json;g=json.load(open('/home/user/karakter/vault/graphify-out/graph.json'));print(len(g['nodes']))") nodes"
