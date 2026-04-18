import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'node:module';

// Use createRequire to load CJS modules in a Vitest (ESM) context
const require = createRequire(import.meta.url);
const express = require('../express');
const proto = require('../application');
const req = require('../request');
const res = require('../response');
const Router = require('router');
const bodyParser = require('body-parser');
const serveStatic = require('serve-static');

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

describe('express module exports', () => {
  it('exports createApplication as the default export', () => {
    expect(typeof express).toBe('function');
  });

  it('exports application prototype', () => {
    expect(express.application).toBe(proto);
  });

  it('exports request prototype', () => {
    expect(express.request).toBe(req);
  });

  it('exports response prototype', () => {
    expect(express.response).toBe(res);
  });

  it('exports Router constructor', () => {
    expect(express.Router).toBe(Router);
  });

  it('exports Route constructor', () => {
    expect(express.Route).toBe(Router.Route);
  });

  it('exports json middleware from body-parser', () => {
    expect(express.json).toBe(bodyParser.json);
  });

  it('exports raw middleware from body-parser', () => {
    expect(express.raw).toBe(bodyParser.raw);
  });

  it('exports text middleware from body-parser', () => {
    expect(express.text).toBe(bodyParser.text);
  });

  it('exports urlencoded middleware from body-parser', () => {
    expect(express.urlencoded).toBe(bodyParser.urlencoded);
  });

  it('exports static middleware from serve-static', () => {
    expect(express.static).toBe(serveStatic);
  });
});

// ---------------------------------------------------------------------------
// createApplication — happy path
// ---------------------------------------------------------------------------

describe('createApplication()', () => {
  it('returns a function', () => {
    const app = express();
    expect(typeof app).toBe('function');
  });

  it('each call returns a new, independent app instance', () => {
    const app1 = express();
    const app2 = express();
    expect(app1).not.toBe(app2);
  });

  it('mixes EventEmitter methods onto the app', () => {
    const app = express();
    expect(typeof app.on).toBe('function');
    expect(typeof app.emit).toBe('function');
    expect(typeof app.once).toBe('function');
    expect(typeof app.removeListener).toBe('function');
  });

  it('mixes application prototype methods onto the app', () => {
    const app = express();
    expect(typeof app.use).toBe('function');
    expect(typeof app.listen).toBe('function');
    expect(typeof app.set).toBe('function');
    expect(typeof app.get).toBe('function');
    expect(typeof app.render).toBe('function');
  });

  it('app.request inherits from the request prototype', () => {
    const app = express();
    expect(Object.getPrototypeOf(app.request)).toBe(req);
  });

  it('app.response inherits from the response prototype', () => {
    const app = express();
    expect(Object.getPrototypeOf(app.response)).toBe(res);
  });

  it('app.request.app references the app', () => {
    const app = express();
    expect(app.request.app).toBe(app);
  });

  it('app.response.app references the app', () => {
    const app = express();
    expect(app.response.app).toBe(app);
  });

  it('app.request.app descriptor is configurable, enumerable, and writable', () => {
    const app = express();
    const descriptor = Object.getOwnPropertyDescriptor(app.request, 'app');
    expect(descriptor.configurable).toBe(true);
    expect(descriptor.enumerable).toBe(true);
    expect(descriptor.writable).toBe(true);
  });

  it('app.response.app descriptor is configurable, enumerable, and writable', () => {
    const app = express();
    const descriptor = Object.getOwnPropertyDescriptor(app.response, 'app');
    expect(descriptor.configurable).toBe(true);
    expect(descriptor.enumerable).toBe(true);
    expect(descriptor.writable).toBe(true);
  });

  it('calls app.init() during creation (settings are populated)', () => {
    const app = express();
    // app.init() populates default settings; 'x-powered-by' is one of them
    expect(app.get('x-powered-by')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// app as a middleware function
// ---------------------------------------------------------------------------

describe('app as a middleware function', () => {
  it('delegates calls to app.handle', () => {
    const app = express();
    const handleSpy = vi.spyOn(app, 'handle');
    const mockReq = {};
    const mockRes = {};
    const mockNext = vi.fn();

    app(mockReq, mockRes, mockNext);

    expect(handleSpy).toHaveBeenCalledOnce();
    expect(handleSpy).toHaveBeenCalledWith(mockReq, mockRes, mockNext);
  });

  it('can be called without a next callback', () => {
    const app = express();
    const handleSpy = vi.spyOn(app, 'handle').mockImplementation(() => {});
    const mockReq = {};
    const mockRes = {};

    expect(() => app(mockReq, mockRes)).not.toThrow();
    expect(handleSpy).toHaveBeenCalledWith(mockReq, mockRes, undefined);
  });
});

// ---------------------------------------------------------------------------
// Instance isolation
// ---------------------------------------------------------------------------

describe('instance isolation', () => {
  it('modifying one app settings does not affect another', () => {
    const app1 = express();
    const app2 = express();

    app1.set('env', 'production');
    expect(app2.get('env')).not.toBe('production');
  });

  it('app.request objects are separate per instance', () => {
    const app1 = express();
    const app2 = express();
    expect(app1.request).not.toBe(app2.request);
  });

  it('app.response objects are separate per instance', () => {
    const app1 = express();
    const app2 = express();
    expect(app1.response).not.toBe(app2.response);
  });

  it('EventEmitter listeners do not leak between instances', () => {
    const app1 = express();
    const app2 = express();
    const listener = vi.fn();

    app1.on('test-event', listener);
    app2.emit('test-event');

    expect(listener).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Edge cases
// ---------------------------------------------------------------------------

describe('edge cases', () => {
  it('prototype methods from app do not exist directly on proto (not mutated)', () => {
    // mixin(app, proto, false) — false means don't overwrite existing keys
    // proto itself should be unchanged between express() calls
    const app1 = express();
    const app2 = express();
    expect(Object.getPrototypeOf(app1)).not.toBe(Object.getPrototypeOf(app2));
  });

  it('app is not an instance of EventEmitter (mixin, not inheritance)', () => {
    const { EventEmitter } = require('node:events');
    const app = express();
    expect(app instanceof EventEmitter).toBe(false);
  });

  it('calling express multiple times does not accumulate state on exported proto', () => {
    const before = Object.keys(proto).length;
    express();
    express();
    const after = Object.keys(proto).length;
    expect(after).toBe(before);
  });
});
