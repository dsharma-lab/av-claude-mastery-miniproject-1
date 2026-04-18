# Express.js Repository Analysis

This document is a living analysis of the Express.js source repository.

---

## 1. Code Exploration

### 1.3 Tracing a Request

**Endpoint traced:** `GET /user/0` — Show user profile for user ID 0 ("TJ")
**Example app:** `examples/mvc/` — the built-in MVC reference application

This endpoint was chosen because it passes through every significant layer of the framework: factory wiring, six middleware functions, a `before` middleware that performs async data loading, a route handler, view resolution, and template engine delegation. It touches `lib/express.js`, `lib/application.js`, `lib/response.js`, and `lib/view.js`.

---

#### Phase 0 — App Bootstrap *(startup, not per-request)*

Before any request arrives, `express()` is called and the application is assembled.

| Step | File | Line | What happens |
|---|---|---|---|
| 0.1 | `examples/mvc/index.js` | 13 | `var app = express()` — calls `createApplication()` |
| 0.2 | `lib/express.js` | 36–39 | `createApplication()` — returns a plain function: `app.handle(req, res, next)` |
| 0.3 | `lib/express.js` | 41 | `mixin(app, EventEmitter.prototype, false)` — adds event emitter methods |
| 0.4 | `lib/express.js` | 42 | `mixin(app, proto, false)` — adds all application methods |
| 0.5 | `lib/express.js` | 45–47 | `app.request = Object.create(req, ...)` — per-app req prototype created |
| 0.6 | `lib/express.js` | 50–52 | `app.response = Object.create(res, ...)` — per-app res prototype created |

After step 0.6, `index.js:24–31` extends `app.response` with a custom `message()` method, storing flash messages in the session. This is possible because `app.response` is the per-app prototype — modifying it affects all responses in this app without touching Node's global `ServerResponse`.

---

#### Phase 1 — Middleware Registration *(startup)*

Six middleware layers are registered in order. The router will execute them in this exact sequence for every request.

| Step | File | Line | Middleware |
|---|---|---|---|
| 1.1 | `examples/mvc/index.js` | 34 | Morgan logger — logs method, URL, status, response time |
| 1.2 | `examples/mvc/index.js` | 37 | `express.static` — serves files from `public/` |
| 1.3 | `examples/mvc/index.js` | 40–44 | `express-session` — cookie-backed session management |
| 1.4 | `examples/mvc/index.js` | 47 | `express.urlencoded` — parses `application/x-www-form-urlencoded` bodies |
| 1.5 | `examples/mvc/index.js` | 50 | `method-override` — allows `PUT`/`DELETE` via `?_method=put` |
| 1.6 | `examples/mvc/index.js` | 53–73 | Custom messages middleware — reads `req.session.messages`, writes to `res.locals`, flushes session messages after `next()` |

---

#### Phase 2 — Route Registration via `boot.js` *(startup)*

`index.js:76` calls `require('./lib/boot')(app, ...)` which auto-discovers controllers and registers their routes.

| Step | File | Line | What happens |
|---|---|---|---|
| 2.1 | `examples/mvc/index.js` | 76 | `boot(app, ...)` invoked |
| 2.2 | `examples/mvc/lib/boot.js` | 14 | `fs.readdirSync(dir)` reads `controllers/` directory |
| 2.3 | `examples/mvc/lib/boot.js` | 21 | `var app = express()` — new sub-app created per controller |
| 2.4 | `examples/mvc/lib/boot.js` | 27–28 | Sub-app view engine set to `hbs`; views dir set to `controllers/user/views/` |
| 2.5 | `examples/mvc/lib/boot.js` | 37–40 | `case 'show'` → `method = 'get'`, `url = '/user/:user_id'` |
| 2.6 | `examples/mvc/lib/boot.js` | 67 | `handler = obj.show` → `exports.show` from `controllers/user/index.js` |
| 2.7 | `examples/mvc/lib/boot.js` | 72 | `app.get('/user/:user_id', obj.before, handler)` — route registered on sub-app |
| 2.8 | `examples/mvc/lib/boot.js` | 81 | `parent.use(app)` — sub-app mounted onto main app |

The sub-app pattern (`boot.js:21` + `boot.js:81`) is why the user controller's views resolve from `controllers/user/views/` and not the root `views/` directory — each sub-app carries its own view engine configuration.

---

#### Phase 3 — Request Arrives: `GET /user/0`

Node's `http.Server` receives the TCP connection, creates raw `IncomingMessage` and `ServerResponse` objects, and hands them to Express.

| Step | File | Line | What happens |
|---|---|---|---|
| 3.1 | `lib/application.js` | 152 | `app.handle(req, res, callback)` invoked |
| 3.2 | `lib/application.js` | 154–157 | `finalhandler` created — fallback for unhandled errors and missing routes |
| 3.3 | `lib/application.js` | 160–162 | `X-Powered-By: Express` header set on response |
| 3.4 | `lib/application.js` | 165–166 | `req.res = res` and `res.req = req` — circular references established |
| 3.5 | `lib/application.js` | 169 | `Object.setPrototypeOf(req, this.request)` — Express helpers now available on req |
| 3.6 | `lib/application.js` | 170 | `Object.setPrototypeOf(res, this.response)` — Express helpers now available on res |
| 3.7 | `lib/application.js` | 177 | `this.router.handle(req, res, done)` — handed to the router |

Steps 3.5 and 3.6 are when `req.ip()`, `req.accepts()`, `res.json()`, `res.render()`, and the custom `res.message()` from Phase 0 all become callable. Before these lines, `req` and `res` are plain Node objects.

---

#### Phase 4 — Middleware Chain *(in registration order)*

The router walks `router.stack[]` and calls each matching layer. For `GET /user/0`, all six middleware functions match and pass through.

| Step | Middleware | File:Line | Outcome |
|---|---|---|---|
| 4.1 | Morgan logger | `index.js:34` | Logs `GET /user/0` to stdout → `next()` |
| 4.2 | `express.static` | `index.js:37` | `/user/0` is not a file in `public/` → `next()` |
| 4.3 | `express-session` | `index.js:40` | Reads session cookie; attaches `req.session` → `next()` |
| 4.4 | `express.urlencoded` | `index.js:47` | GET has no body → `next()` |
| 4.5 | `method-override` | `index.js:50` | No `?_method` in query → `next()` |
| 4.6 | Messages middleware | `index.js:53–73` | `res.locals.messages = []`; `res.locals.hasMessages = false` → `next()` |

After step 4.6, `next()` is called at `index.js:69`, control returns to the middleware function which then flushes `req.session.messages = []` at `index.js:72` — this runs *after* the downstream handler has completed.

---

#### Phase 5 — Route Match and `before` Middleware

| Step | File | Line | What happens |
|---|---|---|---|
| 5.1 | Router (external `router` pkg) | — | Matches `GET /user/0` against registered pattern `/user/:user_id` |
| 5.2 | Router | — | Extracts `req.params.user_id = '0'` |
| 5.3 | `examples/mvc/controllers/user/index.js` | 11 | `exports.before(req, res, next)` invoked |
| 5.4 | `examples/mvc/controllers/user/index.js` | 12 | `var id = req.params.user_id` → `'0'` |
| 5.5 | `examples/mvc/controllers/user/index.js` | 15 | `process.nextTick(fn)` — simulates async database I/O |
| 5.6 | `examples/mvc/controllers/user/index.js` | 16 | `req.user = db.users[0]` — loads user from data layer |
| 5.7 | `examples/mvc/db.js` | 14 | Returns `{ name: 'TJ', pets: [pets[0], pets[1], pets[2]], id: 0 }` |
| 5.8 | `examples/mvc/controllers/user/index.js` | 20 | `next()` — advances to `exports.show` |

The `process.nextTick` at step 5.5 is intentional: it demonstrates that Express middleware is asynchronous by design. The router holds execution until `next()` is called, regardless of when that happens in the event loop.

---

#### Phase 6 — Route Handler

| Step | File | Line | What happens |
|---|---|---|---|
| 6.1 | `examples/mvc/controllers/user/index.js` | 32 | `exports.show(req, res, next)` invoked |
| 6.2 | `examples/mvc/controllers/user/index.js` | 33 | `res.render('show', { user: req.user })` called |

---

#### Phase 7 — `res.render` *(lib/response.js)*

| Step | File | Line | What happens |
|---|---|---|---|
| 7.1 | `lib/response.js` | 894 | `res.render('show', { user: req.user })` entry |
| 7.2 | `lib/response.js` | 895 | `var app = this.req.app` — retrieves app via the circular ref set at step 3.4 |
| 7.3 | `lib/response.js` | 908 | `opts._locals = self.locals` — merges `res.locals` from Phase 4.6 into render options |
| 7.4 | `lib/response.js` | 911–914 | Default `done` callback set: `self.send(str)` — will call `res.send` with rendered HTML |
| 7.5 | `lib/response.js` | 917 | `app.render('show', opts, done)` — delegates to application layer |

Step 7.3 is where `messages` and `hasMessages` (set by the messages middleware at Phase 4.6) are silently threaded into the view's template variables — no explicit passing required.

---

#### Phase 8 — View Resolution: `app.render` *(lib/application.js + lib/view.js)*

| Step | File | Line | What happens |
|---|---|---|---|
| 8.1 | `lib/application.js` | 522 | `app.render('show', opts, done)` entry |
| 8.2 | `lib/application.js` | 539–541 | View cache check — disabled in development |
| 8.3 | `lib/application.js` | 550 | `var View = this.get('view')` — retrieves `View` constructor from settings |
| 8.4 | `lib/application.js` | 552–556 | `new View('show', { defaultEngine: 'hbs', root: 'controllers/user/views', engines })` |
| 8.5 | `lib/view.js` | 52 | `View` constructor runs |
| 8.6 | `lib/view.js` | 56 | `this.ext = '.hbs'` — extension resolved from `defaultEngine` |
| 8.7 | `lib/view.js` | 91 | `this.engine = opts.engines['.hbs']` — Handlebars `__express` function retrieved |
| 8.8 | `lib/view.js` | 94 | `this.path = this.lookup('show.hbs')` |
| 8.9 | `lib/view.js` | 104–122 | `lookup()` resolves to `controllers/user/views/show.hbs` |
| 8.10 | `lib/application.js` | 574 | `tryRender(view, renderOptions, done)` |
| 8.11 | `lib/view.js` | 133 | `View.prototype.render(options, callback)` |
| 8.12 | `lib/view.js` | 139 | `this.engine(this.path, options, onRender)` — Handlebars renders `show.hbs` |

A new `View` object is constructed on every `res.render()` call (step 8.4). The filesystem lookup at step 8.9 runs every request in development. In production (`view cache` enabled), the resolved `View` is stored in `app.cache` at `lib/application.js:569` and step 8.4 is skipped on subsequent requests for the same view name.

---

#### Phase 9 — Response Written

| Step | File | Line | What happens |
|---|---|---|---|
| 9.1 | `lib/view.js` | 153–155 | `process.nextTick` fires; `callback(null, htmlString)` called |
| 9.2 | `lib/response.js` | 913 | `self.send(htmlString)` — the default `done` from step 7.4 |
| 9.3 | `lib/response.js` | 125 | `res.send(body)` — sets `Content-Type: text/html; charset=utf-8` |
| 9.4 | `lib/response.js` | 214 | `this.end(chunk, encoding)` — writes bytes to the TCP socket |
| 9.5 | Node.js | — | HTTP 200 response flushed to client |

---

#### Data Layer

`examples/mvc/db.js` — in-memory module, loaded once at startup.

```
db.users[0] = { name: 'TJ', id: 0, pets: [pets[0], pets[1], pets[2]] }
```

Accessed at `controllers/user/index.js:16`. No network I/O — `process.nextTick` at `controllers/user/index.js:15` simulates async latency to demonstrate the middleware async contract.

---

#### Key Observations

- **Prototype injection is the gateway.** Steps 3.5–3.6 (`lib/application.js:169–170`) are the single moment when the raw Node request and response become Express-aware. Every Express helper — including the custom `res.message()` from `index.js:24` — becomes callable only after those two lines run.

- **Sub-app mounting creates view engine isolation.** `boot.js:21` creates a new `express()` per controller, and `boot.js:81` mounts it. Each sub-app carries its own `view engine` and `views` settings, which is why `controllers/user/views/show.hbs` is found correctly rather than searching the root `views/` directory.

- **Async middleware is the norm, not the exception.** The `process.nextTick` at `controllers/user/index.js:15` shows that `next()` can be deferred to any future event loop tick. The entire router pipeline is paused until that call arrives.

- **`res.locals` is the implicit data bus between middleware and views.** No explicit variable passing is needed. The messages middleware writes to `res.locals` at `index.js:57`; `res.render` reads it at `lib/response.js:908`. Middleware and handlers never need to coordinate directly.

- **View cache is the only production optimisation in the render path.** In development, every `res.render()` call constructs a new `View`, re-reads the filesystem, and re-compiles the template (if the engine doesn't cache internally). Setting `app.enable('view cache')` short-circuits step 8.4 at `lib/application.js:544–546`.
