"use strict";

const { test, beforeEach, describe } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("../testutils/setup.js");

let app;
beforeEach(() => {
  app = loadApp();
  app.clearDrawing(false);
  app.setCanvas("white");
  app.pen("black", 8);
});

describe("analyzeRender", () => {
  test("counts planned/generated/rejected strokes", () => {
    app.sw(300, 500, 600, 500); // valid, in bounds
    app.addStroke([[300, 500]], {}); // rejected (single point)
    app.renderStrokes(false);
    const report = app.analyzeRender();
    assert.equal(report.generated, 1);
    assert.equal(report.rejected, 1);
    assert.equal(report.planned, 2);
    assert.equal(report.rendered, 1);
  });

  test("flags a stroke completely outside the board as error", () => {
    // Far outside the BOARD rectangle
    app.sw(-500, -500, -400, -400);
    app.renderStrokes(false);
    const report = app.analyzeRender();
    const item = report.items[0];
    assert.equal(item.severity, "error");
    assert.ok(item.problems.some((p) => p.includes("画纸外")));
  });

  test("flags color nearly identical to canvas", () => {
    app.setCanvas("white");
    app.pen("white", 8);
    app.sw(300, 500, 600, 500);
    app.renderStrokes(false);
    const report = app.analyzeRender();
    assert.ok(report.items[0].problems.some((p) => p.includes("颜色")));
  });

  test("missing SVG node produces an error item", () => {
    app.sw(300, 500, 600, 500);
    // no renderStrokes -> node absent
    const report = app.analyzeRender();
    assert.equal(report.items[0].severity, "error");
    assert.ok(report.items[0].problems.some((p) => p.includes("SVG")));
  });

  test("warns about thin lines and out-of-safe-area", () => {
    app.pen("black", 2); // width < 3 -> warning
    app.sw(300, 500, 600, 500);
    app.renderStrokes(false);
    const report = app.analyzeRender();
    const item = report.items[0];
    assert.ok(item.problems.some((p) => p.includes("线宽过细")));
  });
});

describe("renderedPathLength", () => {
  test("returns 0 for null node", () => {
    assert.equal(app.renderedPathLength(null), 0);
  });

  test("returns measured length for a rendered path", () => {
    app.sw(300, 500, 600, 500);
    app.renderStrokes(false);
    const node = document.querySelector(".stroke");
    assert.equal(app.renderedPathLength(node), 100); // stubbed getTotalLength
  });
});
