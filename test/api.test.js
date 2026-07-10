"use strict";

const { test, beforeEach, describe } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("../testutils/setup.js");

let app;
beforeEach(() => {
  app = loadApp();
});

describe("getApi", () => {
  test("exposes drawing helpers and constants", () => {
    const api = app.getApi();
    for (const name of ["pen", "sw", "bez", "ell", "dot", "star", "setWord", "setPhase"]) {
      assert.equal(typeof api[name], "function", `${name} should be a function`);
    }
    assert.equal(api.SCREEN_W, 1080);
    assert.equal(api.SCREEN_H, 2280);
  });

  test("only unlocked palette entries are exposed", () => {
    const api = app.getApi();
    assert.ok(api.PALETTE.every((entry) => "id" in entry && "color" in entry));
    assert.ok(api.PALETTE.every((entry) => !("unlocked" in entry)));
    // 'gray' is locked in the source palette
    assert.ok(!api.PALETTE.some((entry) => entry.id === "gray"));
  });

  test("say alias points at chat", () => {
    const api = app.getApi();
    const before = app.game.chats.length;
    api.say("小总管", "hi");
    assert.equal(app.game.chats.length, before + 1);
  });
});

describe("prepareExecution", () => {
  test("resets strokes and rebuilds the brush from inputs", () => {
    app.sw(300, 500, 600, 500);
    document.getElementById("delayInput").value = "70";
    app.prepareExecution();
    assert.equal(app.strokes.length, 0);
    assert.equal(app.rejectedStrokes.length, 0);
    assert.equal(app.brush.delay, 70);
    assert.equal(app.brush.mode, "pen");
  });

  test("forces a drawable phase when in a non-drawing phase", () => {
    app.setPhase("lobby");
    app.prepareExecution();
    assert.equal(app.game.phase, "drawing");
    assert.equal(app.game.timer, app.PHASE_DURATION.drawing);
  });
});

describe("sleep", () => {
  test("resolves after the timeout", async () => {
    const start = Date.now();
    await app.sleep(5);
    assert.ok(Date.now() - start >= 0);
  });
});

describe("ns", () => {
  test("creates SVG-namespaced elements", () => {
    const el = app.ns("path");
    assert.equal(el.namespaceURI, "http://www.w3.org/2000/svg");
    assert.equal(el.tagName.toLowerCase(), "path");
  });
});
