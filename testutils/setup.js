"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const APP_PATH = path.join(ROOT, "app.js");
const HTML_PATH = path.join(ROOT, "index.html");

const html = fs.readFileSync(HTML_PATH, "utf8");

// Some app functions rely on SVG path measurement, which jsdom does not
// implement. Provide small stubs so those code paths can run in tests.
function installSvgStubs(win) {
  const proto = win.SVGElement && win.SVGElement.prototype;
  if (proto && typeof proto.getTotalLength !== "function") {
    proto.getTotalLength = function getTotalLength() {
      return 100;
    };
  }
  if (proto && typeof proto.getBoundingClientRect !== "function") {
    proto.getBoundingClientRect = function getBoundingClientRect() {
      return { x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 };
    };
  }
}

/**
 * Build a fresh jsdom environment, expose the required globals, (re)load
 * app.js so coverage is captured in the current Node process, and run init().
 * Returns the CommonJS export object from app.js.
 */
function loadApp({ search = "" } = {}) {
  const dom = new JSDOM(html, {
    url: `https://example.com/${search}`,
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });

  installSvgStubs(dom.window);

  global.window = dom.window;
  global.document = dom.window.document;
  global.navigator = dom.window.navigator;
  global.URLSearchParams = dom.window.URLSearchParams;
  global.SVGElement = dom.window.SVGElement;
  global.HTMLElement = dom.window.HTMLElement;
  global.Node = dom.window.Node;
  // jsdom's alert throws "not implemented"; make it a no-op for error paths.
  dom.window.alert = () => {};
  global.alert = dom.window.alert;

  delete require.cache[require.resolve(APP_PATH)];
  const app = require(APP_PATH);
  app.init();
  return app;
}

module.exports = { loadApp, ROOT, APP_PATH };
