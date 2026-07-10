"use strict";

const { test, beforeEach, describe } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("../testutils/setup.js");

let app;
beforeEach(() => {
  app = loadApp();
  app.clearDrawing(false);
  app.pen("black", 8);
});

describe("addStroke", () => {
  test("adds a stroke with cleaned finite points", () => {
    app.addStroke([[10, 10], [20, 20]], { command: "sw" });
    assert.equal(app.strokes.length, 1);
    const s = app.strokes[0];
    assert.equal(s.command, "sw");
    assert.deepEqual(s.points, [[10, 10], [20, 20]]);
    assert.equal(s.index, 1);
  });

  test("rejects strokes with fewer than 2 valid points", () => {
    app.addStroke([[10, 10]], { command: "sw" });
    assert.equal(app.strokes.length, 0);
    assert.equal(app.rejectedStrokes.length, 1);
    assert.equal(app.rejectedStrokes[0].command, "sw");
  });

  test("filters non-finite / malformed points and counts them", () => {
    app.addStroke([[10, 10], ["a", 5], [Infinity, 1], [30, 30]], { command: "sw" });
    assert.equal(app.strokes.length, 1);
    const s = app.strokes[0];
    assert.equal(s.points.length, 2);
    assert.equal(s.rawPoints, 4);
    assert.equal(s.invalidPoints, 2);
  });

  test("flags out-of-bounds strokes", () => {
    app.addStroke([[10, 10], [20, 20]], {}); // 10,10 is outside SAFE
    assert.equal(app.strokes[0].oob, true);
    app.addStroke([[500, 700], [520, 720]], {}); // inside SAFE
    assert.equal(app.strokes[1].oob, false);
  });

  test("clears redo stack", () => {
    app.addStroke([[500, 700], [520, 720]], {});
    app.undoStroke();
    assert.equal(app.redoStack.length, 1);
    app.addStroke([[500, 700], [520, 720]], {});
    assert.equal(app.redoStack.length, 0);
  });

  test("increments serial across strokes", () => {
    app.addStroke([[500, 700], [520, 720]], {});
    app.addStroke([[500, 700], [520, 720]], {});
    assert.deepEqual(app.strokes.map((s) => s.index), [1, 2]);
  });
});

describe("sw / swipe / line aliases", () => {
  test("sw creates a single two-point stroke", () => {
    app.sw(100, 100, 200, 200, 170);
    assert.equal(app.strokes.length, 1);
    assert.equal(app.strokes[0].command, "sw");
    assert.equal(app.strokes[0].duration, 170);
  });

  test("swipe and line are the same function as sw", () => {
    assert.equal(app.swipe, app.sw);
    assert.equal(app.line, app.sw);
  });
});

describe("poly / polygon", () => {
  test("poly open path yields n-1 segments", () => {
    app.poly([[100, 100], [200, 200], [300, 100]]);
    assert.equal(app.strokes.length, 2);
    assert.match(app.strokes[0].command, /^poly:1$/);
  });

  test("poly closed path yields n segments", () => {
    app.poly([[100, 100], [200, 200], [300, 100]], true);
    assert.equal(app.strokes.length, 3);
  });

  test("polygon closes the shape", () => {
    app.polygon([[100, 100], [200, 200], [300, 100]]);
    assert.equal(app.strokes.length, 3);
    assert.match(app.strokes[0].command, /^polygon:/);
  });
});

describe("ell / dot / bez / star", () => {
  test("ell produces steps+1 points in one stroke", () => {
    app.ell(500, 700, 100, 50, 16);
    assert.equal(app.strokes.length, 1);
    assert.equal(app.strokes[0].points.length, 17);
    assert.equal(app.strokes[0].command, "ell");
  });

  test("dot produces a small closed ellipse stroke", () => {
    app.dot(500, 700, 5);
    assert.equal(app.strokes.length, 1);
    assert.equal(app.strokes[0].command, "dot");
  });

  test("bez samples the cubic curve into steps+1 points", () => {
    app.bez([100, 100], [120, 200], [180, 200], [200, 100], 10);
    assert.equal(app.strokes.length, 1);
    assert.equal(app.strokes[0].points.length, 11);
    assert.equal(app.strokes[0].command, "bez");
    // endpoints of a bezier equal the first and last control points
    assert.deepEqual(app.strokes[0].points[0], [100, 100]);
    assert.deepEqual(app.strokes[0].points[10], [200, 100]);
  });

  test("star draws 8 closed segments", () => {
    app.star(500, 700, 1);
    assert.equal(app.strokes.length, 8);
    assert.match(app.strokes[0].command, /^star:/);
  });
});

describe("undo / redo", () => {
  test("undo moves last stroke to redo stack", () => {
    app.sw(100, 100, 200, 200);
    app.sw(200, 200, 300, 300);
    app.undoStroke();
    assert.equal(app.strokes.length, 1);
    assert.equal(app.redoStack.length, 1);
  });

  test("redo restores the stroke", () => {
    app.sw(100, 100, 200, 200);
    app.undoStroke();
    app.redoStroke();
    assert.equal(app.strokes.length, 1);
    assert.equal(app.redoStack.length, 0);
  });

  test("undo/redo are no-ops when empty", () => {
    app.undoStroke();
    app.redoStroke();
    assert.equal(app.strokes.length, 0);
  });
});

describe("clearDrawing", () => {
  test("resets all stroke state", () => {
    app.sw(100, 100, 200, 200);
    app.addStroke([[1, 1]], {}); // rejected
    app.clearDrawing(false);
    assert.equal(app.strokes.length, 0);
    assert.equal(app.redoStack.length, 0);
    assert.equal(app.rejectedStrokes.length, 0);
  });

  test("updates status text when update=true", () => {
    app.clearDrawing(true);
    assert.equal(document.getElementById("statusText").textContent, "已清空");
  });
});

describe("updateStats", () => {
  test("reports stroke count and out-of-bounds", () => {
    app.sw(500, 700, 520, 720); // in bounds
    app.sw(10, 10, 20, 20); // out of bounds
    app.updateStats();
    assert.equal(document.getElementById("strokeCount").textContent, "2");
    assert.equal(document.getElementById("boundsReport").textContent, "1 笔越界");
  });

  test("shows normal bounds when all in bounds", () => {
    app.sw(500, 700, 520, 720);
    app.updateStats();
    assert.equal(document.getElementById("boundsReport").textContent, "正常");
  });
});
