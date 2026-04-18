# Architecture Layers — Express.js

System architecture flowchart showing the seven distinct layers of the Express.js framework, from user application code down to the Node.js runtime.

## Diagram

```mermaid
flowchart TB
    subgraph USER["Layer 1 · User Application"]
        HANDLERS["Route Handlers\n(req, res) ⟹ response"]
        MW["Custom Middleware\n(req, res, next) ⟹ next()"]
        ERRH["Error Handlers\n(err, req, res, next)"]
    end

    subgraph VIEW["Layer 2 · View / Template"]
        VIEWJS["lib/view.js\nResolves template path\nDelegates to engine"]
        ENGINES["Template Engines\nejs · hbs · pug · any\n(registered via app.engine())"]
    end

    subgraph EXPRESSCORE["Layer 3 · Express Core  ·  lib/"]
        FACTORY["lib/express.js\ncreatApplication()\nFactory + mixin wiring"]
        APP["lib/application.js\nApp Prototype\napp.use() · app.route()\napp.listen() · app.render()\nsettings · engines · cache"]
        UTILS["lib/utils.js\nInternal Utilities\nETag · MIME · QueryParser\nTrustProxy · setCharset"]
    end

    subgraph REQRES["Layer 4 · Request / Response Enhancement  ·  lib/"]
        REQ["lib/request.js\nRequest Prototype\nExtends http.IncomingMessage\nreq.ip() · req.get()\nreq.accepts() · req.is()\nreq.params · req.query"]
        RES["lib/response.js\nResponse Prototype\nExtends http.ServerResponse\nres.send() · res.json()\nres.render() · res.redirect()\nres.cookie() · res.status()"]
    end

    subgraph ROUTING["Layer 5 · Routing & Middleware Pipeline  ·  External"]
        ROUTER["router@2.2.0\nLayer stack traversal\nPath & method matching\nnext() orchestration\nParam handlers"]
        FH["finalhandler\nDefault 404 & 500\nError page generator"]
    end

    subgraph EXTDEPS["Layer 6 · Supporting Dependencies  ·  External"]
        BP["body-parser\nexpress.json()\nexpress.raw()\nexpress.text()\nexpress.urlencoded()"]
        SS["serve-static\nexpress.static()"]
        OTHERS["accepts · type-is · fresh\netag · cookie · cookie-signature\nqs · parseurl · proxy-addr\nsend · mime-types · statuses\ncontent-disposition · http-errors\nencodeurl · escape-html\nmerge-descriptors · on-finished\nonce · range-parser · vary · depd · debug"]
    end

    subgraph NODEJS["Layer 7 · Node.js Runtime"]
        HTTP["node:http\nhttp.Server\nTCP listener"]
        IM["http.IncomingMessage\nRaw request object\n(req base prototype)"]
        SR["http.ServerResponse\nRaw response object\n(res base prototype)"]
        EE["node:events\nEventEmitter\n(mixed into app)"]
    end

    USER -->|"calls res.render()"| VIEW
    USER -->|"registered via app.use() / app.get()"| EXPRESSCORE
    VIEW --> EXPRESSCORE
    EXPRESSCORE -->|"prototype injection\nObject.setPrototypeOf at request time"| REQRES
    EXPRESSCORE -->|"delegates routing to"| ROUTING
    EXPRESSCORE -->|"re-exports as convenience API"| EXTDEPS
    REQRES -->|"extends via prototype chain"| NODEJS
    ROUTING -->|"orchestrated by"| EXPRESSCORE
    EXTDEPS -->|"ultimately writes to"| NODEJS

    classDef userLayer fill:#dbeafe,stroke:#3b82f6,color:#1e3a5f
    classDef expressLayer fill:#dcfce7,stroke:#22c55e,color:#14532d
    classDef externalLayer fill:#fef9c3,stroke:#eab308,color:#713f12
    classDef nodeLayer fill:#f3f4f6,stroke:#6b7280,color:#111827

    class USER,VIEW userLayer
    class EXPRESSCORE,REQRES expressLayer
    class ROUTING,EXTDEPS externalLayer
    class NODEJS nodeLayer
```

## Legend

| Colour | Meaning |
|---|---|
| Blue | User-authored code — written by the application developer |
| Green | Express core source (`lib/`) — published to npm |
| Yellow | External npm packages — dependencies Express delegates to |
| Grey | Node.js built-in runtime — not user or framework code |

## Notes

- **Only Layers 3 and 4 are published to npm.** Layers 1–2 are user code; Layers 5–7 are either external packages or Node.js itself.
- **Prototype injection happens at request time**, not at startup. When a request arrives, `app.handle()` calls `Object.setPrototypeOf(req, app.request)` and `Object.setPrototypeOf(res, app.response)` — this is when Express helpers become available on `req` and `res`.
- **The prototype chain for `req`:** raw Node `IncomingMessage` instance → `app.request` (lib/request.js) → `http.IncomingMessage.prototype`.
- **The Router (Layer 5) is lazy.** It is not instantiated at `express()` call time — it is created on first access (first `app.use()` or route registration), saving memory for apps that may mount Express as sub-middleware.
- **Express is a thin orchestration layer.** The framework itself contains ~6 files; the majority of functionality lives in focused external packages it coordinates.
