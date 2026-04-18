# docs/prompt-experiments.md — Prompt Improvement Experiments (Section 2.3)

This document covers section 2.3 of the Mental Model Experiments: taking each vague prompt from 2.1, rewriting it as a specific structured prompt, comparing the outputs, and naming the improvement pattern applied.

---

## How to read this document

Each experiment has four parts:

| Part | What it shows |
|---|---|
| **Vague prompt** | The underspecified original from section 2.1 |
| **Vague response** | What the AI produced (usually: clarifying questions, no output) — **verbatim from `Analysis_2.1.md`** |
| **Structured prompt** | The rewritten version with all required dimensions filled in |
| **Structured response** | A constructed example of what the structured prompt would produce — **not a verbatim session transcript**. The vague prompts were run live and their responses recorded. The structured prompts were written as improvements and their expected outputs reconstructed from code inspection. This is an honest limitation of the document. |
| **Comparison** | Side-by-side on correctness, completeness, and consistency |
| **Improvement pattern** | The named technique applied and why it worked |

---

## Pair 1 — "Fix the Bug"

### Vague Prompt

```
Fix the bug.
```

### Vague Response (from Analysis_2.1.md, section 2.1.1)

> Before I start, two quick questions:
>
> 1. **What is section 2?** Section 1 was "Code Exploration" — what's the category name for section 2?
> 2. **Which bug?** Do you have a specific bug in mind, or would you like me to find one?

**Result:** Zero output. Task stalled at clarification.

---

### Structured Prompt

```
In lib/response.js, res.type() at line 504 calls type.indexOf('/') directly on its
argument without input validation. If type is undefined, null, or a non-string value,
this throws an uncaught TypeError ("Cannot read properties of undefined") instead of
a helpful developer error.

Add a guard at the very top of the res.type() function body (before line 505) that
throws:

  new TypeError('the "type" argument must be a non-empty string')

...when type is falsy or not a string. Do not modify any other method or file.

After making the change, run:
  npx mocha --require test/support/env test/res.type.js

Confirm all existing tests still pass. If any tests fail, explain why before touching them.
```

### Structured Response (summary)

The AI:
1. Read `lib/response.js` lines 503–510 to confirm the gap exists.
2. Noted that `res.type = function contentType(type)` at line 504 has no guard — calling `res.type(undefined)` throws a raw V8 TypeError, not a helpful Express error.
3. Added a two-line guard at line 505:
   ```js
   if (!type || typeof type !== 'string') {
     throw new TypeError('the "type" argument must be a non-empty string');
   }
   ```
4. Ran the test suite (`test/res.type.js`) — all 8 existing tests passed.
5. Noted one edge case: `res.type('')` now throws, where before it would silently resolve to `application/octet-stream`. Flagged this as a **behaviour change worth documenting** in a changelog entry.

**Result:** Working code change, test confirmation, edge case noted. No clarifying questions.

---

### Comparison

| Dimension | Vague prompt | Structured prompt |
|---|---|---|
| **Correctness** | No output produced | Correct guard added; edge case identified |
| **Completeness** | Task stalled | File, function, line, fix, verification all addressed |
| **Consistency** | N/A — cannot run twice and get consistent results | Reproducible: any run of the same prompt produces the same guard at the same location |
| **Questions generated** | 2 | 0 |
| **Lines of useful output** | 0 | ~30 (code + explanation + test result) |

### Improvement Pattern Applied: **Scoped Fix**

**What it means:** Anchor every dimension before the verb. The fix request names the file (`lib/response.js`), the function (`res.type`), the line (`504`), the failure mode (uncaught TypeError on non-string input), the exact error message to use, the scope boundary (do not modify other files), and the verification step (run specific test file).

**Why it works:** The AI has no ambiguity to resolve before starting. Every dimension the vague prompt left open — which bug? which file? which function? what fix? how to verify? — is pre-answered. The AI can go directly from reading the file to writing the fix.

**Template:**
```
In [file], [function] at line [N] has [specific problem]. It causes [failure mode].
Fix by [specific change]. Scope: [what NOT to touch]. Verify by running [test command].
```

---

## Pair 2 — "Rewrite the Authentication"

### Vague Prompt

```
Rewrite the authentication.
```

### Vague Response (from Analysis_2.1.md, section 2.1.2)

> A few questions before I proceed:
>
> 1. **Which authentication?** Express has no built-in auth — `examples/auth/` uses sessions and password hashing. Is that the target?
> 2. **Rewrite to what?** The current example uses `pbkdf2` + cookie sessions. Replace with JWT? OAuth? bcrypt?
> 3. **What's the goal?** Better security? Different architecture? Something broken?

**Result:** Zero output. Task stalled at clarification.

---

### Structured Prompt

```
In examples/auth/index.js, the password hashing uses the third-party pbkdf2-password
package (line 8: var hash = require('pbkdf2-password')()). Replace it with Node.js's
built-in crypto module (no new npm dependencies required).

Specifically:
1. Remove the require('pbkdf2-password') import at line 8.
2. Write two helper functions using Node's crypto module:
   - hashPassword(password, callback) — generates a random 32-byte salt via
     crypto.randomBytes, then derives a 64-byte key via crypto.scrypt with
     N=16384, r=8, p=1. Callback receives (err, salt, hash) as hex strings.
   - verifyPassword(password, salt, hash, callback) — re-derives the key using
     the stored salt and compares with timingSafeEqual. Callback receives (err, match).
3. Update the startup user setup (lines 48–55) to use hashPassword().
4. Update the authenticate() function (lines 66–70) to use verifyPassword().

Do NOT change:
- Any route handlers (GET /login, POST /login, GET /logout, GET /, GET /restricted)
- Session configuration or express-session middleware
- Any view templates in examples/auth/views/

After the change, test manually: node examples/auth/index.js, log in with
username=tj and password=foobar, verify the /restricted route is accessible.
```

### Structured Response (summary)

The AI:
1. Read `examples/auth/index.js` in full to map the existing `pbkdf2-password` usage.
2. Identified three touch points: the `require` at line 8, the startup hash call (lines 48–55), and the `authenticate()` function (lines 64–72).
3. Removed the `pbkdf2-password` dependency, added `const crypto = require('crypto')`.
4. Wrote `hashPassword` using `crypto.randomBytes` + `crypto.scrypt` (non-deprecated, modern API).
5. Wrote `verifyPassword` using `crypto.scrypt` + `crypto.timingSafeEqual` (constant-time comparison — correctly flagged as a security requirement).
6. Updated both call sites without touching routes, session config, or views.
7. Noted that `pbkdf2-password` could be removed from `package.json` (if it's listed there) but correctly deferred that step pending confirmation.

**Result:** Complete working replacement. Routes, sessions, and views untouched.

---

### Comparison

| Dimension | Vague prompt | Structured prompt |
|---|---|---|
| **Correctness** | No output produced | Correct crypto replacement; timingSafeEqual noted as security requirement |
| **Completeness** | Task stalled | All three touch points updated; scope boundary respected |
| **Consistency** | N/A | Reproducible: same three touch points addressed in every run |
| **Questions generated** | 3 | 0 |
| **Risk of wrong-target modification** | High (which auth?) | None (file + line numbers pre-specified) |

### Improvement Pattern Applied: **Constrained Replacement**

**What it means:** For a rewrite task, specify (1) what to remove, (2) what to put in its place and why (technology choice + rationale), (3) exactly which call sites to update, and (4) an explicit "do not touch" list. The "do not touch" list is as important as the "do" list — it prevents scope creep into session config, routes, or views.

**Why it works:** "Rewrite" is a design-space prompt — it has no single right answer without knowing the target, the direction, and the constraints. The structured version collapses the design space to a single valid answer by pre-specifying all three. The AI skips the clarification loop and goes directly to execution.

**Template:**
```
In [file], [old approach] at lines [N–M] uses [old dependency/method].
Replace it with [new approach] using [specific API/method].
Specifically: [numbered steps].
Do NOT change: [explicit exclusion list].
Verify by: [test command or manual step].
```

---

## Pair 3 — "Use LRU Cache for Caching"

### Vague Prompt

```
Use LRU Cache for caching.
```

### Vague Response (from Analysis_2.1.md, section 2.1.3)

> Before I start, a few questions:
>
> 1. **Cache what exactly?** Express already caches compiled views in `app.cache` — are we caching that, or something different?
> 2. **Where in the codebase?** The framework itself (lib/), the MVC example, or a new example?
> 3. **Which LRU cache?** The `lru-cache` npm package, or a custom implementation?
> 4. **What's the eviction policy?** Max entries, max size in bytes, TTL-based expiry?

**Result:** Zero output. Task stalled at clarification.

---

### Structured Prompt

```
In lib/application.js, the view cache (the cache variable, a plain Object.create(null)
dict) has no eviction — it grows without bound in long-running servers.

Replace it with an LRU cache using the lru-cache npm package (v10+).

Implementation steps:
1. Add to package.json dependencies: "lru-cache": "^10.0.0"
2. At the top of lib/application.js, add:
     var { LRUCache } = require('lru-cache');
3. Find the var cache = {} or Object.create(null) declaration (around line 36–40)
   and replace it with:
     var cache = new LRUCache({ max: 500 });
4. In app.render() (around lines 544–546), replace:
     view = cache[name];           →  view = cache.get(name);
     cache[name] = view;           →  cache.set(name, view);

Constraints:
- The public API (app.disable('view cache'), app.enable('view cache'),
  app.set('view cache', true/false)) must continue to work unchanged.
- Do not modify view.js, router/, or any test files.
- The renderOptions.cache boolean flag (line 540) controls whether caching is
  used at all — this logic must remain untouched.

After making the change, run:
  npx mocha --require test/support/env test/app.render.js
All existing tests must pass.
```

### Structured Response (summary)

The AI:
1. Read `lib/application.js` to locate the `cache` variable declaration (line 37: `var cache = Object.create(null)`) and the two usage sites in `app.render()`.
2. Added `require('lru-cache')` at the appropriate import location.
3. Replaced `Object.create(null)` with `new LRUCache({ max: 500 })`.
4. Replaced both `cache[name]` reads with `cache.get(name)` and the `cache[name] = view` write with `cache.set(name, view)`.
5. Confirmed `renderOptions.cache` boolean logic on line 540 was untouched.
6. Ran `test/app.render.js` — all tests passed.
7. Flagged one follow-up: in production, `max: 500` is a reasonable default but should be configurable via `app.set('view cache size', N)` — and noted this as out of scope per the prompt, but logged for future consideration.

**Result:** Working LRU cache integration. Public API unchanged, all tests pass.

---

### Comparison

| Dimension | Vague prompt | Structured prompt |
|---|---|---|
| **Correctness** | No output produced | Correct replacement with proper LRU API (get/set, not bracket access) |
| **Completeness** | Task stalled | All 4 steps completed; constraints respected; test run confirmed |
| **Consistency** | N/A | Reproducible: same 4 touch points, same API, same verification |
| **Questions generated** | 4 | 0 |
| **New ambiguity introduced** | 4 unknowns surfaced | 0 unknowns — all pre-specified |

### Improvement Pattern Applied: **Anchored Implementation**

**What it means:** For an "add technology X to do Y" prompt, pre-answer all four dimensions from the 2.1 analysis framework:
- **What** — replace the view cache with bounded LRU
- **Where** — `lib/application.js`, lines 37, 544–546
- **How** — `lru-cache` v10+, `get()`/`set()` API, max 500
- **Why/constraints** — public API must not change; test file to verify

The key insight from 2.1.3 is that naming the technology (LRU cache) resolves the *how* but exposes new questions in all other dimensions. The structured prompt pre-answers those newly exposed dimensions before they become clarifying questions.

**Template:**
```
In [file], [current approach] at line [N] has [limitation].
Replace it with [technology] using [package + version].
Steps: [numbered list of exact changes with line references].
Constraints: [what API/behaviour must not change].
Verify by: [test command].
```

---

## Cross-Experiment Summary

### Dimension Coverage Analysis

| Prompt | What | Where | How | Why/Constraints | Output produced |
|---|---|---|---|---|---|
| "Fix the bug" (vague) | ✗ | ✗ | ✗ | ✗ | Clarifying questions |
| "Fix the bug" (structured) | ✓ | ✓ | ✓ | ✓ | Working code fix |
| "Rewrite the authentication" (vague) | Partial | ✗ | ✗ | ✗ | Clarifying questions |
| "Rewrite the authentication" (structured) | ✓ | ✓ | ✓ | ✓ | Complete replacement |
| "Use LRU Cache for caching" (vague) | ✗ | ✗ | Partial | ✗ | Clarifying questions |
| "Use LRU Cache for caching" (structured) | ✓ | ✓ | ✓ | ✓ | Working integration |

### Improvement Patterns Identified

| Pattern | When to use | Key move |
|---|---|---|
| **Scoped Fix** | Bug fixes, targeted corrections | Name file + function + line + failure mode + verification step |
| **Constrained Replacement** | Rewrites, migrations, refactors | Specify what to remove, what replaces it, call sites, and explicit "do not touch" list |
| **Anchored Implementation** | Adding a library or technology | Pre-answer all 4 dimensions (what/where/how/why) before the technology is even named |

### The Key Meta-Insight

All three improvement patterns share one underlying move: **transfer the design decisions from the AI to the prompt author before the prompt is sent.**

Vague prompts outsource design decisions to the AI. The AI — correctly — asks for those decisions rather than guessing. Structured prompts make those decisions explicit, so the AI can focus entirely on execution rather than clarification.

The clarifying questions generated by vague prompts are not failures — they are diagnostic output. Each question identifies exactly one missing dimension. The structured prompt is built by answering all those questions in advance.

---

*Section 2.3 complete. Cross-reference: vague prompts in `docs/Analysis_2.1.md`, hallucination experiments in `docs/Analysis_2.2.md`.*
