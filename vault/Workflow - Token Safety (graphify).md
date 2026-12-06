---
tags: [workflow, rules, tokens]
updated: 2026-11-27
---
# Workflow: token safety with graphify + this vault (user rule, every prompt)
- **Tool:** graphify (pip `graphifyy` 0.9.121, CLI `graphify`). Engine graph: `shorts-engine/graphify-out/graph.json` (5,108 nodes, 15k links, 136 communities, built from the code with no LLM). Vault graph: `vault/graphify-out/graph.json` (headings + [[links]]).
- **Every prompt:** 1) `shorts-engine/scripts/graph_refresh.sh` → 2) answer with `graphify query/explain/path/section` (≈ 600-1,500 tokens) instead of reading whole files (scenes files are 750-1,170 lines) → 3) read only the line ranges the graph points to → 4) update this vault at the end → 5) refresh the graphs.
- **Quality stays maximal:** the quality-v2 bar and QA checklists in [[Lessons Learned & Mistakes]] and the BRIEFs do not change; graphify only cuts the reading cost.
Back to [[00 HOME - Channel HQ]]
