# Request Lifecycle — Express.js

Sequence diagram tracing the complete path of an HTTP request through Express, from TCP connection to response. Includes the happy path and the error path.

## Diagram

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant N as NodeServer
    participant A as AppHandle
    participant R as Router
    participant L as LayerRoute
    participant H as RouteHandler
    participant FH as FinalHandler

    C->>N: HTTP GET /users/123
    N->>N: Create request and response objects
    N->>A: Invoke app

    Note over A: Setup runs before any user code<br/>1 Create finalhandler fallback<br/>2 Set X-Powered-By header<br/>3 Link req and res with circular refs<br/>4 Inject Express prototype into req and res<br/>5 Init res locals

    A->>R: Delegate to router

    loop Each layer in router stack
        R->>L: Test path match
        L->>H: Invoke matched handler
    end

    Note over H: User route handler executes

    H->>A: Call res json with payload

    Note over A: res send pipeline<br/>1 Detect body type - JSON object<br/>2 Stringify and set Content-Type<br/>3 Set Content-Length<br/>4 Generate ETag if enabled<br/>5 If cache fresh - respond 304<br/>6 Strip body for HEAD requests<br/>7 Write body via res end

    A->>N: Write serialised response body
    N->>C: HTTP 200 OK

    Note over C,FH: Error Path

    H->>R: next called with error
    Note over R: Switch to error-handler mode<br/>Skip layers where fn length != 4<br/>Only invoke 4-param error handlers

    alt Error handler registered
        R->>H: Invoke error handler
        H->>N: Send error response
        N->>C: HTTP 4xx or 5xx
    else No error handler registered
        R->>FH: Pass error to done callback
        Note over FH: Generate HTML error page<br/>Stack trace in development<br/>Log error via logerror
        FH->>N: Write 500 HTML response
        N->>C: HTTP 500
    end
```

## Notes

- **`autonumber`** — Steps are numbered automatically. References to step numbers in analysis (e.g. "Step 4 is where Express helpers become available") map directly to this diagram.
- **Prototype injection (Step 4)** — `Object.setPrototypeOf(req, app.request)` is the moment Express helpers (`req.ip()`, `req.accepts()`, etc.) become callable on the raw Node request. This happens per-request, not at startup.
- **Arity-based error detection** — The Router distinguishes error handlers from regular middleware by checking `fn.length` (the number of declared parameters). A function with 4 parameters `(err, req, res, next)` is treated as an error handler and skipped during normal flow; called only when `next(err)` is invoked.
- **ETag + `req.fresh` (Step 6 of res.send)** — If the client sends an `If-None-Match` header matching the generated ETag, Express short-circuits and responds with HTTP 304 Not Modified with no body, saving bandwidth.
- **`finalhandler`** — Always present as the last safety net (`done` in `app.handle()`). It is never visible in normal application flow but ensures the connection is always closed even if no middleware handles the request.
- **Circular references** — `req.res` and `res.req` (Step 3 of setup) allow middleware to access the paired object. This is set once per request in `app.handle()`, before the router is invoked.
