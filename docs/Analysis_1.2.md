# Express.js Repository Analysis

This document is a living analysis of the Express.js source repository.

---

## 1. Code Exploration

### 1.2 Architecture Mapping

This section maps the architecture of Express.js through four views: a layered system diagram, a request lifecycle trace, an entity-relationship assessment, and an internal object graph. Together these give a complete structural picture of how the framework is composed and how it behaves at runtime.

---

#### 1.2.1 System Architecture Flowchart

Express.js is composed of seven distinct layers, from user application code at the top down to the Node.js runtime at the bottom. What makes Express unusual is how thin its own footprint is: only Layers 3 and 4 (the Express core `lib/` files) are what the framework actually publishes to npm. Layer 5 (routing and middleware orchestration) is entirely delegated to the external `router` package, and Layer 6 (body parsing, static files, caching, cookies, and more) is a collection of focused external packages that Express re-exports as a convenience API. Express itself is primarily an orchestration and prototype-wiring layer.

> See: [diagrams/architecture_layers.md](diagrams/architecture_layers.md)

**Key observations:**

- **7 layers, 2 published.** Only Layers 3 and 4 (`lib/`) ship to npm consumers. The framework's public surface is small; most functionality lives in coordinated external packages.
- **No routing logic in Express core.** The entire middleware pipeline, route matching, and `next()` mechanism lives in the external `router@2.2.0` package. Express wires it in but does not implement it.
- **Prototype injection is per-request, not at startup.** Layer 4 helpers (`req.ip()`, `res.json()`, etc.) are not attached at app creation. They become available when `Object.setPrototypeOf(req, app.request)` runs inside `app.handle()` — once per incoming request.
- **Each Express app has its own req/res prototypes.** This allows multiple Express apps in the same process to extend `req` and `res` independently, without global mutation of Node's built-in prototypes.

---

#### 1.2.2 Request Lifecycle Sequence Diagram

The sequence diagram traces a single HTTP GET request from TCP connection through to the HTTP response, including both the happy path and the error path. Every step that happens before user code runs is made explicit — this is important for debugging, because middleware failures and prototype issues occur in the setup phase, before any route handler is invoked.

> See: [diagrams/request_lifecycle.md](diagrams/request_lifecycle.md)

**Key observations:**

- **5 setup steps before user code.** `app.handle()` runs a fixed sequence on every request: finalhandler creation, X-Powered-By header, circular references (`req.res` / `res.req`), prototype injection, and `res.locals` initialisation. Any unhandled exception in this phase bypasses all user middleware.
- **Error handling is arity-based.** The Router distinguishes error handlers from regular middleware by inspecting `fn.length`. A function with exactly 4 declared parameters is an error handler and is skipped during normal flow. This is a convention, not a type annotation — removing a parameter from an error handler will silently break it.
- **Responses can short-circuit at the ETag check.** If `req.fresh` returns true (client's cached ETag matches), `res.send()` sends HTTP 304 with no body, skipping serialisation and write entirely.
- **`finalhandler` is always the last safety net.** It is created at the start of every request and is invoked if no middleware sends a response. In development it includes a stack trace; in production it returns a minimal plain-text body.

---

#### 1.2.3 Entity-Relationship Diagram

**Not applicable.** Express.js is a stateless HTTP middleware framework. It has no database integration, no ORM, and no persistent data models. All application state lives in user code, not in the framework. There are no entities with relationships to model in the traditional ER sense.

For repositories that do include data models (e.g., a REST API built on Express with a database layer), this section would contain an `erDiagram` Mermaid block mapping entities, their attributes, and cardinality relationships.

---

#### 1.2.4 Internal Object Graph

While Express has no data models, it does have a well-defined internal object graph — the runtime relationships between the objects that make up a running Express application. This diagram maps those relationships using ER notation, making it possible to reason about ownership, cardinality, and the lifetime of each object.

> See: [diagrams/internal_object_graph.md](diagrams/internal_object_graph.md)

**Key observations:**

- **Two-level Layer nesting.** The `Router` holds a top-level `stack[]` of `Layer` objects. Each `Layer` that represents a route wraps a `Route` object, which has its own inner `stack[]` of `Layer` objects — one per handler or middleware scoped to that route. `app.use()` adds a layer to the router stack; `app.get()` adds a layer that wraps a route that adds a layer. This two-level structure is why route-scoped middleware is isolated from global middleware.
- **`Router` is lazily owned.** `APPLICATION` declares the router via `Object.defineProperty` with a getter. The actual `Router` instance is not created until the getter is first accessed — typically the first `app.use()` or route call. An Express app with no routes has no Router object.
- **`REQUEST_PROTO` and `RESPONSE_PROTO` are prototypes, not per-request instances.** They are created once when `express()` is called and set as the prototype of each incoming Node request/response pair via `Object.setPrototypeOf()`. Individual `req` and `res` instances inherit Express methods through the prototype chain rather than having them copied.
- **`VIEW` is ephemeral.** A new `View` object is constructed on every `res.render()` call. It is not persisted on `APPLICATION`. The compiled template output, however, may be cached in `APPLICATION.cache` depending on the `view cache` setting (on by default in production).
