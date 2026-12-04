# ArchiteX Backend — Completion Plan

## Actual State of the Backend (Corrected)

> [!IMPORTANT]
> The backend is **significantly more complete than it appears at first glance.** There are TWO separate route layers — one old, one new. The real, engine-connected layer lives in `src/api/` and is what `server.ts` actually uses.

### The Two Layers Problem

| Directory | Wired to server? | Has engine? | Status |
|-----------|-----------------|-------------|--------|
| `src/api/` | ✅ YES — via `server.ts` L4, L21 | ✅ YES — full pipeline | **The real layer** |
| `src/interfaces/http/` | ❌ NO — orphaned | ❌ NO — stub only | **Dead code / misleads** |

`server.ts` imports from `./api/routes/api.routes` — the `src/interfaces/http/` directory is unused dead code.

---

## What's Fully Built ✅

| Component | Location | Notes |
|-----------|----------|-------|
| **Lexer** | `src/compiler/lexer/` | Complete |
| **Parser** | `src/compiler/parser/Parser.ts` | Complete |
| **Semantic Analyser** | `src/compiler/semantic/SemanticAnalyser.ts` | Complete |
| **AST** | `src/compiler/ast/` | Complete |
| **Rule Loader** | `src/compiler/loader/RuleLoader.ts` | Lexer→Parser→Semantic pipeline, file reading |
| **Engine** | `src/engine/ArchQLEngine.ts` | `loadRules()`, `evaluate()`, `getLoadedRules()`, `isReady()` |
| **Matcher** | `src/engine/Matcher.ts` | Pattern matching |
| **Evaluator** | `src/engine/Evaluator.ts` | WHERE, aggregates, DEGREE, EXISTS |
| **Graph Models** | `src/graph/models/` | `ArchitectureGraph`, `GraphNode`, `GraphEdge` |
| **Graph Validator** | `src/graph/validation/graphValidator.ts` | Full 422 validation per API contract §4 |
| **ValidateController** | `src/api/controllers/ValidateController.ts` | Full pipeline: validate → build graph → engine.evaluate() → response |
| **NodeTypesController** | `src/api/controllers/NodeTypesController.ts` | Complete |
| **EdgeTypesController** | `src/api/controllers/EdgeTypesController.ts` | Complete |
| **RulesController** | `src/api/controllers/RulesController.ts` | GET /rules with category & severity filters |
| **HealthController** | `src/api/controllers/HealthController.ts` | 200/503 based on engine readiness |
| **Error Handler** | `src/api/middleware/errorHandler.ts` | JSON parse error (400) + global 500 handler |
| **API Router** | `src/api/routes/api.routes.ts` | All 5 endpoints wired |
| **Server** | `src/server.ts` | Express + CORS, uses real api router |
| **Entry Point** | `src/index.ts` | Bootstraps engine, loads 3 rule files |
| **Shared Types** | `src/shared/` | `nodeTypes`, `edgeTypes`, `ruleCategories`, `severity`, `errorCodes` |
| **Rule Files** | `rules/` | `availability_rules.arch`, `security_rules.arch`, `performance_rules.arch` |

---

## Remaining Gaps ❌ (Only 3)

---

### Gap 1 — `scalability_rules.arch` Not Loaded

**File:** [`src/index.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/index.ts)

**Problem:** Only 3 of the 4 rule files referenced in the backend README are loaded. `scalability_rules.arch` is mentioned in `README.md` line 113 but missing from `RULE_FILES` in `index.ts`.

```diff
// src/index.ts  L9-13
 const RULE_FILES = [
   path.join(RULES_DIR, "availability_rules.arch"),
   path.join(RULES_DIR, "performance_rules.arch"),
   path.join(RULES_DIR, "security_rules.arch"),
+  path.join(RULES_DIR, "scalability_rules.arch"),
 ];
```

**But first:** The `scalability_rules.arch` file itself must be **created**. Currently the `rules/` directory only has `availability_rules.arch`, `performance_rules.arch`, and `security_rules.arch`.

**Action required:**
1. Create `rules/scalability_rules.arch` with scalability ArchQL rules
2. Add it to the `RULE_FILES` array in `index.ts`

> [!NOTE]
> The `RuleLoader` handles missing files gracefully (logs a warning, doesn't crash), so adding the path before creating the file won't break startup — but you won't get scalability rules until the `.arch` file exists.

---

### Gap 2 — `interfaces/http/constants/ruleCategories.ts` Is Empty

**File:** [`src/interfaces/http/constants/ruleCategories.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/interfaces/http/constants/ruleCategories.ts)

**Problem:** This file is 0 bytes (empty). 

**However:** The real, production version of this data already lives in [`src/shared/ruleCategories.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/shared/ruleCategories.ts) and is already imported by `ValidateController.ts` — so this empty file has **no runtime impact**.

**Options:**
- **(A — Recommended)** Delete the empty `src/interfaces/http/constants/` directory entirely — it's dead code
- **(B)** Fill it with a re-export pointing to the real shared module:

```typescript
// src/interfaces/http/constants/ruleCategories.ts
export { RULE_CATEGORIES, RuleCategory, isValidRuleCategory } from '../../../shared/ruleCategories';
```

---

### Gap 3 — Dead `src/interfaces/http/` Layer (Orphaned Code)

**Directory:** `src/interfaces/http/`

**Problem:** This entire directory is dead code. It contains:
- `routes/api.routes.ts` — a stub `/validate` that returns `{ violations: [] }` hardcoded (never calls the engine)
- `constants/nodeTypes.ts` — a duplicate of the real node types
- `constants/edgeTypes.ts` — a duplicate of the real edge types
- `constants/ruleCategories.ts` — empty

None of this is imported by `server.ts`. `server.ts` correctly imports from `src/api/` instead.

**Risk:** This creates **massive confusion** — it's the first thing you see when browsing the `src/` directory, and it looks like the "real" routing layer when it isn't.

**Action:**
- Clean up / remove `src/interfaces/http/` entirely OR clearly mark it as deprecated/legacy

---

## Execution Plan — Step by Step

### Step 1: Create `scalability_rules.arch`

Create the file `rules/scalability_rules.arch`:

```arch
# ArchiteX Scalability Rules
# Detects scalability anti-patterns in system architecture diagrams.

# -------------------------------------------------------------------
# Rule: No Cache Before Database
# A heavily-read database with no cache is a scalability bottleneck.
# -------------------------------------------------------------------
RULE "No Cache Before Database"
SEVERITY WARNING

MATCH (db:Database)

OPTIONAL (cache:Cache) -> (db)

WHERE NOT EXISTS(cache)

YIELD "Database has no cache layer — high read load may overwhelm the database" WITH db

# -------------------------------------------------------------------
# Rule: Single Worker for Queue
# A single worker consuming from a queue cannot scale.
# -------------------------------------------------------------------
RULE "Single Worker Consuming Queue"
SEVERITY WARNING

MATCH (q:Queue) -> (w:Worker)

WHERE COUNT(w) BY q < 2

YIELD "Queue has fewer than 2 consumers — cannot scale horizontally" WITH q, w

# -------------------------------------------------------------------
# Rule: No Load Balancer Before Servers
# Servers exposed directly without a load balancer cannot scale.
# -------------------------------------------------------------------
RULE "No Load Balancer Before Server"
SEVERITY WARNING

MATCH (srv:Server)

OPTIONAL (lb:LoadBalancer) -> (srv)

WHERE NOT EXISTS(lb)

YIELD "Server has no load balancer — cannot distribute traffic for scaling" WITH srv
```

---

### Step 2: Add `scalability_rules.arch` to `index.ts`

**File:** [`src/index.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/index.ts)

```diff
 const RULE_FILES = [
   path.join(RULES_DIR, "availability_rules.arch"),
   path.join(RULES_DIR, "performance_rules.arch"),
   path.join(RULES_DIR, "security_rules.arch"),
+  path.join(RULES_DIR, "scalability_rules.arch"),
 ];
```

Also add `"scalability_rules.arch"` to the `FILE_CATEGORY_MAP` in `ArchQLEngine.ts`:

**File:** [`src/engine/ArchQLEngine.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/engine/ArchQLEngine.ts)

```diff
 const FILE_CATEGORY_MAP: Record<string, string> = {
   "availability_rules.arch": "availability",
   "performance_rules.arch":  "performance",
   "security_rules.arch":     "security",
+  "scalability_rules.arch":  "scalability",
 };
```

---

### Step 3: Clean Up the Dead `interfaces/http/` Directory

**Option A (Recommended):** Delete the entire directory since it's unused:
```
DELETE: src/interfaces/http/
```

**Option B:** Keep but clearly mark as archived. Add a comment to `src/interfaces/http/routes/api.routes.ts`:
```typescript
// ⚠️ ARCHIVED — This file is NOT used by the server.
// The real API routing is in src/api/routes/api.routes.ts
// server.ts imports from src/api/, not from here.
```

---

### Step 4: Verify the Backend Starts and All Routes Work

Run the backend and test all 5 endpoints:

```powershell
cd .\ArchiteX-Backend
npm run dev   # or: npx ts-node src/index.ts
```

Test endpoints:

```bash
# Health check
curl http://localhost:4000/api/v1/health

# Node types palette
curl http://localhost:4000/api/v1/node-types

# Edge types
curl http://localhost:4000/api/v1/edge-types

# Rules list
curl http://localhost:4000/api/v1/rules

# Validate (empty graph — should return 200 with empty violations)
curl -X POST http://localhost:4000/api/v1/validate \
  -H "Content-Type: application/json" \
  -d '{"graph": {"nodes": [], "edges": []}}'

# Validate (real graph — should trigger SPOF rule)
curl -X POST http://localhost:4000/api/v1/validate \
  -H "Content-Type: application/json" \
  -d '{
    "graph": {
      "nodes": [
        {"id": "lb1", "type": "LoadBalancer"},
        {"id": "srv1", "type": "Server"}
      ],
      "edges": [
        {"id": "e1", "type": "Traffic", "sourceId": "lb1", "targetId": "srv1"}
      ]
    }
  }'
```

Expected for the last call: `violations` array with "Single Server Behind Load Balancer" rule triggered.

---

## Summary

| Gap | Effort | Impact |
|-----|--------|--------|
| Create `scalability_rules.arch` | ~30 min | Enables 4th rule category |
| Add file to `index.ts` + `FILE_CATEGORY_MAP` | 2 min | Loads scalability rules at startup |
| Clean up `src/interfaces/http/` | 5 min | Removes confusion, reduces dead code |

> [!TIP]
> The backend is essentially **production-ready** after these 3 fixes. The entire validate pipeline — graph validation → ArchitectureGraph construction → ArchQLEngine evaluation → violation response — is already fully wired and correct.
