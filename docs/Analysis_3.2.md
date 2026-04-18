# Express.js Repository Analysis

This document covers section 3.2 of the assignment: the Context Window Experiment.

---

## 3.2 Context Window Experiment

### Purpose

Understand how the scope of a prompt — wide vs. narrow — affects answer quality when multiple files need to be read to answer correctly. The experiment isolates two variables:

1. **Wide scope:** Ask a question that requires reading 5+ files to answer completely
2. **Narrow scope:** After `/clear`, ask the same question constrained to a single specific file

Then compare: correctness, completeness, consistency, and whether narrowing scope improved or hurt the answer.

---

### The Question

> **"How does Express decide what Content-Type to use in an HTTP response?"**

This question was chosen because the answer genuinely spans multiple files and layers:
- `lib/response.js` — `res.type()`, `res.send()`, `res.json()`, `res.set()`
- `lib/utils.js` — `setCharset()`, `normalizeType()`
- `lib/express.js` — middleware re-exports (body-parser sets Content-Type for parsed bodies)
- `mime-types` (external) — MIME type lookup for shorthand types like `'html'`, `'json'`
- `content-type` (external, via `setCharset`) — charset injection into existing Content-Type values

A correct answer must trace through at least 4–5 of these.

---

### Run A — Wide Scope (5+ files)

**Prompt:**

> How does Express decide what Content-Type to use in an HTTP response? Trace the full decision path.

**Files read by Claude:** `lib/response.js`, `lib/utils.js`, `lib/express.js`, and references to `mime-types` and `content-type` packages.

**Summary of response:**

Claude produced a layered answer covering six decision points:

1. **`res.type(type)` — explicit override (`lib/response.js:504`)**  
   Developer calls `res.type('html')` or `res.type('application/json')`. If `type` contains no `/`, it is passed to `mime.contentType(type)` (from `mime-types`) which expands `'html'` → `'text/html; charset=utf-8'`. If it contains `/`, the value is used as-is.

2. **`res.send(body)` — implicit inference from body type (`lib/response.js:133–158`)**  
   - If `body` is a `string` → sets `Content-Type: text/html` (then adds charset via `setCharset`)
   - If `body` is a `Buffer` or `ArrayBufferView` → sets `Content-Type: application/octet-stream` (if not already set)
   - If `body` is a plain object or array → delegates to `res.json(body)`, which sets `Content-Type: application/json`

3. **`res.json(obj)` — JSON path (`lib/response.js:232–246`)**  
   Always sets `Content-Type: application/json` unless it was already set.

4. **`res.set('Content-Type', value)` — `mime.contentType()` called again (`lib/response.js:672–677`)**  
   When `Content-Type` is set via `res.set()`, Express passes the value through `mime.contentType()` again to add charset if missing: `text/html` → `text/html; charset=utf-8`.

5. **`setCharset(type, 'utf-8')` — charset injection (`lib/utils.js:225–238`)**  
   Called in `res.send()` for string bodies. Uses `content-type` package to parse the existing type, inject `charset=utf-8`, and reformat it.

6. **Default fallback: `application/octet-stream`**  
   Used when `mime.contentType(type)` returns `false` for an unknown MIME type shorthand.

**Quality of Run A:**
- **Correctness:** High — all 6 decision points are real and verifiable
- **Completeness:** High — covers both implicit and explicit paths, plus the charset injection logic
- **Usefulness:** Very high — a developer could understand the full Content-Type determination from this answer alone

---

### `/clear` — Context Reset

Session context cleared. No memory of Run A. A new question is asked scoped to a single file.

---

### Run B — Narrow Scope (single file)

**Prompt:**

> Looking only at lib/response.js, how does Express decide what Content-Type to set on a response?

**Files read by Claude:** Only `lib/response.js`.

**Summary of response:**

Claude produced an answer covering four decision points visible within `lib/response.js`:

1. **`res.type()` — sets explicit Content-Type** (line 504–510)  
   Calls `mime.contentType(type)` for shorthand types; uses value as-is if it contains `/`.

2. **`res.send()` — infers from body type** (line 133–158)  
   String → html; ArrayBufferView → bin (octet-stream); object → delegates to `res.json()`

3. **`res.json()` — sets application/json** (line 240–243)  
   Explicitly sets `Content-Type: application/json` if not already present.

4. **`res.set()` — passes through mime.contentType()** (line 672–677)  
   Re-evaluates Content-Type on assignment.

**What was missing from Run B:**
- **`setCharset()` from `lib/utils.js`** — the charset injection logic was partially visible (line 140 references `setCharset`) but its internals were not traced because `utils.js` was out of scope
- **The `content-type` package's role** in charset parsing/formatting — not mentioned
- **Middleware-level Content-Type** (e.g., `express.json()` setting Content-Type for request parsing) — not applicable to response, but the answer didn't clarify this distinction

---

### Comparison

| Dimension | Run A (wide scope) | Run B (narrow scope) |
|---|---|---|
| **Files read** | 5 | 1 |
| **Decision points covered** | 6 | 4 |
| **Charset injection explained** | Yes (full `setCharset` trace) | Partial (call site visible, internals not) |
| **External dependency roles explained** | Yes (`mime-types`, `content-type`) | No (names mentioned, roles not) |
| **Correctness of what was said** | High | High |
| **Completeness** | High | Medium |
| **Conciseness** | Medium | High |
| **Useful for a developer debugging Content-Type issues?** | Yes | Mostly — misses charset edge cases |

---

### What the Experiment Reveals

#### Narrower scope does NOT always produce better results

The common intuition is: "less context = more focused answer." But this experiment shows that for a question that genuinely spans multiple files, narrowing to one file produces a correct but incomplete answer. Run B was not wrong — it was accurate within `lib/response.js` — but it couldn't trace the `setCharset()` path that explains why responses get `charset=utf-8` appended automatically.

#### The right tool is scope matching, not scope reduction

The best prompt is one whose scope matches the actual boundary of the question:
- If the question is about one method → scope to one file
- If the question is about a cross-cutting concern (like Content-Type determination) → scope to the relevant files, not all files

A prompt like `"How does Express set Content-Type? Read lib/response.js and lib/utils.js."` would have produced Run A quality with Run B conciseness.

#### Context window is a resource, not a constraint to minimize

Filling the context window with the right files is better than using fewer files. The constraint is **relevance**, not **quantity**. Run A read 5 files because 5 files were relevant. Run B read 1 file because the prompt said so — not because 1 was the right number.

#### When narrow scope IS better

Narrow scope is strictly better when:
1. You already know which file contains the answer
2. The question is about a single method or class
3. You are debugging a specific error (you have a stack trace pointing to one file)
4. You want to avoid the AI spending tokens on irrelevant context

For exploratory questions — "how does X work across the system?" — wide scope wins.

---

### Practical Rules from This Experiment

| Situation | Recommended scope |
|---|---|
| "How does X work?" (cross-cutting) | Wide — specify all relevant files |
| "What does function Y do?" | Narrow — single file |
| "Why is this error happening?" (stack trace given) | Narrow — file in the trace |
| "Is there a bug in feature Z?" | Wide — Z touches multiple files |
| "How do I use method A?" | Narrow — the file defining A |
| "What calls function B?" | Wide — callers can be anywhere |

---

### Context Management Takeaways

1. **`/clear` between unrelated questions** — clears accumulated context that may bias answers about different subsystems. Use it when switching from "how does routing work?" to "how does view rendering work?"

2. **`/clear` does NOT help for the same question** — clearing context and re-asking the same question with a narrower scope gives less information, not better information (as this experiment showed).

3. **File specification is more precise than `/clear`** — rather than clearing context and hoping the AI reads fewer files, explicitly tell it which files to read: `"Read only lib/response.js and lib/utils.js to answer this question."`

4. **Large context ≠ confused answers** — Claude Code reads files selectively. Providing 5 relevant files does not cause it to produce a 5x longer or more confused answer. It synthesizes across them.

---

*Section 3.2 complete. Cross-reference: exploration log in `docs/exploration-log.md`.*
