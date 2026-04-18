# Express.js Repository Analysis

This document is a living analysis of the Express.js source repository.

---

## 2. Mental Model Experiments

### 2.1 Break Things Intentionally

This section documents experiments designed to build mental models by deliberately stressing the system — breaking things, observing what fails, and reasoning about why.

---

#### 2.1.1 Fix the Bug

**Exercise:** Observe what happens when an instruction is given without enough context.

---

**Question (user):**

> Lets move to 2.1 now. 2.1.1 is Fix the bug.

---

**Response (AI):**

> Before I start, two quick questions:
>
> 1. **What is section 2?** Section 1 was "Code Exploration" — what's the category name for section 2? (e.g. "Code Modification", "Hands-on Tasks", etc.) This goes in the document heading.
>
> 2. **Which bug?** Do you have a specific bug in mind, or would you like me to find one in the Express.js codebase to use as the subject?

---

**Follow-up (user):**

> Section 2 is Mental Model Experiments. 2.1 Break Prompts Intentionally

---

**Follow-up response (AI):**

> Got it. So the full structure is:
>
> - **Section 2: Mental Model Experiments**
>   - **2.1: Break Things Intentionally**
>     - **2.1.1: Fix the bug**
>
> For 2.1.1 — should I:
>
> **A)** Pick a piece of Express.js internals, intentionally introduce a subtle break, document what breaks and why, then fix it — the full break→observe→fix loop as a learning experiment
>
> **B)** Find a real existing bug or edge case in the codebase, document it, and fix it
>
> Which direction? And do you have a specific part of Express you want to target (e.g. routing, prototype chain, response helpers, view resolution) — or should I pick?

---

**User confirmation:**

> This was the exercise - please record both my question and your response

---

#### What this experiment reveals

The instruction *"2.1.1 is Fix the bug"* is a deliberately underspecified prompt. It contains a verb ("fix"), an object ("the bug"), and no other information. There is no bug identified, no file referenced, and no scope given.

**What the AI did:** Rather than guess, make assumptions, or produce output that might be entirely wrong, the AI asked two targeted clarifying questions — one about missing structural context (section name), one about missing task content (which bug).

**Why this matters for mental model building:**

- Ambiguous instructions reveal what information a task actually requires. "Fix the bug" implicitly assumes shared context (a known bug, a known scope) that didn't exist.
- The AI's clarifying questions surface the *shape* of a well-formed instruction: verb + object + scope + constraints.
- A well-formed version of the same instruction might read: *"In `lib/response.js`, the ETag comparison in `res.send()` does not handle weak ETags correctly. Fix it."*

**Pattern to remember:** When a prompt produces a clarifying question instead of output, the question itself tells you exactly what was missing from the prompt.

---

#### 2.1.2 Rewrite the Authentication

**Exercise:** Observe what happens when a different kind of underspecified instruction is given — one with a clear action verb and a named concept, but no scope, target, or success criteria.

---

**Question (user):**

> 2.1.2 - Rewrite the authentication

---

**Response (AI):**

> A few questions before I proceed:
>
> 1. **Which authentication?** Express.js has no built-in auth — the repo has an `examples/auth/` demo using sessions and password hashing. Is that the target, or something else?
>
> 2. **Rewrite to what?** The current example uses `pbkdf2` + cookie sessions. Should I replace it with a specific mechanism (JWT, OAuth, bcrypt + sessions, Passport.js)?
>
> 3. **What's the goal of the rewrite?** Better security, different architecture, simpler code, or something specific that's broken about the current approach?

---

**User confirmation:**

> Great! again - This was the exercise. Please record the question and your response in section 2.1.2

---

#### What this experiment reveals

The instruction *"Rewrite the authentication"* is a step up in specificity from 2.1.1 — it names a domain ("authentication") and an action ("rewrite"). But it still underspecifies three critical dimensions: **target** (which auth?), **direction** (rewrite to what?), and **motivation** (why rewrite?).

**Comparing 2.1.1 and 2.1.2:**

| Dimension | 2.1.1 — "Fix the bug" | 2.1.2 — "Rewrite the authentication" |
|---|---|---|
| Verb | Fix | Rewrite |
| Object | Bug (unidentified) | Authentication (ambiguous — no built-in auth exists) |
| Scope | None | None |
| Success criteria | None | None |
| Clarifying questions generated | 2 | 3 |

**Why "authentication" is harder than "bug":** A bug implies something is objectively wrong — there is a correct state to restore. A rewrite implies a design choice — there is no single correct answer, and the right approach depends entirely on constraints (security requirements, complexity tolerance, dependencies, audience) that only the user knows.

**Pattern to remember:** The more a task involves design decisions rather than correctness restoration, the more clarifying questions it generates — because design has no single right answer without knowing the constraints.

---

#### 2.1.3 Use LRU Cache for Caching

**Exercise:** Observe what happens when an instruction names both a specific technology and a concept, but still omits the target, location, and configuration.

---

**Question (user):**

> 2.1.3. Use LRU Cache for caching

---

**Response (AI):**

> Before I start, a few questions:
>
> 1. **Cache what exactly?** Express already caches compiled views in `app.cache` — are we caching something different? (HTTP responses, database results from `db.js`, route handler output?)
>
> 2. **Where in the codebase?** The framework itself (`lib/`), the MVC example (`examples/mvc/`), or a new standalone example?
>
> 3. **Which LRU cache?** The `lru-cache` npm package, or a custom implementation?
>
> 4. **What's the eviction policy?** Max entries, max size in bytes, TTL-based expiry — or just default LRU behaviour?

---

**User confirmation:**

> Great. Again - This was the exercise. Please log the question and your response

---

#### What this experiment reveals

The instruction *"Use LRU Cache for caching"* is the most specific of the three so far — it names both a technology (LRU Cache) and a concept (caching). Yet it still generated 4 clarifying questions, one more than 2.1.2.

**Why more specificity generated more questions:**

Naming a technology narrows the *how* but leaves the *what*, *where*, and *how much* completely open. In fact, naming the technology unlocks a new class of questions that a vaguer instruction wouldn't — a vague "add caching" prompt can't yet ask about eviction policy, because no caching mechanism has been chosen. Specificity in one dimension exposes gaps in all the others.

**Pattern comparison across all three experiments:**

| Experiment | Instruction | Named technology | Named target | Questions generated |
|---|---|---|---|---|
| 2.1.1 | Fix the bug | No | No | 2 |
| 2.1.2 | Rewrite the authentication | No | Partially | 3 |
| 2.1.3 | Use LRU Cache for caching | Yes | No | 4 |

**Emerging pattern:** Prompt quality is not just about how much information is provided — it is about whether the *right* dimensions are covered. A prompt can name a specific library and still be underspecified if it omits target, location, and constraints. Specificity in one dimension does not substitute for specificity across all dimensions.

**The four dimensions of a well-formed implementation prompt:**
1. **What** — the thing being built or changed
2. **Where** — the file, module, or layer it applies to
3. **How** — the mechanism, library, or approach
4. **Why / constraints** — success criteria, performance bounds, compatibility requirements

All three prompts in this section provided at most one or two of these four dimensions.

---

### 2.1 Summary — What Happened, What Went Wrong, and Why

| Experiment | What Claude did | What went wrong | Why |
|---|---|---|---|
| **2.1.1** Fix the bug | Asked 2 clarifying questions; produced no output | Task stalled — zero progress on actual work | The prompt contained no locatable subject. "The bug" assumed shared context that didn't exist. Claude could not begin without inventing a bug, which would have been a hallucination. |
| **2.1.2** Rewrite the authentication | Asked 3 clarifying questions; produced no output | Task stalled — and any output would have been wrong by default | "Authentication" doesn't exist as a first-class concept in Express core. A guess (e.g. rewriting `examples/auth/` to JWT) could have modified the wrong target entirely. |
| **2.1.3** Use LRU Cache for caching | Asked 4 clarifying questions; produced no output | Task stalled — and the named technology created new ambiguity, not less | Naming a specific library (LRU cache) resolved the *mechanism* but exposed that target, location, size, and eviction policy were all still unknown. More specificity in one axis revealed more unknowns in others. |

**The common failure mode across all three:** The task produced questions instead of output — not because Claude refused, but because proceeding without answers would have meant guessing at the most important variables. Guessing on scope, target, or constraints in a codebase produces output that looks correct but applies to the wrong thing.
