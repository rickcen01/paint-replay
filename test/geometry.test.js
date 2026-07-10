"use strict";

const { test, beforeEach, describe } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("../testutils/setup.js");

let app;
beforeEach(() => {
  app = loadApp();
});

describe("round", () => {
  test("rounds to one decimal place", () => {
    assert.equal(app.round(1.24), 1.2);
    assert.equal(app.round(1.25), 1.3);
    assert.equal(app.round(10), 10);
  });
});

describe("pathData", () => {
  test("empty for no points", () => {
    assert.equal(app.pathData([]), "");
  });

  test("builds M/L path with rounded coords", () => {
    assert.equal(app.pathData([[0, 0], [10.04, 20.06]]), "M0,0 L10,20.1");
  });
});

describe("pointOutOfBounds", () => {
  test("inside safe area", () => {
    assert.equal(app.pointOutOfBounds([500, 700]), false);
    // boundaries are inclusive
    assert.equal(app.pointOutOfBounds([app.SAFE.left, app.SAFE.top]), false);
    assert.equal(app.pointOutOfBounds([app.SAFE.right, app.SAFE.bottom]), false);
  });

  test("outside safe area", () => {
    assert.equal(app.pointOutOfBounds([app.SAFE.left - 1, 700]), true);
    assert.equal(app.pointOutOfBounds([500, app.SAFE.top - 1]), true);
    assert.equal(app.pointOutOfBounds([app.SAFE.right + 1, 700]), true);
    assert.equal(app.pointOutOfBounds([500, app.SAFE.bottom + 1]), true);
  });
});

describe("estimateLength", () => {
  test("zero for a single point", () => {
    assert.equal(app.estimateLength([[0, 0]]), 0);
  });

  test("sums segment lengths", () => {
    assert.equal(app.estimateLength([[0, 0], [3, 4]]), 5);
    assert.equal(app.estimateLength([[0, 0], [3, 4], [3, 4]]), 5);
    assert.equal(app.estimateLength([[0, 0], [0, 10], [10, 10]]), 20);
  });
});

describe("strokeBounds", () => {
  test("computes bounding box", () => {
    const b = app.strokeBounds([[10, 50], [30, 20], [5, 40]]);
    assert.deepEqual(b, { left: 5, right: 30, top: 20, bottom: 50 });
  });
});

describe("rectIntersects", () => {
  const a = { left: 0, right: 10, top: 0, bottom: 10 };
  test("overlapping rectangles", () => {
    assert.equal(app.rectIntersects(a, { left: 5, right: 15, top: 5, bottom: 15 }), true);
  });
  test("touching edges count as intersecting", () => {
    assert.equal(app.rectIntersects(a, { left: 10, right: 20, top: 0, bottom: 10 }), true);
  });
  test("disjoint rectangles", () => {
    assert.equal(app.rectIntersects(a, { left: 11, right: 20, top: 0, bottom: 10 }), false);
  });
});

describe("rectInside", () => {
  const outer = { left: 0, right: 100, top: 0, bottom: 100 };
  test("fully contained", () => {
    assert.equal(app.rectInside({ left: 10, right: 90, top: 10, bottom: 90 }, outer), true);
  });
  test("edge-aligned still inside", () => {
    assert.equal(app.rectInside({ left: 0, right: 100, top: 0, bottom: 100 }, outer), true);
  });
  test("partially outside", () => {
    assert.equal(app.rectInside({ left: -1, right: 90, top: 10, bottom: 90 }, outer), false);
    assert.equal(app.rectInside({ left: 10, right: 101, top: 10, bottom: 90 }, outer), false);
  });
});

describe("ellipsePoints", () => {
  test("returns steps+1 points", () => {
    const pts = app.ellipsePoints(0, 0, 10, 5, 8);
    assert.equal(pts.length, 9);
  });

  test("first point sits at angle 0 (cx+rx, cy)", () => {
    const pts = app.ellipsePoints(100, 200, 10, 5, 16);
    assert.equal(app.round(pts[0][0]), 110);
    assert.equal(app.round(pts[0][1]), 200);
  });
});

describe("escapeHtml", () => {
  test("escapes html-significant characters", () => {
    assert.equal(
      app.escapeHtml(`<a href="x" name='y'>&</a>`),
      "&lt;a href=&quot;x&quot; name=&#39;y&#39;&gt;&amp;&lt;/a&gt;",
    );
  });

  test("stringifies non-string input", () => {
    assert.equal(app.escapeHtml(42), "42");
  });
});
