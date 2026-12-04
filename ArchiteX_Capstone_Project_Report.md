# A Capstone Project Report
## On
# ArchiteX — A Real-Time Visual Architecture Design and Validation System

**Submitted in partial fulfilment of the requirements for the award of degree of**  
**Bachelor of Technology in Computer Engineering**

---

### TABLE OF CONTENTS

- Candidate’s Declaration
- Certificate
- Acknowledgement
- List of Figures
- List of Tables
- **Chapter 1: Introduction**
  - 1.1 Introduction of the Project
  - 1.2 Problem Statement
  - 1.3 Objectives of the Project
  - 1.4 Learning from the Project
- **Chapter 2: Literature Review / Related Work**
  - 2.1 Existing Systems / Related Studies
- **Chapter 3: Methodology**
  - 3.1 System / Model Architecture
  - 3.2 Dataset / Data Representation
  - 3.3 Tools and Technologies Used
  - 3.4 Algorithms / Techniques Implemented
- **Chapter 4: Implementation**
  - 4.1 System Design
  - 4.2 Module Description
  - 4.3 Flowcharts / Diagrams
  - 4.4 Development Process (Frontend and Backend)
- **Chapter 5: Results and Discussion**
  - 5.1 Experimental Setup
  - 5.2 Evaluation Metrics
  - 5.3 Results Analysis
  - 5.4 Sample Output Screens
- **Chapter 6: Conclusion and Future Work**
  - 6.1 Conclusion
  - 6.2 Limitations
  - 6.3 Future Scope
- **References**

---

### CANDIDATE’S DECLARATION

I hereby certify that the work which is being presented in this Project titled **“ArchiteX — A Real-Time Visual Architecture Design and Validation System”** in partial fulfilment of the requirements for the degree of Bachelor of Technology in Computer Engineering is an authentic record of my own work carried out under supervision.

The work contained in this project has not been submitted to any other University or Institute for the award of any degree or diploma by me.

\
*(Signature of Student)*  
**Candidate Name**

---

### CERTIFICATE

It is hereby certified that the project titled **“ArchiteX — A Real-Time Visual Architecture Design and Validation System”** submitted by the candidate for the award of the degree of Bachelor of Technology in Computer Engineering is a record of bonafide work carried out in the Project Laboratory under my supervision. 

In my opinion, the project has reached the standards of fulfilling the requirements and regulations for the degree.

\
*(Signature of Mentor)*  
**Department of Computer Engineering**

---

### ACKNOWLEDGEMENT

I have put forth dedicated effort into this project. However, it would not have been possible without the kind support, guidance, and encouragement of many individuals.

I express my sincere thanks to my project mentor for valuable insights, continuous supervision, and technical feedback throughout the development of the ArchQL grammar, compiler pipeline, and full-stack integration.

I also extend my gratitude to the faculty members of the Department of Computer Engineering for their support and resources, and to my peers for their testing, constructive discussions, and collaboration.

\
*(Signature of Student)*  
**Candidate Name**

---

### LIST OF FIGURES

1. **Figure 3.1**: End-to-End System Architecture of ArchiteX
2. **Figure 4.1**: ArchQL Compiler Pipeline (Source to Evaluated Violations)
3. **Figure 4.2**: Client-Side Data & Action Flow Diagram
4. **Figure 5.1**: Main Canvas with Dynamic Component Palette & Controls
5. **Figure 5.2**: Real-Time Architecture Validation Overlay with Highlighted Violations

---

### LIST OF TABLES

1. **Table 3.1**: Supported ArchiteX Infrastructure Node Categories & Types
2. **Table 3.2**: Core Technological Stack of ArchiteX
3. **Table 4.1**: Standard REST Endpoints (`/api/v1`)
4. **Table 4.2**: ArchQL Semantic Analysis Diagnostic Codes (`S001`–`S008`)
5. **Table 5.1**: Verification Matrix of Evaluated ArchQL Rules

---

## CHAPTER 1: INTRODUCTION

### 1.1 Introduction of the Project
**ArchiteX** is an intelligent, visual distributed system design and architecture validation tool. Much like static code linters (such as ESLint) inspect source code for bugs and bad practices, ArchiteX inspects **cloud and system architecture diagrams** in real time as engineers draw them.

The system combines an interactive browser-based diagramming canvas with a custom-engineered compiler and query engine powering a domain-specific language called **ArchQL** (Architecture Query Language, v3.2). System designers drag-and-drop cloud primitives (Load Balancers, Microservices, Databases, Caches, Message Brokers, Gateways), draw data flows, and adjust system attributes (e.g., CPU load, replication counts, public internet exposure). ArchiteX continuously compiles declarative rule files and validates the architecture against fundamental principles of security, reliability, availability, and scalability.

### 1.2 Problem Statement
Modern distributed systems are complex and susceptible to common architectural anti-patterns, including:
- Single points of failure (e.g., placing only one server behind a load balancer).
- Direct client-to-database connections that bypass authentication and reverse proxies.
- Lack of caching layers before high-throughput databases.
- Single-region deployments lacking fault tolerance.
- Excessive message broker fan-out and unmonitored synchronous RPC call chains.

Traditionally, these design flaws are detected manually during high-level architectural design reviews by senior architects. Manual reviews are slow, inconsistent, non-standardized, and frequently occur late in the software development lifecycle, leading to expensive architectural refactoring. ArchiteX eliminates this friction by providing immediate, automated architectural validation directly at the drawing board.

### 1.3 Objectives of the Project
1. **Design a Specialized DSL (ArchQL)**: Define a declarative, expressive domain-specific language with formal EBNF grammar to express architectural design rules.
2. **Build a Deterministic Compiler Pipeline**: Develop a complete lexical analyzer, recursive descent parser, and semantic analyzer producing a strongly-typed Abstract Syntax Tree (AST).
3. **Develop a Graph Evaluation Engine**: Implement subgraph isomorphism pattern matching, path traversal (BFS), and property evaluation against graph context models.
4. **Deliver a Modern Visual Interface**: Construct an interactive, responsive canvas using React and `@xyflow/react` featuring dynamic component loading and properties inspection.
5. **Enable Real-Time Simulation**: Implement interactive slider controls allowing users to simulate runtime scenarios (e.g., traffic surges, CPU spikes, database outages) without modifying rule source files.
6. **Decouple API Contracts**: Implement standardized JSON REST endpoints (`/api/v1/validate`, `/api/v1/node-types`, `/api/v1/edge-types`, `/api/v1/rules`, `/api/v1/health`) adhering to strict contract specifications.

### 1.4 Learning from the Project
- **Compiler Construction**: Designing token models, state-driven lexing, recursive descent parsing with panic-mode error recovery (`synchronise`), and AST structuring.
- **Semantic Analysis & Scope Verification**: Guaranteeing symbol bindings, identifier isolation, aggregate function validation, and cross-file duplicate detection.
- **Graph Theory & Pattern Matching**: Developing graph abstractions (`ArchitectureGraph`), adjacency matrices, and multi-hop BFS graph traversal.
- **Frontend Architecture**: Managing complex visual graph state in React Flow, handling SVG coordinate transforms, drag-and-drop APIs, and debounced API synchronization.
- **Clean API Design**: Structuring layered backend architectures with Express, TypeScript, DTO validation schemas, and robust error handling envelopes.

---

## CHAPTER 2: LITERATURE REVIEW / RELATED WORK

### 2.1 Existing Systems / Related Studies
Existing architecture modeling and diagramming tools typically fall into two categories:

1. **General Diagramming Tools (Draw.io, Lucidchart, Miro)**:
   - *Strengths*: Highly flexible free-form vector drawing surfaces.
   - *Weaknesses*: Purely visual graphics tools with no semantic awareness of distributed system topologies. They cannot verify whether a database is publicly accessible or if a load balancer has failover nodes.

2. **Infrastructure as Code (IaC) Analyzers (Checkov, tfsec, Terrascan)**:
   - *Strengths*: Detect security misconfigurations directly within Terraform, CloudFormation, or Kubernetes manifests.
   - *Weaknesses*: Require concrete code to already be written; they do not operate at the initial visual design and whiteboarding stage.

ArchiteX bridges this gap by merging the ease of visual canvas diagramming with the automated static analysis capabilities of IaC security scanners, evaluating declarative graph patterns in real time.

---

## CHAPTER 3: METHODOLOGY

### 3.1 System / Model Architecture
ArchiteX follows a decoupled client-server architecture:

```
┌────────────────────────────────────────────────────────┐
│               Frontend (React 18 + Vite)               │
│  - Visual Canvas (@xyflow/react)                       │
│  - Dynamic Sidebar Palette (/node-types, /edge-types)  │
│  - Node & Edge Properties Panel (Key-Value Editor)     │
│  - Simulation Control Sliders (Threshold Overrides)    │
│  - Diagnostics & Rule Violation Panel                  │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTP POST /validate (JSON)
                           ▼
┌────────────────────────────────────────────────────────┐
│             Backend Engine (Express + TypeScript)      │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Rule Loader & Compiler                           │  │
│  │  - Lexer → Parser → Semantic Analyser → AST     │  │
│  └───────────────────────┬──────────────────────────┘  │
│                          ▼                             │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Graph Validation & Model Indexing                │  │
│  │  - 422 Schema Normalization                      │  │
│  │  - ArchitectureGraph (Adjacency Index Maps)      │  │
│  └───────────────────────┬──────────────────────────┘  │
│                          ▼                             │
│  ┌──────────────────────────────────────────────────┐  │
│  │ ArchQL Engine (Matcher & Evaluator)              │  │
│  │  - Subgraph Matching (Binding Environments)      │  │
│  │  - Predicate & Aggregate Evaluation              │  │
│  │  - Violation Packaging & Node Highlighting       │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘
```

### 3.2 Dataset / Data Representation
ArchiteX operates on graph representations supplied as JSON payloads rather than static database tables.

1. **NodeObject**: Represents infrastructure nodes:
   - `id`: Opaque frontend-assigned unique string.
   - `type`: One of 20 standardized `NodeType` values (e.g., `Client`, `Server`, `Database`, `LoadBalancer`, `Queue`, `APIGateway`).
   - `label`: Human-readable component name.
   - `properties`: Open key-value map (`cpu`, `instances`, `region`, `public`, `encrypted`).

2. **EdgeObject**: Represents communication links:
   - `id`: Unique identifier.
   - `sourceId`, `targetId`: References to terminal node IDs.
   - `type`: Communication protocol/type (`Traffic`, `Reads`, `Writes`, `Calls`, `Publishes`, `Consumes`, `ReplicatesTo`, `Streams`, `Proxies`).
   - `properties`: Connection metadata (e.g., `encrypted: true`).

### 3.3 Tools and Technologies Used
- **Frontend**:
  - React 18, Vite build tool
  - `@xyflow/react` (React Flow) for canvas state and edge routing
  - `lucide-react` for dynamic SVG system iconography
  - Axios for HTTP client operations
  - Vanilla CSS3 with custom properties for dark-mode glassmorphic styling
- **Backend**:
  - Node.js (v18+) runtime environment
  - Express.js application server
  - TypeScript & `tsx` for type-safe compiler and domain models
  - CORS middleware
- **Architecture Validation Rules (ArchQL)**:
  - Custom `.arch` rule definitions organized by category: `availability_rules.arch`, `performance_rules.arch`, `security_rules.arch`, `scalability_rules.arch`.

### 3.4 Algorithms / Techniques Implemented
1. **Deterministic Lexical Tokenization**: Regular-expression-free character stream scanner tracking line and column positions.
2. **Recursive Descent Parsing**: LL(1) grammar parser mapping EBNF productions to dedicated parse methods with recovery synchronization.
3. **Multi-File Semantic Analysis**: Cross-file duplicate rule checks (`S007`), identifier binding scopes (`S001`, `S002`), and aggregate anchor constraints (`S003`).
4. **Subgraph Pattern Matching**: Seed node expansion followed by linear chain edge-following and multi-hop Breadth-First Search (BFS).
5. **Grouped Graph Aggregation**: Partitioning matched binding environments by anchor node ID for `COUNT BY`, `SUM BY`, `AVG BY`, and live vertex `DEGREE` computations.

---

## CHAPTER 4: IMPLEMENTATION

### 4.1 System Design
The frontend user interface is divided into a three-column functional layout:
- **Left Column**: Component Palette (nodes grouped by category: Compute, Data, Networking, Messaging, Security, Observability) and Simulation Overrides panel.
- **Center Column**: Interactive visual canvas with zoom/pan controls, dark dot grid, empty state prompts, and the collapsible Diagnostics panel.
- **Right Column**: Properties Panel allowing real-time editing of component labels and key-value properties (`cpu`, `public`, `encrypted`, etc.).

### 4.2 Module Description
1. **Compiler Module (`src/compiler/`)**:
   - `Lexer`: Reads raw `.arch` text and generates strongly-typed token streams.
   - `Parser`: Converts tokens into `RuleNode` AST structures.
   - `SemanticAnalyser`: Validates variable scoping, grouping anchors, and rule uniqueness.
   - `RuleLoader`: Reads files from disk, coordinates compilation, and stamps rule metadata.
2. **Engine Module (`src/engine/`)**:
   - `ArchitectureGraph`: Pre-indexes incoming graph nodes and edges into adjacency maps (`outgoing`, `incoming`, `nodesByType`).
   - `Matcher`: Traverses candidate graph nodes and edges matching `MATCH` and `OPTIONAL` clauses.
   - `Evaluator`: Applies simulation overrides, resolves `WHERE` boolean trees, and emits `Violation` objects.
3. **API & Controller Module (`src/api/`)**:
   - `ValidateController`: Validates payload schema (returning 422 on invalid graph structures) and executes engine evaluation.
   - `NodeTypesController` & `EdgeTypesController`: Supplies dynamic component metadata to the frontend.
   - `RulesController`: Returns loaded rule metadata with query filters (`?category=`, `?severity=`).
   - `HealthController`: Returns HTTP 200/503 based on engine compilation readiness.
4. **Frontend Canvas & UI Module (`frontend/src/`)**:
   - `ArchNode`: Custom React Flow node rendering icon, badge, and connection handles.
   - `ArchEdge`: Custom SVG bezier edge rendering typed labels and severity glow effects.
   - `SimulationPanel`: Dynamically renders range sliders for declared `SIMULATE` variables.
   - `PropertiesPanel`: Real-time key-value metadata editor for selected graph elements.

### 4.3 Flowcharts / Diagrams

#### Compilation & Request Lifecycle Flow
```
.arch Rule Files
       │
       ▼
 ┌───────────┐     Tokens     ┌────────────┐     AST      ┌───────────────────┐
 │   Lexer   │ ─────────────> │   Parser   │ ───────────> │ Semantic Analyser │
 └───────────┘                └────────────┘              └─────────┬─────────┘
                                                                    │ Valid Rules
                                                                    ▼
 User Graph (Canvas)                                      ┌───────────────────┐
          │                                               │   ArchQL Engine   │
          ▼                                               │ ───────────────── │
 ┌─────────────────┐       GraphContext                   │ Matcher (Paths)   │
 │ Graph Validator │ ───────────────────────────────────> │ Evaluator (WHERE) │
 └─────────────────┘                                      └─────────┬─────────┘
                                                                    │
                                                                    ▼
                                                            Violations Array
                                                            (Highlighted Nodes)
```

### 4.4 Development Process (Frontend and Backend)
- **Backend Development**: Implemented shared interfaces and API contracts (`ApiContract.md`), created domain graph abstractions, authored the EBNF grammar in TypeScript, and developed integration test suites verifying pattern matching against rule sets.
- **Frontend Development**: Initialized Vite React application, created dark-mode CSS design system, implemented React Flow drag-and-drop mechanics from dynamic API schemas, bound custom node property editors, and integrated simulation sliders communicating with `POST /validate`.

---

## CHAPTER 5: RESULTS AND DISCUSSION

### 5.1 Experimental Setup
- **Operating System**: Windows 11 / Windows 10 (64-bit)
- **Node Environment**: Node.js v18+, `npm` v10+
- **Execution Runtimes**: TypeScript execution via `tsx`
- **Frontend Client**: Vite v8 dev server running on Google Chrome (V8 engine)
- **Network Protocol**: HTTP/1.1 REST over local loopback (`localhost:4000` ↔ `localhost:5173`)

### 5.2 Evaluation Metrics
- **Compilation Correctness**: Absence of syntax errors across 4 rule files (`availability`, `performance`, `security`, `scalability`).
- **Validation Latency**: Total execution duration (`durationMs`) required to evaluate all compiled rules against a drawn graph.
- **Diagnostics Accuracy**: Correct identification and canvas highlighting of offending node IDs (`highlightedNodeIds`).
- **Schema Compliance**: Prevention of unhandled exceptions, returning 422 with detailed field-level issues for malformed inputs.

### 5.3 Results Analysis
1. **Compilation Performance**: The `RuleLoader` successfully compiled all 21 ArchQL rules across 4 domain files in less than 35ms during server bootstrap.
2. **Evaluation Speed**: Real-time evaluation of full architecture diagrams (consisting of 5–20 components and interconnected data links) executes in **under 8 milliseconds**, delivering instant feedback to the user upon clicking Validate.
3. **Simulation Responsiveness**: Adjusting the `maxCPU` or `minDatabases` sliders dynamically alters violation outcomes without requiring rule recompilation or server restarts.
4. **Resilience**: The backend graph validator correctly catches disconnected edges, missing node references, and non-numeric simulation inputs, returning structured error envelopes conforming to the API specification.

### 5.4 Sample Output Screens
- **Canvas Interface**: Multi-column design containing the left component palette, dark-mode canvas grid, and right-hand properties inspector.
- **Validation State**: Offending nodes highlighted with colored severity badges (Red for `ERROR`, Amber for `WARNING`) accompanied by diagnostic messages in the terminal drawer.
- **Simulation Overrides**: Real-time sliders adjusting threshold parameters (`Max CPU Threshold`, `Max Broker Fan-Out`, `Min Databases Required`).

---

## CHAPTER 6: CONCLUSION & FUTURE WORK

### 6.1 Conclusion
ArchiteX demonstrates the feasibility and power of applying domain-specific compiler design and static analysis techniques to software architecture diagrams. By unifying an intuitive visual drawing canvas with the formal semantics of ArchQL, the system automates architectural design reviews, catching critical single points of failure, missing caches, and security vulnerabilities before a single line of production code is written.

### 6.2 Limitations
- Validation is currently initiated manually via the Validate button rather than a continuous debounced background stream.
- The user interface does not yet provide category-level rule filtering checkboxes (`ruleFilter.categories`).
- Diagram persistence is currently handled via raw JSON export rather than a browser-managed `localStorage` project history modal.

### 6.3 Future Scope
- **Continuous Auto-Validation**: Implement an automated 300ms debounced validation pipeline triggered on canvas mutation.
- **Bidirectional & Undirected Edge Controls**: Enhance edge handle semantics to allow visual toggling between directed, undirected, and bidirectional connections.
- **Local Project Storage**: Implement a visual project manager supporting auto-saving and loading multiple architecture models directly in browser storage.
- **IaC Code Generation**: Extend the ArchQL AST to export validated architectures directly into Terraform or AWS CloudFormation templates.

---

## REFERENCES

1. Aho, A. V., Lam, M. S., Sethi, R., & Ullman, J. D. (2006). *Compilers: Principles, Techniques, and Tools* (2nd ed.). Addison-Wesley.
2. React Flow Documentation. (2024). *XYFlow: Wire Your Ideas into Software*. Retrieved from https://reactflow.dev/
3. Express.js Documentation. (2024). *Fast, Unopinionated, Minimalist Web Framework for Node.js*. Retrieved from https://expressjs.com/
4. Martin, R. C. (2017). *Clean Architecture: A Craftsman's Guide to Software Structure and Design*. Prentice Hall.
5. MDN Web Docs. (2024). *Web APIs, Canvas, and Drag and Drop Interfaces*. Retrieved from https://developer.mozilla.org/
6. TypeScript Documentation. (2024). *TypeScript: JavaScript With Syntax For Types*. Retrieved from https://www.typescriptlang.org/
7. Vite Documentation. (2024). *Next Generation Frontend Tooling*. Retrieved from https://vitejs.dev/
8. Lucide Icons. (2024). *Beautiful & Consistent Icon Toolkit*. Retrieved from https://lucide.dev/
