# Internal Object Graph — Express.js

ER-style diagram showing the relationships between Express's core internal objects: Application, Router, Route, Layer, Request prototype, Response prototype, and View.

## Diagram

```mermaid
erDiagram
    APPLICATION {
        object  cache       "Template view cache (name → compiled output)"
        object  engines     "Registered engines (ext → render function)"
        object  settings    "Configuration store (env, etag, trust proxy, etc)"
        object  locals      "Template variables shared across all views"
        string  mountpath   "Path this app is mounted at (e.g. /api)"
        ref     parent      "Parent Application if mounted as sub-app"
    }

    ROUTER {
        array   stack           "Ordered Layer array — middleware and routes"
        object  _params         "Param handler callbacks (router.param())"
        bool    caseSensitive   "Inherited from app settings"
        bool    strict          "Inherited from app settings"
    }

    ROUTE {
        string  path    "URL pattern (e.g. /users/:id)"
        array   stack   "Layer array scoped to this route"
        object  methods "HTTP methods that have handlers (e.g. {get:true})"
    }

    LAYER {
        string      name    "Handler function name (for debug/stack traces)"
        string      path    "Registered path pattern"
        regexp      regexp  "Compiled regex for path matching"
        array       keys    "Extracted param names (e.g. [id, name])"
        function    handle  "The middleware or handler function"
        int         arity   "fn.length: 3 = middleware, 4 = error handler"
    }

    REQUEST_PROTO {
        string  url     "Original request URL (from Node)"
        string  method  "HTTP method: GET, POST, etc (from Node)"
        object  headers "Raw request headers (from Node)"
        object  params  "Route parameters extracted by Router"
        object  query   "Parsed query string (via qs)"
        object  body    "Parsed body — only present if body-parser used"
        ref     res     "Circular reference to Response (set per-request)"
        ref     app     "Reference back to Application instance"
    }

    RESPONSE_PROTO {
        int     statusCode      "HTTP status code (default 200)"
        object  locals          "Per-response template variables"
        bool    headersSent     "True once headers flushed (Node native)"
        ref     req             "Circular reference to Request (set per-request)"
        ref     app             "Reference back to Application instance"
    }

    VIEW {
        string      name    "View name as passed to res.render()"
        string      ext     "Resolved file extension (e.g. .ejs)"
        string      path    "Absolute file path on disk"
        function    engine  "Render function looked up from app.engines"
        string      root    "Root views directory from app settings"
    }

    APPLICATION ||--|| ROUTER        : "owns — lazy initialised on first route"
    APPLICATION ||--|| REQUEST_PROTO : "defines prototype for all req in this app"
    APPLICATION ||--|| RESPONSE_PROTO: "defines prototype for all res in this app"
    APPLICATION ||--o{ VIEW          : "creates ephemerally via app.render()"
    ROUTER      ||--o{ LAYER         : "stack[] — ordered middleware and routes"
    LAYER       ||--o| ROUTE         : "wraps (route layers only)"
    ROUTE       ||--o{ LAYER         : "stack[] — per-route middleware chain"
    REQUEST_PROTO  }|--|| RESPONSE_PROTO : "req.res — circular ref (per request)"
    RESPONSE_PROTO }|--|| REQUEST_PROTO  : "res.req — circular ref (per request)"
```

## Notes

- **`APPLICATION` is simultaneously a function and an object.** `express()` returns a plain function (`app(req, res, next)`) with EventEmitter methods and application prototype methods mixed in via `merge-descriptors`. There is no class — it is a prototype mixin pattern.

- **Two-level `LAYER` nesting.** The `ROUTER` has a top-level `stack[]` of `LAYER` objects representing all middleware and route registrations. Each `LAYER` that wraps a `ROUTE` then has its own inner `stack[]` of `LAYER` objects — one per handler or middleware scoped to that route. This is why `app.use()` and `app.get()` feel similar but have different scoping.

- **`LAYER.arity` drives error handling.** Express inspects `fn.length` (the number of declared function parameters) to decide whether a layer is an error handler. Functions with `length === 4` are only called when `next(err)` passes an error; all others are skipped in error mode. This is a design convention, not a type system.

- **`REQUEST_PROTO` and `RESPONSE_PROTO` are prototypes, not instances.** They are created once per `APPLICATION` in `lib/express.js` and set as the prototype of incoming Node `IncomingMessage` / `ServerResponse` objects via `Object.setPrototypeOf()` in `app.handle()`. Each request gets its own instance, inheriting Express helpers through the prototype chain.

- **`VIEW` is ephemeral.** A new `View` instance (`lib/view.js`) is created on every `res.render()` call — it is not cached on the `APPLICATION`. However, the *compiled template output* may be cached in `APPLICATION.cache` depending on the `view cache` setting (enabled by default in production).

- **`ROUTER` is lazy.** The `APPLICATION` declares a getter for `this.router` using `Object.defineProperty`. The actual `Router` instance is not created until the getter is first accessed — typically on the first `app.use()` or route registration call.
