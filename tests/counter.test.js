var assert = require("node:assert/strict");
var test = require("node:test");
var Counter = require("../counter.js");

test("new Commander game has four players at 40 life and no poison or damage", function () {
    var state = Counter.createInitialState();
    var i;
    var j;

    assert.equal(state.players.length, 4);
    state.players.forEach(function (player) {
        assert.equal(player.life, 40);
        assert.equal(player.poison, 0);
    });

    for (i = 0; i < 4; i += 1) {
        for (j = 0; j < 4; j += 1) {
            assert.equal(state.commanderDamage[i][j], 0);
        }
    }
});

test("life changes allow negative totals and poison cannot fall below zero", function () {
    var state = Counter.createInitialState();

    Counter.changeCounter(state, "life", 0, null, -45);
    assert.equal(state.players[0].life, -5);
    assert.equal(Counter.changeCounter(state, "poison", 0, null, -1), false);
    Counter.changeCounter(state, "poison", 0, null, 3);
    Counter.changeCounter(state, "poison", 0, null, -1);
    assert.equal(state.players[0].poison, 2);
});

test("commander damage is directional and rejects self-damage", function () {
    var state = Counter.createInitialState();

    Counter.changeCounter(state, "commanderDamage", 0, 1, 5);
    assert.equal(state.commanderDamage[0][1], 5);
    assert.equal(state.commanderDamage[1][0], 0);
    Counter.changeCounter(state, "commanderDamage", 0, 1, -2);
    assert.equal(state.commanderDamage[0][1], 3);
    assert.equal(Counter.changeCounter(state, "commanderDamage", 0, 1, -5), true);
    assert.equal(state.commanderDamage[0][1], 0);
    assert.throws(function () {
        Counter.changeCounter(state, "commanderDamage", 2, 2, 1);
    }, RangeError);
});

test("undo restores the previous game and reset starts a clean game", function () {
    var state = Counter.createInitialState();
    var history = [];

    Counter.changeWithUndo(state, history, "life", 2, null, -7);
    Counter.changeWithUndo(state, history, "poison", 2, null, 2);
    assert.equal(state.players[2].life, 33);
    assert.equal(state.players[2].poison, 2);

    state = Counter.undoLast(history);
    assert.equal(state.players[2].life, 33);
    assert.equal(state.players[2].poison, 0);
    state = Counter.resetGame();
    assert.equal(state.players[2].life, 40);
    assert.equal(state.players[2].poison, 0);
    assert.equal(state.commanderDamage[0][1], 0);
});

test("saved state validation rejects malformed counter data", function () {
    var state = Counter.createInitialState();

    assert.equal(Counter.isValidState(state), true);
    state.commanderDamage[0][0] = 1;
    assert.equal(Counter.isValidState(state), false);
});
