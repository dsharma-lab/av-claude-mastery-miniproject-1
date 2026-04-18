# Analysis_1.2_Prompt.md

Structured prompt to reproduce the **Architecture Mapping** analysis (`Analysis_1.2.md`) and its companion diagrams for any software repository.

---

## Purpose

This prompt instructs an AI assistant to produce a detailed architecture mapping for a source code repository. The output is four sub-sections covering system layers, request lifecycle, entity relationships, and internal object graph — each backed by a standalone Mermaid diagram file saved in a `diagrams/` directory.

---

## Inputs

```json
{
  "inputs": {
    "repo_path": {
      "type": "string",
      "description": "Absolute path to the root of the repository",
      "example": "/home/user/projects/express"
    },
    "output_path": {
      "type": "string",
      "description": "Path where the analysis Markdown file should be written",
      "example": "docs/Analysis_1.2.md"
    },
    "diagrams_dir": {
      "type": "string",
      "description": "Directory where diagram Markdown files are saved",
      "example": "docs/diagrams/"
    },
    "repo_name": {
      "type": "string",
      "description": "Human-readable name of the project",
      "example": "Express.js"
    },
    "activity_label": {
      "type": "string",
      "description": "Label for this analysis activity, used in section headings",
      "example": "1.2 Architecture Mapping"
    },
    "key_user_flow": {
      "type": "string",
      "description": "The primary user/system flow to trace in the sequence diagram",
      "example": "HTTP request lifecycle from TCP connection to HTTP response"
    }
  }
}
```

**What to read before generating output:**

| File / Path | Why |
|---|---|
| Entry point (`index.js`, `main.py`, `cmd/main.go`) | Understand the public API surface and factory pattern |
| Application bootstrap file (`lib/application.js`, `app.py`, etc.) | Core wiring, lifecycle, settings |
| Request/response enhancement files | What helpers are added to the primitive request/response objects |
| Package manifest (dependencies section) | Identify which capabilities are internal vs. external |
| Routing / middleware implementation | How requests flow through the stack |
| Template or view layer (if present) | Understand the rendering path |
| Top-level directory listing | Confirm layer boundaries |

---

## The Prompt

Copy and send the block below to the AI assistant, substituting `{{placeholders}}`.

---

```
You are performing activity {{activity_label}} — an architecture mapping of the {{repo_name}} repository at {{repo_path}}.

Your goal is to produce:
1. Three Mermaid diagram files saved in {{diagrams_dir}}
2. One analysis document at {{output_path}} that references those diagrams

Read the codebase thoroughly before writing anything. You need to understand:
- How the framework/application layers are structured (top to bottom)
- The exact sequence of a key user flow: {{key_user_flow}}
- Whether the project has data models or database entities
- The internal object relationships at runtime

---

## Diagram Files to Create

### {{diagrams_dir}}architecture_layers.md

A Mermaid `flowchart TB` diagram showing all system layers.

Requirements:
- Use `subgraph` to group related components into named layers
- Label each layer clearly (e.g. "Layer 1 · User Application")
- Include edge labels explaining WHY components are connected (not just that they are)
- Use `classDef` to colour-code layers by category (user code, framework core, external deps, runtime)
- Include a Legend section below the diagram explaining each colour
- Include a Notes section covering:
  - Which layers are published/shipped vs. development-only
  - Any lazy initialisation or deferred wiring
  - The prototype or inheritance chain for request/response objects (if applicable)
  - How much of the functionality is delegated to external packages vs. implemented internally

### {{diagrams_dir}}request_lifecycle.md

A Mermaid `sequenceDiagram` showing the key user flow: {{key_user_flow}}.

Requirements:
- Use `autonumber` for step numbering
- Name all participants with their file or package origin (e.g. `app.handle() lib/application.js`)
- Use `Note over` to annotate multi-step internal operations within a single component
- Use `loop` for iteration (e.g. middleware stack traversal)
- Use `alt`/`else` for conditional paths (e.g. path match vs. no match)
- Use a `rect` block with a distinct background colour for the error path
- Include a Notes section covering:
  - Which steps happen before user code runs
  - Any arity-based or convention-based dispatch (e.g. error handlers detected by fn.length)
  - Any short-circuit optimisations (e.g. cache validation, 304 responses)
  - The role of any default/fallback handler

### {{diagrams_dir}}internal_object_graph.md

A Mermaid `erDiagram` showing the runtime relationships between the project's core internal objects.

Requirements:
- One entity per major runtime object (application, router, route, layer, request, response, etc.)
- Include 4–8 attributes per entity with type and a quoted description
- Relationship lines must use correct ER cardinality notation (||, o{, }|, etc.)
- Relationship labels must describe the nature of the relationship, not just the direction
- Include a Notes section covering:
  - The object creation pattern (class, factory, mixin, etc.)
  - Any lazy-initialised relationships
  - The difference between prototype objects and per-request instances
  - Any ephemeral objects (created per-call, not stored)
  - Any convention-based behaviour (e.g. arity, property inspection)

---

## Analysis Document to Create: {{output_path}}

Use the heading structure:

```
# {{repo_name}} Repository Analysis
## 1. Code Exploration
### {{activity_label}}
  #### {{activity_label}}.1 System Architecture Flowchart
  #### {{activity_label}}.2 Request Lifecycle Sequence Diagram
  #### {{activity_label}}.3 Entity-Relationship Diagram
  #### {{activity_label}}.4 Internal Object Graph
```

For each sub-section:
1. One or two paragraphs of analysis explaining what the diagram reveals and why it matters
2. A blockquote reference to the diagram file: `> See: [diagrams/filename.md](diagrams/filename.md)`
3. A **Key observations** bullet list (3–5 items). Each bullet must:
   - Start with a bold label summarising the finding
   - Include a specific, concrete detail (file name, method name, step number, package name)
   - Explain the implication, not just the fact

### For {{activity_label}}.3 (ER Diagram):
If the project has no database or data models, write:

> **Not applicable.** [Project name] is a [stateless / in-memory / etc.] framework/tool. It has no database integration, ORM, or persistent data models. [One sentence on where state lives instead.]
> For repositories that do include data models, this section would contain an `erDiagram` Mermaid block mapping entities, attributes, and cardinality.

---

## Output Rules

- All files are Markdown (`.md`), UTF-8, LF line endings
- Mermaid diagrams must be wrapped in triple-backtick fences with the `mermaid` language hint
- Do not use Mermaid `graph` syntax — use `flowchart`, `sequenceDiagram`, or `erDiagram` as specified
- `flowchart` direction must be `TB` (top-to-bottom)
- `sequenceDiagram` must include `autonumber`
- `erDiagram` attribute types must be simple identifiers (string, int, bool, object, array, function, ref, regexp)
- Do not add meta-commentary labels ("In plain terms:", "For newcomers:", etc.)
- The analysis document must stand alone — a reader should not need to open diagram files to understand the findings
- Diagram files must stand alone — they include their own Notes sections, not just the Mermaid block
```

---

## Output Specification

### Files Produced

```json
{
  "output_files": [
    {
      "path": "{{diagrams_dir}}architecture_layers.md",
      "contains": ["mermaid flowchart TB", "Legend table", "Notes section"]
    },
    {
      "path": "{{diagrams_dir}}request_lifecycle.md",
      "contains": ["mermaid sequenceDiagram with autonumber", "Notes section"]
    },
    {
      "path": "{{diagrams_dir}}internal_object_graph.md",
      "contains": ["mermaid erDiagram", "Notes section"]
    },
    {
      "path": "{{output_path}}",
      "contains": ["4 sub-sections", "diagram references", "key observations per section"]
    }
  ]
}
```

### Mermaid Syntax Reference

**Flowchart:**
```markdown
```mermaid
flowchart TB
    subgraph LAYER["Layer N · Name"]
        NODE["Component\ndetail line"]
    end
    LAYER -->|"edge label"| OTHER
    classDef name fill:#hex,stroke:#hex,color:#hex
    class NODE name
```
```

**Sequence diagram:**
```markdown
```mermaid
sequenceDiagram
    autonumber
    participant A as Label<br/>source file
    A->>B: message
    Note over A: multi-line<br/>annotation
    loop Description
        B->>C: action
    end
    rect rgb(255,235,235)
        Note over A,B: ── Error Path ──
        A->>B: next(err)
    end
```
```

**ER diagram:**
```markdown
```mermaid
erDiagram
    ENTITY {
        type  attribute  "description"
    }
    ENTITY ||--o{ OTHER : "relationship label"
```
```

### Cardinality Reference

| Notation | Meaning |
|---|---|
| `\|\|--\|\|` | Exactly one to exactly one |
| `\|\|--o{` | Exactly one to zero or more |
| `o\|--\|\|` | Zero or one to exactly one |
| `}o--o{` | Zero or more to zero or more |

---

## Quality Checklist

Before finalising all output:

- [ ] `architecture_layers.md` — flowchart uses `TB` direction, subgraphs, edge labels, `classDef`, Legend, Notes
- [ ] `request_lifecycle.md` — `autonumber` present, participants include source files, error path in `rect` block, Notes present
- [ ] `internal_object_graph.md` — `erDiagram` with typed attributes and quoted descriptions, cardinality notation correct, Notes present
- [ ] Analysis document — all 4 sub-sections present in correct order
- [ ] Each sub-section in analysis — has paragraph(s), diagram reference blockquote, Key observations list
- [ ] Sub-section 1.2.3 — either contains a real ER diagram or the N/A statement with placeholder note
- [ ] No meta-commentary labels in any file
- [ ] Diagram references in analysis document use relative paths that resolve correctly

---

## Notes

- **Language adaptation:** Adjust "What to read" file paths to the ecosystem. For Python: `main.py`, `setup.py`/`pyproject.toml`, framework routing files. For Go: `main.go`, `cmd/`, `internal/`, `go.mod`. For Rust: `main.rs`, `lib.rs`, `Cargo.toml`.
- **Monorepos:** Scope the analysis to one package/service. Set `repo_path` to the package root, not the monorepo root.
- **Frameworks with data models:** If the project uses a database, 1.2.3 should map the domain entities (not the ORM internals). Focus on business entities and their relationships, not implementation details.
- **Output growth:** This document is designed to be appended. Activities 1.3 and beyond add new `###` sections under `## 1. Code Exploration` without modifying existing sections.
