"use strict";

const { test, beforeEach, describe } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("../testutils/setup.js");

let app;
beforeEach(() => {
  app = loadApp();
});

describe("setWord", () => {
  test("sets word and derives category from length when omitted", () => {
    app.setWord("航天员", "");
    assert.equal(app.game.word, "航天员");
    assert.equal(app.game.category, "3个字");
  });

  test("falls back to 复盘 for empty word", () => {
    app.setWord("   ");
    assert.equal(app.game.word, "复盘");
  });

  test("keeps explicit category", () => {
    app.setWord("低筒袜", "服饰");
    assert.equal(app.game.category, "服饰");
  });
});

describe("setTimer", () => {
  test("clamps to >= 0 and coerces numbers", () => {
    app.setTimer(42);
    assert.equal(app.game.timer, 42);
    app.setTimer(-5);
    assert.equal(app.game.timer, 0);
    app.setTimer("bad");
    assert.equal(app.game.timer, 0);
  });
});

describe("setPhase", () => {
  test("accepts canonical phase names", () => {
    app.setPhase("guessing", 30);
    assert.equal(app.game.phase, "guessing");
    assert.equal(app.game.timer, 30);
  });

  test("maps chinese aliases", () => {
    app.setPhase("选词");
    assert.equal(app.game.phase, "choosing");
    // default duration used when seconds omitted
    assert.equal(app.game.timer, app.PHASE_DURATION.choosing);
  });

  test("ignores unknown phase", () => {
    app.setPhase("guessing", 30);
    app.setPhase("nonsense");
    assert.equal(app.game.phase, "guessing");
  });

  test("resets round statuses entering choosing", () => {
    app.setPhase("选词");
    assert.equal(app.game.guessOrder, 0);
    assert.ok(app.game.players.every((p) => p.guessed === false));
  });
});

describe("setChoices", () => {
  test("takes up to three trimmed non-empty words", () => {
    app.setChoices([" a ", "b", "c", "d", "e"]);
    assert.deepEqual(app.game.choices, ["a", "b", "c"]);
  });

  test("slices to three before dropping empties", () => {
    // slice(0,3) happens before filter(Boolean)
    app.setChoices([" a ", "b", "", "c", "d"]);
    assert.deepEqual(app.game.choices, ["a", "b"]);
  });

  test("ignores non-arrays and empty arrays", () => {
    const before = app.game.choices;
    app.setChoices("nope");
    app.setChoices([]);
    assert.equal(app.game.choices, before);
  });
});

describe("setPainter", () => {
  test("sets painter by index and marks status", () => {
    app.setPainter(0);
    assert.equal(app.game.painterIndex, 0);
    assert.equal(app.game.players[0].status, "绘画中");
    assert.equal(app.game.players[1].status, "");
  });

  test("sets painter by name", () => {
    app.setPainter("clen");
    const idx = app.game.players.findIndex((p) => p.name === "clen");
    assert.equal(app.game.painterIndex, idx);
  });

  test("ignores invalid index / unknown name", () => {
    app.setPainter(2);
    app.setPainter(99);
    assert.equal(app.game.painterIndex, 2);
    app.setPainter("ghost");
    assert.equal(app.game.painterIndex, 2);
  });
});

describe("readyTotal", () => {
  test("counts ready and online players", () => {
    // default fixture: indices 0-3 ready+online, 4 not ready, 5 offline
    assert.equal(app.readyTotal(), 4);
  });
});

describe("resetRoundStatuses", () => {
  test("clears guessed and sets painter status only", () => {
    app.setPainter(1);
    app.resetRoundStatuses("选词中");
    assert.equal(app.game.guessOrder, 0);
    assert.equal(app.game.players[1].status, "选词中");
    assert.equal(app.game.players[0].status, "");
    assert.ok(app.game.players.every((p) => p.guessed === false));
  });
});

describe("submitGuess", () => {
  beforeEach(() => {
    app.setPhase("guessing", 90);
    app.setPainter(0);
  });

  test("does nothing outside guessing phase", () => {
    app.setPhase("drawing", 90);
    const before = app.game.chats.length;
    app.submitGuess(app.game.word);
    assert.equal(app.game.chats.length, before);
  });

  test("ignores empty guesses", () => {
    const before = app.game.chats.length;
    app.submitGuess("   ");
    assert.equal(app.game.chats.length, before);
  });

  test("correct guess scores the next eligible player", () => {
    const guesser = app.game.players[1];
    app.submitGuess(app.game.word);
    assert.equal(guesser.guessed, true);
    assert.ok(guesser.score > 0);
    assert.equal(app.game.guessOrder, 1);
  });

  test("wrong guess posts the text as chat", () => {
    const before = app.game.chats.length;
    app.submitGuess("错误答案");
    assert.equal(app.game.chats.length, before + 1);
    assert.equal(app.game.chats.at(-1).text, "错误答案");
  });

  test("later correct guesses score less (guessOrder increases)", () => {
    app.submitGuess(app.game.word);
    const first = app.game.players.find((p) => p.guessed);
    app.submitGuess(app.game.word);
    const second = app.game.players.filter((p) => p.guessed)[1];
    assert.ok(second.score <= first.score);
  });
});

describe("showResult", () => {
  test("switches to result and scores the painter", () => {
    app.setPainter(2);
    const painter = app.game.players[2];
    const before = painter.score;
    app.showResult(true);
    assert.equal(app.game.phase, "result");
    assert.ok(painter.score > before);
  });

  test("no scoring when addMessage is false", () => {
    app.setPainter(2);
    const before = app.game.players[2].score;
    app.showResult(false);
    assert.equal(app.game.players[2].score, before);
  });
});

describe("nextRound", () => {
  test("advances round, painter and enters choosing", () => {
    const round = app.game.round;
    app.nextRound();
    assert.equal(app.game.round, round + 1);
    assert.equal(app.game.phase, "choosing");
    assert.ok(app.game.players[app.game.painterIndex].online);
  });
});

describe("chooseWord", () => {
  test("sets word, resets drawing and picks phase", () => {
    app.setPainter(app.game.meIndex);
    app.chooseWord("彩色袜");
    assert.equal(app.game.word, "彩色袜");
    assert.equal(app.game.phase, "drawing");
    assert.equal(app.strokes.length, 0);
  });

  test("non-painter viewer goes to guessing phase", () => {
    app.setPainter((app.game.meIndex + 1) % app.game.players.length);
    app.chooseWord("条纹袜");
    assert.equal(app.game.phase, "guessing");
  });
});

describe("advancePhase", () => {
  test("lobby -> countdown only when >=4 ready", () => {
    app.setPhase("lobby");
    app.advancePhase();
    assert.equal(app.game.phase, "countdown");
  });

  test("countdown -> choosing", () => {
    app.setPhase("countdown");
    app.advancePhase();
    assert.equal(app.game.phase, "choosing");
  });

  test("choosing -> drawing/guessing via chooseWord", () => {
    app.setPhase("choosing");
    app.advancePhase();
    assert.ok(["drawing", "guessing"].includes(app.game.phase));
  });

  test("drawing -> result", () => {
    app.setPhase("drawing", 90);
    app.advancePhase();
    assert.equal(app.game.phase, "result");
  });

  test("result -> next round (choosing)", () => {
    app.setPhase("result");
    app.advancePhase();
    assert.equal(app.game.phase, "choosing");
  });
});

describe("toggleReady", () => {
  test("flips the local player's ready flag and logs chat", () => {
    const me = app.game.players[app.game.meIndex];
    const before = me.ready;
    const chatBefore = app.game.chats.length;
    app.toggleReady();
    assert.equal(me.ready, !before);
    assert.equal(app.game.chats.length, chatBefore + 1);
  });
});

describe("addChat", () => {
  test("appends and caps history at 9 entries", () => {
    for (let i = 0; i < 15; i += 1) app.addChat("小总管", `m${i}`);
    assert.equal(app.game.chats.length, 9);
    assert.equal(app.game.chats.at(-1).text, "m14");
  });
});

describe("phaseText", () => {
  test("reflects the active phase", () => {
    app.setPhase("lobby");
    assert.equal(app.phaseText(), "准备");
    app.setPhase("drawing", 90);
    app.setWord("低筒袜", "服饰");
    assert.equal(app.phaseText(), "低筒袜");
    app.setPhase("result");
    assert.match(app.phaseText(), /^答案 /);
  });
});
