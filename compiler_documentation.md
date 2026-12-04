# ArchiteX — ArchQL Compiler Documentation

> **Complete architectural and implementation guide to the ArchQL (Architecture Query Language) compiler pipeline in ArchiteX.**

---

## 1. Executive Summary & Purpose

ArchiteX validates software architecture diagrams in real time as users draw nodes and connections on a visual canvas. Instead of hardcoding graph validation rules in TypeScript or using rigid JSON schema checkers, ArchiteX implements a custom **Domain-Specific Language (DSL)** called **ArchQL** (Architecture Query Language, v3.2).

The **ArchQL Compiler** is responsible for reading human-readable `.arch` rule definitions, tokenizing and parsing them into a strongly-typed Abstract Syntax Tree (AST), checking them for semantic correctness, and supplying executable rule objects to the query evaluation engine.

```
┌─────────────────┐       ┌───────────┐       ┌────────────┐       ┌────────────────────┐       ┌─────────────────┐
│  .arch Rule     │ ----> │   Lexer   │ ----> │   Parser   │ ----> │ Semantic Analyser  │ ----> │ ArchQL Engine   │
│  Source Files   │       │ (Tokens)  │       │   (AST)    │       │ (Symbol & Scoping) │       │ (Matcher & Eval)│
└─────────────────┘       └───────────┘       └────────────┘       └────────────────────┘       └─────────────────┘
```

---

## 2. ArchQL Language Anatomy

Every `.arch` rule file contains one or more declarative rules. Each rule follows a strict clause ordering defined by the EBNF grammar:

```archql
RULE "Single Server Behind Load Balancer"
SEVERITY ERROR

MATCH (lb:LoadBalancer) -> (srv:Server)

WHERE COUNT(srv) BY lb < 2

YIELD "Load balancer has fewer than 2 servers — single point of failure" WITH lb, srv
```

### Mandatory Clause Structure

| Clause | Status | Purpose | Example |
| :--- | :--- | :--- | :--- |
| `RULE "<name>"` | **Mandatory** | Unique human-readable name of the rule | `RULE "Public Database Exposed"` |
| `SEVERITY <level>` | **Mandatory** | Diagnostic severity: `ERROR`, `WARNING`, `INFO`, `HINT` | `SEVERITY ERROR` |
| `MATCH <pattern>` | **Mandatory** | Graph pattern to match against the architecture canvas | `MATCH (c:Client) -> (db:Database)` |
| `OPTIONAL <pattern>` | *Optional* | Additional pattern that may or may not exist (left-outer join) | `OPTIONAL (srv) -> (cache:Cache)` |
| `SIMULATE <k=v, ...>` | *Optional* | Declares overridable numeric/boolean thresholds | `SIMULATE maxCPU = 85` |
| `WHERE <expr>` | *Optional* | Boolean condition filtering matched subgraphs | `WHERE srv.cpu > maxCPU` |
| `YIELD "<msg>" [WITH vars]` | **Mandatory** | Violation message template and blamed node/edge aliases | `YIELD "Direct DB access" WITH c, db` |

---

## 3. End-to-End Compiler Pipeline

The compiler lives in [`ArchiteX-Backend/src/compiler/`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler) and consists of 5 modular components:

```mermaid
flowchart TD
    subgraph Input
        F[".arch rule files on disk"]
    end

    subgraph "Phase 1: Lexical Analysis"
        RL["RuleLoader.load()"] --> LX["Lexer (lexer.ts)"]
        LX -->|Token stream + Lexer Diagnostics| TK["Token[]"]
    end

    subgraph "Phase 2: Syntactic Analysis"
        TK --> PR["Parser (Parser.ts)"]
        PR -->|Recursive Descent Parsing| AST["RuleNode[] (AST)"]
        PR -->|Panic recovery on errors| PD["ParseDiagnostic[]"]
    end

    subgraph "Phase 3: Semantic Analysis"
        AST --> SA["SemanticAnalyser (SemanticAnalyser.ts)"]
        SA -->|Cross-rule duplicate check & symbol validation| VR["validRules: RuleNode[]"]
        SA -->|S001 - S008 violations| SD["SemanticDiagnostic[]"]
    end

    subgraph "Phase 4: Runtime Engine Integration"
        VR --> AE["ArchQLEngine (ArchQLEngine.ts)"]
        AE --> MT["Matcher (Graph Subgraph Isomorphism)"]
        AE --> EV["Evaluator (WHERE, Predicates, Simulations)"]
    end

    F --> RL
```

---

## 4. Compiler Stages In Detail

### Stage 1: Lexer ([`src/compiler/lexer/`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/lexer))

The lexer converts raw UTF-8 string input into a linear sequence of typed tokens with exact source coordinate tracking (`line`, `column`).

* **Token Types ([`token.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/lexer/token.ts))**:
  * **Keywords**: `RULE`, `SEVERITY`, `MATCH`, `OPTIONAL`, `SIMULATE`, `WHERE`, `YIELD`, `WITH`, `ONCE`, `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `DEGREE`, `EXISTS`, `BY`, `AND`, `OR`, `NOT`, `IN`, `CONTAINS`.
  * **Symbols & Operators**: `(`, `)`, `{`, `}`, `[`, `]`, `:`, `,`, `.`, `*`, `..`, `=`, `!=`, `<`, `>`, `<=`, `>=`, `->`, `--`.
  * **Literals & Identifiers**: `STRING` (with escape sequences), `NUMBER` (floats and ints), `BOOLEAN` (`true`/`false`), `IDENTIFIER`.
* **State Machine ([`lexer.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/lexer/lexer.ts))**:
  * Discards line comments starting with `//` or `#`.
  * Preserves line numbers across newline characters `\n`.
  * Non-crashing error emission: emits `UNEXPECTED_CHARACTER`, `UNTERMINATED_STRING`, etc. into a diagnostics list without throwing exceptions.

---

### Stage 2: Recursive Descent Parser ([`src/compiler/parser/`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/parser))

The parser implements a deterministic, recursive descent algorithm adhering to the EBNF grammar defined in §18 of the ArchQL specification.

* **Top-down Parsing Structure**:
  * `parse()` iterates until `EOF`, initiating `parseRule()` on encountering `TokenType.RULE`.
  * `parseRule()` enforces strict clause sequence:
    1. `parseRuleHeader()`: extracts rule name string literal.
    2. `parseSeverity()`: parses `ERROR`, `WARNING`, `INFO`, `HINT`.
    3. `parseMatchClause()`: parses pattern path.
    4. `parseOptionalClauses()`: zero or more optional patterns.
    5. `parseSimulateClause()`: optional variable default assignments.
    6. `parseWhereClause()`: optional boolean expression.
    7. `parseYieldClause()`: mandatory yield message and blamed variables.
* **Pattern Parser**:
  * Node patterns: `(alias:Type {prop: value})`
  * Edge patterns: `-[alias:Type*min..max]->`, directed `->`, undirected `--`.
* **Expression Parser (Precedence Climbing)**:
  * Expressions handle operator precedence: `OR` < `AND` < `NOT` < Comparisons (`=`, `!=`, `<`, `>`, `<=`, `>=`, `IN`, `CONTAINS`) < Primary Expressions (literals, property access, aggregates like `COUNT(srv) BY lb`).
* **Error Recovery (`synchronise`)**:
  * If a syntax error occurs within a rule, the parser logs a `ParseDiagnostic` (`P001` - `P010`) and calls `synchronise()`, discarding tokens until the next `RULE` keyword.
  * This allows the parser to identify syntax issues across all rules in a file rather than aborting at the first mistake.

---

### Stage 3: Abstract Syntax Tree (AST) ([`src/compiler/ast/RuleAST.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/ast/RuleAST.ts))

The AST structures are immutable TypeScript interfaces representing the compiled rules:

```typescript
export interface RuleNode {
  readonly kind: "Rule";
  readonly name: string;
  readonly severity: SeverityLevel;
  readonly matchClause: PatternNode;
  readonly optionalClauses: ReadonlyArray<PatternNode>;
  readonly simulateBindings: ReadonlyArray<SimulateBinding>;
  readonly whereClause: BooleanExpr | null;
  readonly yieldClause: YieldNode;
  readonly sourceFile: string;
  readonly line: number;
  readonly column: number;
}
```

Key node interfaces include:
* `NodePatternNode`: Represents `(alias:Type {props})`.
* `EdgePatternNode`: Encapsulates connection direction, type filters, and optional path depth `{min, max}` for multi-hop graph reachability.
* `FunctionCallNode`: Represents graph aggregations (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `DEGREE`) with grouping anchors (`BY`).
* `ExistsExprNode`: Handles subquery graph checks: `EXISTS(variable)`, `EXISTS(srv.prop)`, or path expressions `EXISTS((a) -> (:Cache))`.

---

### Stage 4: Semantic Analyser ([`src/compiler/semantic/`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/semantic))

Syntax validation alone is not enough; a rule could refer to variables that were never bound in the graph pattern. The `SemanticAnalyser` executes validation checks defined in §20 of the specification:

| Code | Name | Description |
| :--- | :--- | :--- |
| **S001** | `UNBOUND_VARIABLE_WHERE` | All identifiers referenced in `WHERE` must be declared in `MATCH`, `OPTIONAL`, or `SIMULATE`. |
| **S002** | `UNBOUND_VARIABLE_YIELD` | All variables passed to `YIELD ... WITH v1, v2` must be declared in `MATCH` or `OPTIONAL`. |
| **S003** | `BY_ANCHOR_NOT_IN_MATCH` | The group anchor in `COUNT(x) BY anchor` must be bound in the `MATCH` clause (cannot be in `OPTIONAL` as it could be null). |
| **S004** | `DEGREE_UNBOUND_ARGUMENT` | The argument to `DEGREE(alias)` must be a bound node alias. |
| **S005** | `EXISTS_ENDPOINT_UNBOUND` | When an `EXISTS` pattern references aliases, they must be previously bound in the outer query. |
| **S006** | `SIMULATE_SHADOWS_ALIAS` | A variable name defined in `SIMULATE` cannot reuse a node/edge alias from `MATCH` or `OPTIONAL`. |
| **S007** | `DUPLICATE_RULE_NAME` | Rule names must be globally unique across all loaded `.arch` files. |
| **S008** | `AGGREGATE_MISSING_PROPERTY` | Numeric aggregates (`SUM`, `AVG`, `MIN`, `MAX`) require property accessors (e.g. `SUM(srv.cpu)` not `SUM(srv)`). |

Rules with semantic diagnostics are rejected from the valid output set, ensuring the runtime engine only evaluates structurally and logically sound rules.

---

### Stage 5: Rule Loader ([`src/compiler/loader/RuleLoader.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/loader/RuleLoader.ts))

The `RuleLoader` is the public orchestrator for the compilation pipeline:
1. Asynchronously reads `.arch` files from disk.
2. Runs the `Lexer` and `Parser` per file.
3. Attaches the file origin (`sourceFile`) to every parsed `RuleNode`.
4. Passes all parsed rules across all files simultaneously through `SemanticAnalyser` (verifying multi-file global uniqueness like `S007`).
5. Returns a unified `LoadResult`:
   ```typescript
   export interface LoadResult {
     readonly rules: RuleNode[];
     readonly diagnostics: LoadFileDiagnostic[];
     readonly summary: {
       readonly filesLoaded: number;
       readonly rulesLoaded: number;
       readonly errorCount: number;
       readonly warnCount: number;
     };
   }
   ```

---

## 5. Diagnostics Reference

The compiler utilizes a clean diagnostic taxonomy:

### Lexer Diagnostics (`src/compiler/lexer/diagnostics.ts`)
* `UNEXPECTED_CHARACTER`: Unrecognized character encountered in source.
* `UNTERMINATED_STRING`: String literal missing closing quote `"`.
* `INVALID_NUMBER`: Malformed integer or float representation.
* `INVALID_ESCAPE_SEQUENCE`: Unknown escape character within string literal.

### Parser Diagnostics (`src/compiler/diagnostics/parseDiagnostics.ts`)
* `P001` (`EXPECTED_TOKEN`): Expected a specific token type (e.g. colon, closing parenthesis).
* `P002` (`UNEXPECTED_TOKEN`): Token not permitted in current grammar production.
* `P003` (`MISSING_CLAUSE`): Missing mandatory clause (`RULE`, `SEVERITY`, `MATCH`, or `YIELD`).
* `P004` (`WRONG_CLAUSE_ORDER`): Clauses presented out of order (e.g. `WHERE` before `MATCH`).
* `P005` (`INVALID_SEVERITY`): Severity token is not one of `ERROR`, `WARNING`, `INFO`, `HINT`.
* `P006` (`INVALID_SIMULATE_VALUE`): Non-literal default assignment in `SIMULATE`.
* `P007` (`INVALID_NODE_PATTERN`): Malformed `(alias:Type)` syntax.
* `P008` (`INVALID_EDGE_PATTERN`): Malformed connection syntax.
* `P009` (`INVALID_PATH_DEPTH`): Malformed variable-length depth range (e.g. `*5..2`).
* `P010` (`INVALID_EXPRESSION`): Malformed boolean or arithmetic expression.

### Semantic Diagnostics (`src/compiler/diagnostics/semanticDiagnostics.ts`)
* `S001` - `S008`: Scope and symbol validation (see Section 4, Stage 4).

---

## 6. Execution at Runtime (`src/engine/`)

Once the compiler emits `RuleNode[]`, the runtime engine executes the rules against user graphs:

1. **`ArchQLEngine`** initializes during backend startup (`src/index.ts`), invoking `RuleLoader.load()` across rule files (`availability_rules.arch`, `performance_rules.arch`, `security_rules.arch`, `scalability_rules.arch`).
2. When the user modifies their architecture in the UI, `POST /api/v1/validate` is triggered.
3. **`Matcher`** (`src/engine/Matcher.ts`):
   * Inspects `matchClause` and `optionalClauses` of each rule.
   * Traverses nodes and edges in the graph, resolving matching subgraphs into variable binding environments (`BindingEnv[]`).
4. **`Evaluator`** (`src/engine/Evaluator.ts`):
   * Overrides `SIMULATE` bindings with parameters supplied by the frontend simulation sliders.
   * Evaluates the `whereClause` against each binding environment.
   * If the condition is met, creates a `Violation` containing the severity, rendered message, and specific node/edge IDs to highlight in red/amber on the canvas.

---

## 7. File Map & Code References

| Component | Path | Responsibility |
| :--- | :--- | :--- |
| **AST Definitions** | [`src/compiler/ast/RuleAST.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/ast/RuleAST.ts) | TypeScript interfaces for all AST nodes |
| **Lexer** | [`src/compiler/lexer/lexer.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/lexer/lexer.ts) | Tokenizer state machine |
| **Tokens & Types** | [`src/compiler/lexer/token.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/lexer/token.ts) | Token classes and enum types |
| **Keywords** | [`src/compiler/lexer/keywords.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/lexer/keywords.ts) | Keyword mapping dictionary |
| **Parser** | [`src/compiler/parser/Parser.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/parser/Parser.ts) | Recursive descent parser with error recovery |
| **Parse Diagnostics** | [`src/compiler/diagnostics/parseDiagnostics.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/diagnostics/parseDiagnostics.ts) | Error codes `P001` - `P010` |
| **Semantic Analyser** | [`src/compiler/semantic/SemanticAnalyser.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/semantic/SemanticAnalyser.ts) | Scoping, symbol bindings, and cross-rule checks |
| **Semantic Diagnostics**| [`src/compiler/diagnostics/semanticDiagnostics.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/diagnostics/semanticDiagnostics.ts)| Error codes `S001` - `S008` |
| **Rule Loader** | [`src/compiler/loader/RuleLoader.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/compiler/loader/RuleLoader.ts) | File reader & multi-file compilation orchestrator |
| **Engine Host** | [`src/engine/ArchQLEngine.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/engine/ArchQLEngine.ts) | Loads rules into matcher & evaluator |
| **Matcher** | [`src/engine/Matcher.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/engine/Matcher.ts) | Subgraph isomorphism pattern matcher |
| **Evaluator** | [`src/engine/Evaluator.ts`](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/ArchiteX-Backend/src/engine/Evaluator.ts) | Predicate evaluation and violation reporting |
