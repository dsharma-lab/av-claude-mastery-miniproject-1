# Analysis_1.3_Prompt.md

Structured prompt to reproduce the **Tracing a Request** analysis (`Analysis_1.3.md`) for any software repository.

---

## Purpose

This prompt instructs an AI assistant to pick one concrete endpoint or user action in a repository and trace it end-to-end, documenting every step with exact file paths and line numbers. The output is a Markdown document that a new team member can follow like a debugger — reading the source while walking through the trace.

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
      "example": "docs/Analysis_1.3.md"
    },
    "repo_name": {
      "type": "string",
      "description": "Human-readable name of the project",
      "example": "Express.js"
    },
    "activity_label": {
      "type": "string",
      "description": "Label for this activity, used in headings",
      "example": "1.3 Tracing a Request"
    },
    "endpoint_selection_criteria": {
      "type": "string",
      "description": "Guidance on what kind of endpoint to pick. If omitted, use the default criteria below.",
      "example": "Pick the most feature-rich GET endpoint that passes through auth middleware and renders a template"
    }
  }
}
```

**Endpoint selection criteria (default — use if not overridden):**

Pick the endpoint that maximises coverage of the following layers. Score one point per layer present:

| Layer | Signal to look for |
|---|---|
| Factory / bootstrap | App is created and configured before requests arrive |
| Multiple middleware | At least 3 middleware functions registered before the route handler |
| Before / guard middleware | A per-route middleware that loads data or checks auth |
| Data layer access | A separate module, service, or ORM call is made |
| Template / view rendering | `res.render()`, `template.render()`, or equivalent |
| Custom prototype / response extension | A method added to the response object beyond the framework defaults |

Pick the highest-scoring endpoint. Break ties by preferring the one with the most readable data flow.

---

## What to Read Before Starting

```json
{
  "reading_list": [
    {
      "target": "Entry point",
      "files": ["index.js", "main.py", "cmd/main.go", "src/main.rs"],
      "purpose": "Identify how the app is created, what middleware is registered, and in what order"
    },
    {
      "target": "All example or demo apps",
      "files": ["examples/*/index.js", "examples/*/app.py", "demos/*/main.go"],
      "purpose": "Find the richest real endpoint to trace"
    },
    {
      "target": "Framework factory / bootstrap",
      "files": ["lib/express.js", "core/app.py", "internal/app.go"],
      "purpose": "Understand what happens when the framework is instantiated — line numbers needed"
    },
    {
      "target": "Request/response lifecycle",
      "files": ["lib/application.js", "lib/response.js", "lib/request.js"],
      "purpose": "Find exact line numbers for prototype injection, finalhandler creation, and router delegation"
    },
    {
      "target": "Controller and handler files",
      "files": ["controllers/**/*.js", "handlers/**/*.py", "internal/handlers/*.go"],
      "purpose": "Find exact line numbers for the chosen handler and any before/guard middleware"
    },
    {
      "target": "Data layer",
      "files": ["db.js", "models/*.py", "internal/store/*.go", "prisma/schema.prisma"],
      "purpose": "Find where data is loaded and on which line"
    },
    {
      "target": "View / template layer",
      "files": ["lib/view.js", "templates/**", "views/**"],
      "purpose": "Find how templates are resolved and rendered — line numbers for view constructor and engine call"
    }
  ]
}
```

**Critical requirement:** Read the actual source files and record exact line numbers. Do not estimate or approximate line numbers. Use `cat -n` or equivalent to see line numbers, then cross-reference.

---

## The Prompt

Copy and send the block below to the AI assistant, substituting `{{placeholders}}`.

---

```
You are performing activity {{activity_label}} for the {{repo_name}} repository at {{repo_path}}.

Your goal is to produce a detailed end-to-end request trace document at {{output_path}}.

## Step 1 — Choose an endpoint

Apply the endpoint selection criteria: {{endpoint_selection_criteria}}

Read all example apps, controllers, and route definitions. Score each candidate endpoint and select the one with the highest coverage score. State which endpoint you chose and why.

## Step 2 — Read source files and collect exact line numbers

For the chosen endpoint, read the following files completely (do not skim):
- The framework/app factory file
- The app entry point where middleware is registered
- The route definition file (or auto-discovery/boot file)
- The controller/handler file
- The data layer file (model, service, db module)
- The response/view layer (res.render equivalent + view resolver)

Record the exact line number for every meaningful step. Do not approximate.

## Step 3 — Write the trace document

Structure the output document as follows:

---

# {{repo_name}} Repository Analysis

## 1. Code Exploration

### {{activity_label}}

**Endpoint traced:** [METHOD] [PATH] — [brief description]
**Source location:** [file path of the entry point app or example]

[One paragraph explaining why this endpoint was chosen.]

---

#### Phase 0 — App Bootstrap *(startup, not per-request)*

[Table: Step | File | Line | What happens]
[One paragraph noting any noteworthy bootstrap behaviour]

---

#### Phase 1 — Middleware Registration *(startup)*

[Table: Step | File | Line | Middleware]

---

#### Phase 2 — Route Registration *(startup)*

[Table: Step | File | Line | What happens]
[Note any dynamic route discovery, sub-app mounting, or code generation patterns]

---

#### Phase 3 — Request Arrives: `[METHOD] [PATH]`

[Table: Step | File | Line | What happens]
[Note the exact line where framework helpers become available on req/res]

---

#### Phase 4 — Middleware Chain

[Table: Step | Middleware | File:Line | Outcome]
[Note what each middleware does for this specific request — "no body → next()" is more useful than "parses body"]

---

#### Phase 5 — Route Match and Guard/Before Middleware *(if present)*

[Table: Step | File | Line | What happens]
[Explain the async contract if next() is deferred]

---

#### Phase 6 — Route Handler

[Table: Step | File | Line | What happens]

---

#### Phase 7 — Response Preparation

[Table: Step | File | Line | What happens]
[Trace into the framework's response helper — res.render, res.json, etc.]

---

#### Phase 8 — View/Template Resolution *(if applicable)*

[Table: Step | File | Line | What happens]
[Note any caching, filesystem access, engine lookup]

---

#### Phase 9 — Response Written

[Table: Step | File | Line | What happens]
[End with the byte write to the socket and the HTTP status sent to the client]

---

#### Data Layer

[One paragraph describing the data access pattern — in-memory, ORM, raw SQL, external API]
[Code block showing the exact data structure accessed and the line where it is accessed]

---

#### Key Observations

[Exactly 5 bullet points. Each must:]
- Start with a bold label
- Reference a specific file:line
- Explain the implication — not just the fact

---

## Output Rules

- All tables must have a header row using `|---|` separators
- Line numbers must be exact — verify against source before writing
- "What happens" column: describe the effect, not the code. "Express helpers injected into req" is better than "Object.setPrototypeOf called"
- The document must be readable top-to-bottom without opening any source file — but must be precise enough that a reader can jump directly to any line cited
- Do not add meta-commentary labels
- Merge Phase 7 and Phase 8 if the project does not use a separate view/template layer
- Skip Phase 5 if there is no before/guard middleware on the chosen route
- If the data layer is inline in the handler (no separate module), say so explicitly in the Data Layer section
```

---

## Output Specification

```json
{
  "output_file": {
    "path": "{{output_path}}",
    "required_sections": [
      "Endpoint traced header with method, path, description",
      "Phase 0 — App Bootstrap",
      "Phase 1 — Middleware Registration",
      "Phase 2 — Route Registration",
      "Phase 3 — Request Arrives",
      "Phase 4 — Middleware Chain",
      "Phase 6 — Route Handler",
      "Phase 7 or 7+8 — Response",
      "Phase 9 — Response Written",
      "Data Layer section",
      "Key Observations (exactly 5 bullets)"
    ],
    "optional_sections": [
      "Phase 5 — Guard/Before Middleware (include if present)",
      "Phase 8 — View Resolution (include if res.render or equivalent is used)"
    ]
  }
}
```

### Table Format

```markdown
| Step | File | Line | What happens |
|---|---|---|---|
| 3.1 | `lib/application.js` | 152 | `app.handle` invoked — entry point for all requests |
```

### Phase 4 Table Format (middleware chain)

```markdown
| Step | Middleware | File:Line | Outcome |
|---|---|---|---|
| 4.1 | Morgan logger | `index.js:34` | Logs GET /user/0 → next() |
```

---

## Quality Checklist

Before finalising:

- [ ] Endpoint selection is justified with a coverage score or clear reasoning
- [ ] Every line number has been verified against the actual source file
- [ ] Phase 3 includes the exact line where framework helpers become available on req/res
- [ ] Phase 4 describes what each middleware does for *this specific request* — not its general purpose
- [ ] Phase 5 is included if a before/guard middleware exists on the route
- [ ] Data Layer section identifies the exact line of data access and the data structure returned
- [ ] Key Observations are exactly 5, each referencing a specific file and line number
- [ ] No line numbers are approximated or described as "around line X"

---

## Notes

- **Language adaptation:** For Python (Flask/Django): trace from `app.route()` decorator through `before_request` hooks, view function, ORM query, and `jsonify()`/`render_template()`. For Go (Gin/Echo): trace from router registration through middleware chain, handler function, `c.JSON()`, and `ResponseWriter.Write()`.
- **No example apps:** If the repo has no example apps, trace the primary app's most feature-rich endpoint — look for endpoints that use auth middleware, database access, and return rendered content.
- **Inline data access:** If data access is inline in the handler with no separate module, document it in Phase 6 rather than creating a separate Phase 5.
- **Output growth:** This document appends to the analysis series. Subsequent activities add new `###` sections under `## 1. Code Exploration`.
