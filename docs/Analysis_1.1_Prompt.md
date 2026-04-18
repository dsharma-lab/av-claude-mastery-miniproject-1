# Analysis_1.1_Prompt.md

Structured prompt to reproduce the **First Contact** analysis (`Analysis_1.1.md`) for any software repository.

---

## Purpose

This prompt instructs an AI assistant to produce a structured "First Contact" analysis of a source code repository — covering purpose, tech stack, architecture, key modules, directory structure, entry points, and external dependencies. The output is a Markdown document suitable for onboarding new team members.

---

## Inputs

Provide the following before running the prompt:

```json
{
  "inputs": {
    "repo_path": {
      "type": "string",
      "description": "Absolute or relative path to the root of the repository on disk",
      "example": "/home/user/projects/express"
    },
    "output_path": {
      "type": "string",
      "description": "Path where the output Markdown file should be written",
      "example": "docs/Analysis_1.1.md"
    },
    "repo_name": {
      "type": "string",
      "description": "Human-readable name of the project",
      "example": "Express.js"
    },
    "activity_label": {
      "type": "string",
      "description": "Label for this analysis activity, used in section headings",
      "example": "1.1 First Contact"
    }
  }
}
```

**What to read before generating output:**

| File / Path | Why |
|---|---|
| `package.json` / `pyproject.toml` / `go.mod` / equivalent | Tech stack, version, dependencies, scripts |
| `index.js` / `main.py` / `cmd/main.go` / equivalent | Entry point |
| All files directly under the source directory (`lib/`, `src/`, `pkg/`) | Key modules |
| `README.md` or `Readme.md` | Purpose, audience, positioning |
| `.github/workflows/` or equivalent CI config | Test matrix, CI tooling |
| Linter config (`.eslintrc.*`, `.flake8`, `golangci.yml`, etc.) | Code quality rules |
| Top-level directory listing | Directory structure |

---

## The Prompt

Copy and send the block below to the AI assistant, substituting `{{placeholders}}` with your input values.

---

```
You are performing a structured "First Contact" analysis of the {{repo_name}} source repository located at {{repo_path}}.

Your goal is to produce a Markdown document at {{output_path}} that helps a new team member quickly understand this project from first principles. The document must be thorough and technical, but written in a way that builds clear mental models — avoid jargon without explanation, but do not oversimplify.

## Instructions

Read the following before writing anything:
- The package manifest (package.json, pyproject.toml, go.mod, etc.)
- The main entry point file(s)
- The first 30–60 lines of each file in the primary source directory
- The README or equivalent documentation file
- CI configuration files
- The top-level directory listing

Then produce the output document with EXACTLY the following structure:

---

# {{repo_name}} Repository Analysis

This document is a living analysis of the {{repo_name}} source repository.

---

## 1. Code Exploration

### {{activity_label}}

#### What is this project?

Cover the following as bullet points:
- **What it does**: One concise paragraph. Focus on the problem it solves, not its implementation.
- **What it is NOT**: Explicit scope boundaries — what the project deliberately excludes.
- **Who uses it**: Target audience and use cases.
- **Version context**: Current version and any notable differences from the previous major version.
- **Where it lives**: Package registry name and source repository URL.

---

#### Tech Stack

A Markdown table with columns: Category | Details

Categories to cover (adapt to the language/ecosystem):
- Language
- Runtime / interpreter version requirement
- ECMAScript / language standard target (if applicable)
- Test framework
- Coverage tool
- Linting tool
- Current version

Below the table, add 2–3 sentences summarising what the stack choices mean in practice (e.g., "no build step", "what you read is what runs", CI scope).

---

#### Architecture

Start with a paragraph that explains the core design pattern in plain terms — what happens when the main entry point is called, what gets returned, and why the design is structured that way.

Then follow with:
- 3–5 bullet points covering the key architectural decisions
- A text-based diagram showing the object/module composition (use indented tree format, not Mermaid)

---

#### Key Modules

A Markdown table with columns: File | Role | What it does

- One row per core source file
- "Role" is a short label (2–4 words)
- "What it does" is one sentence, specific enough to distinguish it from the others

Follow the table with a note on built-in vs. delegated functionality (i.e., what the project implements itself vs. what it delegates to dependencies).

---

##### {{activity_label}}.1 Top-Level Directory Structure

A Markdown table with columns: Directory / File | Purpose

- Cover every top-level directory and significant root-level file
- One sentence per row
- End with a sentence clarifying which parts are published/shipped vs. development-only

---

##### {{activity_label}}.2 Entry Points & External Dependencies

**Entry Points** — a bullet list covering:
- The file Node/Python/Go loads first on import
- What the package manifest declares as the main entry
- What the single public export is (if applicable)
- Any secondary public exports (constructors, sub-modules)
- What is vs. is NOT included in the published package
- Any test bootstrap requirement

Close with one sentence telling the reader where to start reading the source.

**External Dependencies (runtime)** — a Markdown table with columns: Package | Used for

- One row per runtime dependency
- "Used for" is one concise phrase (not a full sentence)
- Do NOT include dev dependencies in this table

---

## Output Rules

- Write in Markdown only. No HTML.
- Use `####` for top-level sub-sections within 1.1, `#####` for numbered sub-sections (1.1.1, 1.1.2).
- Tables must have a header row and use `|---|` separators.
- Code blocks use triple backticks with a language hint where applicable.
- Do not add section numbers to headings except for 1.1.1 and 1.1.2.
- Do not add meta-commentary ("In plain terms:", "For newcomers:", etc.) — let the content speak.
- Do not include dev dependencies in the External Dependencies table.
- The document must be self-contained — a reader should not need to open any other file to understand the project at a high level.
```

---

## Output Specification

### Format

- **File type:** Markdown (`.md`)
- **Encoding:** UTF-8
- **Line endings:** LF

### Required Sections (in order)

```json
{
  "output_sections": [
    {
      "heading": "What is this project?",
      "level": 4,
      "required_fields": ["What it does", "What it is NOT", "Who uses it", "Version context", "Where it lives"]
    },
    {
      "heading": "Tech Stack",
      "level": 4,
      "required_fields": ["table", "prose_summary"]
    },
    {
      "heading": "Architecture",
      "level": 4,
      "required_fields": ["plain_language_paragraph", "bullet_decisions", "text_diagram"]
    },
    {
      "heading": "Key Modules",
      "level": 4,
      "required_fields": ["table_with_role_and_description", "delegation_note"]
    },
    {
      "heading": "1.1.1 Top-Level Directory Structure",
      "level": 5,
      "required_fields": ["table", "published_vs_dev_note"]
    },
    {
      "heading": "1.1.2 Entry Points & External Dependencies",
      "level": 5,
      "required_fields": ["entry_points_bullets", "closing_sentence", "runtime_deps_table"]
    }
  ]
}
```

### Table Format Example

```markdown
| Column A | Column B | Column C |
|---|---|---|
| value 1  | value 2  | value 3  |
```

### Architecture Diagram Format Example

```
entrypoint()
 └── returned object
      ├── mixin: ModuleA    ← purpose
      ├── mixin: ModuleB    ← purpose
      └── child = Object.create(Base)  ← purpose
```

---

## Quality Checklist

Before finalising the output, verify:

- [ ] All 6 required sections are present and in order
- [ ] No section is missing its required fields (per the Output Specification above)
- [ ] The runtime dependencies table excludes dev dependencies
- [ ] The architecture diagram uses text (not Mermaid or other renderers)
- [ ] No meta-commentary labels appear in the output ("In plain terms", "For newcomers", etc.)
- [ ] The directory table covers every top-level directory and significant root file
- [ ] The document reads coherently from top to bottom without requiring external files

---

## Example Output Excerpt

The following excerpt shows the expected style for the **What is this project?** section:

```markdown
#### What is this project?

- **What it does:** Express is a lightweight web framework for Node.js. It gives developers a thin,
  structured layer on top of Node's raw HTTP server — handling routing, middleware, and response helpers.
- **What it is NOT:** Express does not include a database, ORM, or authentication. It provides the
  skeleton; you choose the organs.
- **Who uses it:** Backend JavaScript developers building REST APIs, web servers, or microservices.
- **Express 5 context:** v5.2.1 — async errors now propagate automatically; router is now external.
- **Where it lives:** npm package `express`, GitHub: `expressjs/express`.
```

---

## Notes

- This prompt is designed for repositories in any language. Adapt the "What to read" file list to the ecosystem (e.g., `go.mod` for Go, `pyproject.toml` for Python, `Cargo.toml` for Rust).
- For monorepos, scope the analysis to one package at a time and adjust `repo_path` accordingly.
- The output file is intended to grow — subsequent activities (1.2, 1.3, etc.) are appended as new sections under `## 1. Code Exploration`.
