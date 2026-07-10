"use strict";

const { test, beforeEach, describe } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("../testutils/setup.js");

let app;
beforeEach(() => {
  app = loadApp();
});

describe("pen", () => {
  test("sets brush color from palette id and width", () => {
    app.pen("red", 12);
    assert.equal(app.brush.color, "#ee0a26");
    assert.equal(app.brush.width, 12);
    assert.equal(app.brush.mode, "pen");
    assert.equal(app.activeBrush, "red");
    assert.equal(app.brush.colorMapped, false);
  });

  test("marks colorMapped when using an approximate hex", () => {
    app.pen("#ff0000", 8);
    assert.equal(app.activeBrush, "red");
    assert.equal(app.brush.colorMapped, true);
    assert.equal(app.brush.sourceColor, "#ff0000");
  });

  test("keeps previous width when width is not a number", () => {
    app.pen("blue", 18);
    app.pen("green", "abc");
    assert.equal(app.selectedWidth, 18);
  });
});

describe("setBrush", () => {
  test("string argument delegates to pen", () => {
    app.setBrush("blue");
    assert.equal(app.activeBrush, "blue");
    assert.equal(app.brush.color, "#148bfd");
  });

  test("object merges duration/delay and updates delay input", () => {
    app.setBrush({ duration: 200, delay: 33 });
    assert.equal(app.brush.duration, 200);
    assert.equal(document.getElementById("delayInput").value, "33");
  });

  test("object with color remaps brush", () => {
    app.setBrush({ color: "green", width: 26 });
    assert.equal(app.activeBrush, "green");
    assert.equal(app.brush.width, 26);
    assert.equal(app.selectedWidth, 26);
  });
});

describe("setCanvas", () => {
  test("sets canvas color and css variable", () => {
    app.setCanvas("orange");
    assert.equal(app.activeCanvas, "orange");
    assert.equal(app.canvasColor, "#ffa200");
    assert.equal(
      document.documentElement.style.getPropertyValue("--paper-color"),
      "#ffa200",
    );
  });

  test("defaults to white", () => {
    app.setCanvas();
    assert.equal(app.activeCanvas, "white");
  });
});

describe("eraser", () => {
  test("switches brush to canvas color in eraser mode", () => {
    app.setCanvas("white");
    app.eraser(40);
    assert.equal(app.brush.mode, "eraser");
    assert.equal(app.brush.color, "#ffffff");
    assert.equal(app.brush.width, 40);
    assert.equal(document.getElementById("statusText").textContent, "橡皮仅本地模拟");
  });
});
