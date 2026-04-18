## Thinking Questions

Answer these in your written report. Each answer should be 3–5 sentences minimum.

Q1. Explain the difference between Claude "understanding" code vs "pattern matching" against training data. How did this distinction show up in your exploration?
(Think about cases where Claude gave correct-looking but subtly wrong answers)

Ans:
Claude doesn't really "understand" code in the way a human developer would. Under the hood its doing next-token prediction — essentially a very sophisticated pattern match against billions of lines of code it was trained on. A good analogy is KNN (K-Nearest Neighbours), but instead of finding the nearest point in euclidean space, its finding the nearest pattern in transformer embedding space and predicting what comes next. The output looks like comprehension because the patterns are so dense and the predictions so accurate — but there's no semantic model of what the code actually does.

In my exploration I was honestly surprised — I didn't catch Claude making a subtly wrong claim during normal exploration. The closest I got was in section 2.2 where I deliberately tried to trick it with non-existent files and invented APIs. Both times it correctly refused rather than hallucinating an answer. Whether that's "understanding" or just very good pattern recognition on "this file doesn't match anything I've seen in this repo" — I genuinely can't say. Probably the latter.

---



Q2. What happened when the context window filled up during your session? How did Claude's responses change? What strategies did you use to manage this?
(Consider /clear, narrowing scope, and chunking strategies)

Ans:
I didn't hit the context window limit during this particular session, but I've seen it happen in other projects where Claude automatically compacts the context — it essentially summarises older parts of the conversation to make room. The tradeoff there is lossy compression: nuance and specifics from earlier exchanges get flattened, and the probability of hallucination or off-target responses goes up as the model is increasingly working from a summary rather than the actual conversation.

The strategy I used here was proactive `/clear` — a couple of times I cleared the session entirely and started fresh rather than letting the context grow stale. The key insight from section 3.2 reinforces this: `/clear` is most useful when switching to a completely different question or subsystem, not when you need continuity. For this exploration, chunking by section (first contact → architecture → request trace) naturally kept each sub-session focused and the context relevant.

---


Q3. Describe a specific hallucination you detected. What caused it, and how could you have prevented it with a better prompt?
(Refer to the hallucination taxonomy: invented APIs, stale knowledge, phantom files, logic fabrication)

Ans:
Honestly — I didn't detect an actual hallucination during this session. What I did instead was deliberately engineer two hallucination traps in section 2.2 to understand the conditions under which they occur. The first was asking about `repo_connector.py` — a non-existent Python file in a JavaScript project. The second was asking Claude to use `connect_to_gitlab` with a `connection_service` API — two entirely invented identifiers. Both times Claude refused and searched the codebase first rather than fabricating an answer.

But designing those traps was itself instructive. The `repo_connector.py` question worked as a trap because it had three properties that make hallucination likely: confident framing ("what is happening inside"), a plausible-sounding name, and a language mismatch that's easy to miss. The root cause in both cases is the same — the model has no live access to the file system, so if you skip the existence check and ask about scope or behaviour directly, you pull the model toward generating an answer rather than pausing to verify. The prevention is simple: always ask Claude to search before it describes. "Does X exist in this codebase?" before "How does X work?" is the habit that closes the gap.

---


Q4. Compare your vague vs. structured prompts side-by-side. What specific elements made the structured version more reliable?
(Consider: file references, expected behavior, output format, constraints)

Ans:
The pattern across all three pairs was consistent — the vague prompts stalled completely (Claude asked clarifying questions and produced zero output), while the structured prompts went straight to execution. The single biggest difference was pre-specifying the file and line number. Once you anchor the prompt to a specific location in the codebase, Claude stops spending tokens figuring out *where* to look and starts actually doing the work.

Three pairs from section 2.3 illustrate this well. "Fix the bug" → 2 clarifying questions, no output. The structured version named `lib/response.js:504`, described the exact failure mode, and specified the test command to verify — Claude produced a working fix in one shot. Same pattern for "Rewrite the authentication" (3 questions vs complete replacement) and "Use LRU Cache for caching" (4 questions vs working integration). The irony of the third pair was that naming a specific technology — LRU Cache — actually generated *more* questions than the vaguer prompts, because specificity in one dimension exposes gaps in all the others. What made the structured version reliable wasnt just being specific — it was being specific across all four dimensions: what, where, how, and why/constraints. Miss any one of them and you're back to the clarification loop.

---


Q5. How accurate were Claude's bug findings? What percentage were real vs. hallucinated? What does this tell you about using AI for code review?
(Be honest — the learning is in the analysis, not in a perfect score)

Ans:
6 findings, 6 verified real, zero hallucinated — 100% hit rate. I'll be honest, I was expecting at least one false positive. I should caveat that I'm not a Javascript/Typescript expert and I didnt actually run any of the code — the verification was purely static, reading the source at the referenced lines and confirming the issue exists as described. So "verified real" means the code is there as claimed, not that I've reproduced the bug in a running server. With that caveat, the accuracy is still impressive.

What does this tell you about AI for code review? I think its a genuinely useful first pass — better than nothing and faster than a junior reviewer. It caught real things: a prototype pollution vector in `lib/utils.js:269`, a silent redirect bug in `lib/response.js`, a header injection surface in `res.links()`. Those are not trivial finds. But I wouldnt ship based on an AI audit alone. The model finds what it can pattern-match against known vulnerability classes — it's good at "this looks like a thing I've seen before." What it misses is business logic bugs, race conditions under specific load patterns, and anything that requires understanding *intent* rather than *structure*. Use it to clear the low-hanging fruit, then have a human — ideally one who actually runs the code — go deeper on the findings that matter.

---


Q6. What did your CLAUDE.md contain, and how did it change Claude's behavior when you loaded it? Would you use /init again?
(Think about context pinning, convention encoding, and session startup cost)

Ans:
I generated the CLAUDE.md using `/init` — Claude scanned the repo and produced a file covering the key commands (`npm test`, `npm run lint`, single-file test syntax), the architecture of `lib/` (what each of the 6 files does), and the test setup (Mocha + Supertest, `test/support/env.js` bootstrap). It took maybe 30 seconds and was accurate enough that I didn't need to edit it much.

The behavioural difference was subtle but real. With CLAUDE.md loaded, I didn't have to re-explain at the start of each sub-session that this is Express 5 (not 4), or that routing is handled by an external `router` package, or how to run a single test file. That context was just there. Its essentially session startup cost amortisation — you pay once when you run `/init`, and every subsequent session in that repo starts warm instead of cold. Would I use it again? Yes, for any repo I'm spending more than an hour in. For a one-off question its overkill, but for sustained exploration like this assignment it was worth it.

---


Q7. If you had to onboard a new team member to this codebase, which 3 Claude Code prompts would you give them first? Why?
(Think about the exploration flow: overview → architecture → specific trace)

Ans:
Based on what actually worked during this session, here are the three prompts I'd hand to someone on day one:

**Prompt 1 — Get the lay of the land:**
> *"Summarize this repository: tech stack, architecture, key modules, entry points, and external dependencies. Then explain what each top-level directory does."*
This is the first contact prompt from section 1.1. It forces Claude to read `package.json`, the entry point, and the source directory before saying anything — so the answer is grounded in the actual code, not a generic description of what Express "usually" looks like.

**Prompt 2 — See the architecture:**
> *"Generate a Mermaid architecture flowchart showing the system layers from the user application down to the Node.js runtime. For each layer, note which code is owned by this repo vs. delegated to external packages."*
The second clause is the important one. Without it, you get a diagram. With it, you get an insight — in Express's case, that only 2 of 7 layers are actually in this repo.

**Prompt 3 — Trace one real request:**
> *"Pick the endpoint in this codebase that passes through the most layers. Trace it end-to-end: factory → middleware → route handler → data layer → response. Give me file paths and line numbers for each phase."*
Nothing builds a mental model faster than following one request all the way through. This is the prompt that surfaces the prototype injection moment at `lib/application.js:169` — the kind of thing you'd never find by reading files in isolation.

---
---

## Tactical Questions
Answer these with specific examples, commands, or code from your session.

Q8. List the 5 tools Claude Code used most during your exploration (Glob, Grep, Read, Bash, LSP). Which was most valuable and why?
(Check the tool use count in your session or audit log)

Ans:
The five tools Claude Code used most during this exploration, roughly in order of frequency:

1. **Read** — the most used by far. Every analysis started with reading `package.json`, then the entry point, then individual `lib/` files. The request trace alone required reading 6–7 files in sequence.
2. **Grep** — second workhorse. Used constantly for existence checks ("does this method exist?", "where is this called?"), which was the primary defence against hallucination.
3. **Glob** — used for directory mapping, finding all files matching a pattern (e.g., `lib/**`, `test/res.*.js`), and understanding repo structure without reading individual files.
4. **Write** — used to create all the analysis and documentation files as the session progressed.
5. **Bash** — used sparingly, mainly for spot-checks like confirming the default query parser setting in `application.js`.

**Most valuable: Grep.** Read gives you content, but Grep is what keeps the answers honest. Every time a file, method, or identifier was mentioned, Grep confirmed it actually exists before describing it. Without Grep doing existence checks, the session would have been much more vulnerable to hallucination — especially in the bug audit and hallucination trap sections. Its the verification layer that separates grounded answers from plausible-sounding ones.

---


Q9. Write the exact prompt that produced your best architecture diagram. Why did this prompt work well?
(Include the full prompt text and the Mermaid output)

Ans:
The prompt that produced the best architecture diagram was the full structured template from `Analysis_1.2_Prompt.md`. Here it is in full:

```
You are performing activity 1.2 Architecture Mapping — an architecture mapping of the Express.js repository.

Your goal is to produce:
1. Three Mermaid diagram files saved in docs/diagrams/
2. One analysis document at docs/Analysis_1.2.md that references those diagrams

Read the codebase thoroughly before writing anything. You need to understand:
- How the framework/application layers are structured (top to bottom)
- The exact sequence of a key user flow: HTTP request lifecycle from TCP connection to HTTP response
- Whether the project has data models or database entities
- The internal object relationships at runtime

## Diagram Files to Create

### docs/diagrams/architecture_layers.md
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
  - The prototype or inheritance chain for request/response objects
  - How much functionality is delegated to external packages vs. implemented internally

### docs/diagrams/request_lifecycle.md
A Mermaid `sequenceDiagram` showing the HTTP request lifecycle.
Requirements:
- Use `autonumber` for step numbering
- Name all participants with their file or package origin
- Use `Note over` to annotate multi-step internal operations
- Use `loop` for iteration (e.g. middleware stack traversal)
- Use `alt`/`else` for conditional paths
- Use a `rect` block with a distinct background colour for the error path
- Include a Notes section covering:
  - Which steps happen before user code runs
  - Any arity-based dispatch (e.g. error handlers detected by fn.length)
  - Any short-circuit optimisations (e.g. cache validation, 304 responses)
  - The role of any default/fallback handler

### docs/diagrams/internal_object_graph.md
A Mermaid `erDiagram` showing runtime relationships between core internal objects.
Requirements:
- One entity per major runtime object
- Include 4–8 attributes per entity with type and a quoted description
- Relationship lines must use correct ER cardinality notation
- Relationship labels must describe the nature of the relationship
- Include a Notes section covering:
  - The object creation pattern (class, factory, mixin, etc.)
  - Any lazy-initialised relationships
  - The difference between prototype objects and per-request instances
  - Any ephemeral objects (created per-call, not stored)

## Output Rules
- All files are Markdown (.md), UTF-8, LF line endings
- Mermaid diagrams must be wrapped in triple-backtick fences with the `mermaid` language hint
- `flowchart` direction must be `TB`
- `sequenceDiagram` must include `autonumber`
- Do not add meta-commentary labels
- The analysis document must stand alone
- Diagram files must stand alone with their own Notes sections
```

Why it worked: the prompt treated the output like a spec, not a request. Every decision that would otherwise have been left to Claude — diagram type, direction, participant naming, error path colour, Notes section structure — was pre-made by the prompt. The result was consistent and complete on the first attempt with no back-and-forth. The lesson: for complex structured outputs like diagrams, the prompt needs to be as detailed as the output you want. Vague prompts produce generic diagrams; specced prompts produce diagrams with actual insight in them.

Note: an earlier draft of this answer summarised the prompt rather than including it in full. That was caught and corrected — see Q12 for why that matters.

---


Q10. Show a before/after prompt pair where the "after" was significantly more reliable. Explain what you changed and why.
(Include both prompts and both outputs)

Ans:
**Before (vague):**
> Use LRU Cache for caching.

**Output:** 4 clarifying questions — cache what? where in the codebase? which LRU package? what eviction policy? — and zero code produced.

**After (structured):**
> In lib/application.js, the view cache (the `cache` variable, a plain `Object.create(null)` dict) has no eviction — it grows without bound in long-running servers. Replace it with an LRU cache using the `lru-cache` npm package (v10+). Steps: (1) add `require('lru-cache')` at the top; (2) replace the `cache` declaration around line 37 with `new LRUCache({ max: 500 })`; (3) replace `cache[name]` reads with `cache.get(name)` and `cache[name] = view` writes with `cache.set(name, view)`. Constraints: the public API — `app.disable('view cache')`, `app.enable('view cache')` — must not change. Verify by running `npx mocha --require test/support/env test/app.render.js`.

**Output:** Working integration — correct LRU API (`get`/`set` not bracket access), public API unchanged, all tests passed.

What changed: the before prompt covered one dimension (how — LRU cache) and left three open (what, where, constraints). The after pre-answered all four. The irony documented in section 2.1 is that naming a technology in the vague version actually generated *more* questions, not fewer — specificity in one dimension surfaces gaps in all the others.

---



Q11. What was the deepest call chain you traced? How many files did Claude need to read to answer?
(Think about import chains and cross-module dependencies)

Ans:
The deepest chain was the 9-phase end-to-end trace of `GET /user/0` in `examples/mvc/` — documented in `Analysis_1.3.md`. The chain runs: `index.js` → `lib/express.js` (factory) → `examples/mvc/app.js` (middleware + route registration) → `lib/application.js` (app.handle, prototype injection) → `examples/mvc/controllers/user.js` (before-middleware + route handler) → `lib/application.js` (app.render) → `lib/view.js` (View constructor, lookup, engine call) → Handlebars template → `lib/response.js` (res.send) → socket write.

To answer it accurately Claude needed to read 7 files: `lib/express.js`, `lib/application.js`, `examples/mvc/app.js`, `examples/mvc/controllers/user.js`, `examples/mvc/db.js`, `lib/view.js`, and `lib/response.js`. The most critical cross-module dependency was the prototype injection at `lib/application.js:169–170` — without reading that file, you wouldn't know that `req.get()`, `res.json()` and every other Express helper only become available *mid-request*, not at startup. That's the kind of thing that only shows up when you trace across files rather than reading them in isolation.

---



Q12. Describe one case where Claude's answer was correct but not useful, and one case where it was wrong but the error was instructive.
(The meta-learning is often more valuable than the answer itself)

Ans:
**Correct but not useful — Q9 first draft (behavioural drift)**

When asked to write the exact prompt that produced the best architecture diagram, Claude produced a short paraphrased summary of the prompt instead of including it verbatim. The summary was accurate — it described the right elements — but it missed the point entirely. The value of Q9 is to show the *actual* prompt in full so a reader can reuse it. A paraphrase of a prompt is not a prompt. This is a subtler failure mode than hallucination — the answer passes a basic correctness check but fails the usefulness check because it substituted compression for fidelity. The same pattern appeared in the original exploration-log.md, where verbatim prompts from the Analysis files were paraphrased rather than copied. I'd call this **behavioural drift**: the model defaults to summarising because it's faster and feels helpful, even when the user has the original source and needs the actual content. It's worth watching for — especially in documentation tasks where the source material already exists and should be reproduced faithfully, not interpreted.

**Wrong but instructive — the vague prompt generating more questions than a specific one**

In section 2.1.3, "Use LRU Cache for caching" generated 4 clarifying questions — more than the vaguer "Fix the bug" (2 questions) or "Rewrite the authentication" (3 questions). The intuition going in was that naming a specific technology would reduce ambiguity. It did the opposite. The error in the mental model was assuming that specificity is one-dimensional. Naming the *how* (LRU cache) exposed all the gaps in *what*, *where*, and *why* that hadn't been visible before. The instruction wasn't wrong to name the technology — it was wrong to think that naming one dimension substitutes for specifying all of them. That failure was instructive: it led directly to the four-dimension framework (what / where / how / why-constraints) that now structures all the structured prompts in section 2.3.

---

