"use strict";

const { test, beforeEach, describe } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("../testutils/setup.js");

let app;
beforeEach(() => {
  app = loadApp();
});

describe("normalizeHex", () => {
  test("passes through and lowercases 6-digit hex", () => {
    assert.equal(app.normalizeHex("#AABBCC"), "#aabbcc");
    assert.equal(app.normalizeHex("  #123456 "), "#123456");
  });

  test("expands 3-digit shorthand", () => {
    assert.equal(app.normalizeHex("#abc"), "#aabbcc");
    assert.equal(app.normalizeHex("#0F8"), "#00ff88");
  });

  test("returns empty string for invalid input", () => {
    assert.equal(app.normalizeHex("red"), "");
    assert.equal(app.normalizeHex("#ggg"), "");
    assert.equal(app.normalizeHex("#12"), "");
    assert.equal(app.normalizeHex(""), "");
    assert.equal(app.normalizeHex(null), "");
    assert.equal(app.normalizeHex(undefined), "");
  });
});

describe("hexToRgb", () => {
  test("parses channels", () => {
    assert.deepEqual(app.hexToRgb("#000000"), [0, 0, 0]);
    assert.deepEqual(app.hexToRgb("#ffffff"), [255, 255, 255]);
    assert.deepEqual(app.hexToRgb("#148bfd"), [20, 139, 253]);
  });
});

describe("distance", () => {
  test("squared euclidean distance between rgb triples", () => {
    assert.equal(app.distance([0, 0, 0], [0, 0, 0]), 0);
    assert.equal(app.distance([0, 0, 0], [1, 2, 2]), 9);
    assert.equal(app.distance([10, 0, 0], [0, 0, 0]), 100);
  });
});

describe("colorDistanceHex", () => {
  test("zero for identical colors", () => {
    assert.equal(app.colorDistanceHex("#000000", "#000000"), 0);
  });

  test("uses fallbacks for invalid hex (black vs white)", () => {
    // invalid -> "#000000" and "#ffffff": sqrt(3 * 255^2)
    const expected = Math.sqrt(3 * 255 * 255);
    assert.equal(app.colorDistanceHex("nope", "also-nope"), expected);
  });

  test("normalizes shorthand before comparing", () => {
    assert.equal(app.colorDistanceHex("#000", "#000000"), 0);
  });
});

describe("colorEntry", () => {
  test("matches by palette id", () => {
    assert.equal(app.colorEntry("red").id, "red");
    assert.equal(app.colorEntry("BLUE").id, "blue");
  });

  test("matches by chinese label", () => {
    assert.equal(app.colorEntry("绿").id, "green");
  });

  test("matches by exact hex color", () => {
    assert.equal(app.colorEntry("#ee0a26").id, "red");
  });

  test("locked palette entry falls back to provided fallback", () => {
    // "gray" exists but is locked -> fallback
    const entry = app.colorEntry("gray", "blue");
    assert.equal(entry.id, "blue");
  });

  test("nearest unlocked color for arbitrary hex", () => {
    // near-black hex should map to black (unlocked)
    assert.equal(app.colorEntry("#010101").id, "black");
    // near red
    assert.equal(app.colorEntry("#ff0000").id, "red");
  });

  test("chinese alias mapping for non-hex text", () => {
    assert.equal(app.colorEntry("紫").id, "purple");
    assert.equal(app.colorEntry("橙").id, "orange");
  });

  test("unknown value falls back to default black", () => {
    assert.equal(app.colorEntry("完全未知").id, "black");
  });
});

describe("exactPaletteReference", () => {
  test("true when value equals id, label, or hex", () => {
    const red = app.PALETTE.find((p) => p.id === "red");
    assert.equal(app.exactPaletteReference("red", red), true);
    assert.equal(app.exactPaletteReference("红", red), true);
    assert.equal(app.exactPaletteReference("#EE0A26", red), true);
  });

  test("falsy when value only maps approximately", () => {
    const red = app.PALETTE.find((p) => p.id === "red");
    assert.ok(!app.exactPaletteReference("#ff0000", red));
    assert.ok(!app.exactPaletteReference("blue", red));
  });
});
