# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## About

This is the **Express.js** source repository — a fast, minimalist Node.js web framework. Node.js >= 18 is required. Current version: **5.2.1** (Express 5 — note breaking changes from v4, including async error propagation and dropped `res.json` JSONP).

`examples/` contains runnable reference apps (auth, sessions, MVC, content negotiation, etc.) — not part of the published package but useful for understanding patterns.

## Commands

```bash
npm install          # Install dependencies
npm test             # Run full test suite (mocha)
npm run test-cov     # Run tests with HTML coverage report
npm run test-ci      # Run tests with lcov coverage (used in CI)
npm run test-tap     # Run tests with TAP reporter
npm run lint         # Lint with ESLint
npm run lint:fix     # Auto-fix lint issues
```

**Running a single test file** (test files are in `test/`, acceptance tests in `test/acceptance/`):
```bash
npx mocha --require test/support/env test/app.js
```

**Running tests matching a pattern:**
```bash
npx mocha --require test/support/env test/app.js --grep "pattern"
```

Test files mirror the API surface: `test/req.*.js` for request helpers, `test/res.*.js` for response helpers, `test/app.*.js` for application-level behavior, `test/Router.js` / `test/Route.js` for routing.

## Architecture

All core code lives in `lib/`:

- **`index.js`** — Entry point; exports the `createApplication` factory.
- **`express.js`** — Constructs the app function, mixes in EventEmitter and application prototypes, attaches `req`/`res` prototypes, and re-exports built-in middleware (`json`, `raw`, `static`, `text`, `urlencoded`) and constructors (`Route`, `Router`).
- **`application.js`** — Application prototype: settings/engine registry, lazy router initialization, `app.use()`, `app.listen()`, `app.render()`, and HTTP method routing methods.
- **`request.js`** — Extends Node's `http.IncomingMessage` with Express helpers (`req.get()`, `req.ip()`, `req.accepts()`, content negotiation, etc.).
- **`response.js`** — Extends Node's `http.ServerResponse` with Express helpers (`res.send()`, `res.json()`, `res.render()`, `res.redirect()`, `res.cookie()`, etc.).
- **`router/`** — Routing layer (provided by the external `router` package); handles route matching, middleware chains, and `next()`.
- **`view.js`** — Template engine integration: resolves view files by name, delegates rendering to the registered engine.
- **`utils.js`** — Internal utilities: ETag generation, MIME type normalization, trust-proxy compilation, query string parsing.

**Key architectural pattern:** `express()` returns a plain function that is also an EventEmitter and carries the application prototype. The `req`/`res` objects in each request are created with their prototypes set to `app.request`/`app.response`, which themselves inherit from Node's core `IncomingMessage`/`ServerResponse`. This allows per-app prototype extension without global mutation.

## Tests

Tests use **Mocha** + **Supertest** (HTTP assertions) + Node's built-in `assert`. Test files are in `test/` with acceptance tests in `test/acceptance/`. `test/support/env.js` sets `NODE_ENV=test` and is required by all test runs.
