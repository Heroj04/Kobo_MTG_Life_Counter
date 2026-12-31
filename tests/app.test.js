var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");
var test = require("node:test");
var Counter = require("../counter.js");

function createElement(id, value) {
    return {
        id: id,
        value: value || "",
        innerHTML: "",
        textContent: "",
        className: "",
        disabled: false,
        hidden: true,
        style: {},
        listeners: {},
        attributes: {},
        addEventListener: function (eventName, callback) {
            this.listeners[eventName] = callback;
        },
        setAttribute: function (name, value) {
            this.attributes[name] = value;
        }
    };
}

function createApp(width, height, savedValues) {
    var elements = {};
    var saved = savedValues || {};
    var ids = [
        "status", "players", "damage-from", "damage-to", "damage-value", "undo",
        "reset-dialog", "damage-hint", "damage-minus", "damage-plus", "reset",
        "cancel-reset", "confirm-reset", "confirm-reset-keep-names", "commander-dialog", "commander-open",
        "close-commander", "options-dialog", "settings-open", "player-name-controls",
        "poison-controls", "close-options", "settings-home", "player-names-page",
        "counters-page", "layout-page", "player-names-open", "counters-open", "layout-open",
        "player-names-back", "counters-back", "layout-back",
        "layout-rotated", "layout-face-to-face", "layout-all-upright", "layout-all-sideways",
        "app", "main"
    ];
    var i;
    var players;
    var windowObject;
    var documentObject;
    var source;
    var context;

    for (i = 0; i < ids.length; i += 1) {
        elements[ids[i]] = createElement(
            ids[i],
            ids[i] === "damage-from" ? "0" : (ids[i] === "damage-to" ? "1" : "")
        );
    }

    players = elements.players;
    players.cards = [createElement("p1"), createElement("p2"), createElement("p3"), createElement("p4")];
    players.getElementsByTagName = function () {
        return this.cards;
    };
    elements.main.clientWidth = 762;
    elements.main.clientHeight = 684;

    windowObject = {
        innerWidth: width,
        innerHeight: height,
        MTGCounter: Counter,
        localStorage: {
            getItem: function (key) {
                return Object.prototype.hasOwnProperty.call(saved, key) ? saved[key] : null;
            },
            setItem: function (key, value) {
                saved[key] = value;
            }
        },
        addEventListener: function () {}
    };
    documentObject = {
        documentElement: {
            clientWidth: width,
            clientHeight: height
        },
        getElementById: function (id) {
            return elements[id];
        }
    };
    source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
    context = vm.createContext({
        window: windowObject,
        document: documentObject,
        JSON: JSON
    });
    vm.runInContext(source, context);

    return {
        elements: elements,
        saved: saved
    };
}

test("portrait viewport rotates the app and positions players in the four corners", function () {
    var app = createApp(600, 800);
    var elements = app.elements;
    var cards = elements.players.cards;
    var rightBoundsLeft;
    var rightBoundsTop;
    var leftBoundsLeft;
    var leftBoundsTop;

    assert.equal(elements.app.style.width, "800px");
    assert.equal(elements.app.style.height, "600px");
    assert.equal(elements.app.style.webkitTransform, "translateX(600px) rotate(90deg)");
    assert.equal(cards[0].style.webkitTransform, "rotate(180deg)");
    assert.equal(cards[1].style.webkitTransform, "rotate(-90deg)");
    assert.equal(cards[2].style.webkitTransform, "none");
    assert.equal(cards[3].style.webkitTransform, "rotate(90deg)");
    assert.equal(parseFloat(cards[0].style.left), 0);
    assert.equal(parseFloat(cards[0].style.top), 0);
    assert.equal(parseFloat(cards[0].style.width), 381);
    assert.equal(parseFloat(cards[0].style.height), 342);

    rightBoundsLeft = parseFloat(cards[1].style.left) +
        (parseFloat(cards[1].style.width) - parseFloat(cards[1].style.height)) / 2;
    rightBoundsTop = parseFloat(cards[1].style.top) +
        (parseFloat(cards[1].style.height) - parseFloat(cards[1].style.width)) / 2;
    assert.equal(rightBoundsLeft, 381);
    assert.equal(rightBoundsTop, 0);
    assert.equal(rightBoundsLeft + parseFloat(cards[1].style.height), 762);
    assert.equal(rightBoundsTop + parseFloat(cards[1].style.width), 342);

    leftBoundsLeft = parseFloat(cards[3].style.left) +
        (parseFloat(cards[3].style.width) - parseFloat(cards[3].style.height)) / 2;
    leftBoundsTop = parseFloat(cards[3].style.top) +
        (parseFloat(cards[3].style.height) - parseFloat(cards[3].style.width)) / 2;
    assert.equal(leftBoundsLeft, 0);
    assert.equal(leftBoundsTop, 342);
    assert.equal(parseFloat(cards[2].style.left), 381);
    assert.equal(parseFloat(cards[2].style.top), 342);
});

test("commander damage popup opens, updates damage, and closes", function () {
    var app = createApp(600, 800);
    var elements = app.elements;

    assert.equal(elements["commander-dialog"].hidden, true);
    elements["settings-open"].listeners.click();
    assert.equal(elements["options-dialog"].hidden, false);
    elements["counters-open"].listeners.click();
    assert.equal(elements["counters-page"].hidden, false);
    elements["commander-open"].listeners.click();
    assert.equal(elements["options-dialog"].hidden, true);
    assert.equal(elements["commander-dialog"].hidden, false);

    elements["damage-plus"].listeners.click();
    assert.match(elements.players.innerHTML, /Cmd Player 1 1/);

    elements["close-commander"].listeners.click();
    assert.equal(elements["commander-dialog"].hidden, true);
    assert.equal(elements["options-dialog"].hidden, false);
    assert.equal(elements["counters-page"].hidden, false);
});

test("face-to-face players face inward with card bottoms toward the outer edges", function () {
    var app = createApp(600, 800);
    var elements = app.elements;

    elements["settings-open"].listeners.click();
    assert.equal(elements["options-dialog"].hidden, false);
    elements["layout-open"].listeners.click();
    assert.equal(elements["layout-rotated"].attributes["aria-pressed"], "true");

    elements["layout-face-to-face"].listeners.click();
    assert.equal(elements["options-dialog"].hidden, false);
    assert.equal(elements["layout-page"].hidden, false);
    assert.equal(elements["layout-face-to-face"].attributes["aria-pressed"], "true");
    assert.equal(
        JSON.parse(app.saved["mtg-commander-counter-v1"]).layoutMode,
        "face-to-face"
    );
    assert.equal(elements.players.cards[0].style.webkitTransform, "rotate(180deg)");
    assert.equal(elements.players.cards[1].style.webkitTransform, "rotate(180deg)");
    assert.equal(elements.players.cards[2].style.webkitTransform, "none");
    assert.equal(elements.players.cards[3].style.webkitTransform, "none");

    app = createApp(600, 800, app.saved);
    assert.equal(app.elements.players.cards[0].style.webkitTransform, "rotate(180deg)");
    assert.equal(app.elements.players.cards[2].style.webkitTransform, "none");
});

test("same-direction layouts keep cards in their quadrants and persist", function () {
    var app = createApp(600, 800);
    var elements = app.elements;
    var cards;
    var expectedLefts = [0, 381, 381, 0];
    var expectedTops = [0, 0, 342, 342];
    var boundsLeft;
    var boundsTop;
    var i;

    elements["settings-open"].listeners.click();
    elements["layout-open"].listeners.click();
    elements["layout-all-upright"].listeners.click();
    assert.equal(elements["layout-all-upright"].attributes["aria-pressed"], "true");
    assert.equal(JSON.parse(app.saved["mtg-commander-counter-v1"]).layoutMode, "all-upright");
    for (i = 0; i < elements.players.cards.length; i += 1) {
        assert.equal(elements.players.cards[i].style.webkitTransform, "rotate(-90deg)");
        boundsLeft = parseFloat(elements.players.cards[i].style.left) +
            (parseFloat(elements.players.cards[i].style.width) -
                parseFloat(elements.players.cards[i].style.height)) / 2;
        boundsTop = parseFloat(elements.players.cards[i].style.top) +
            (parseFloat(elements.players.cards[i].style.height) -
                parseFloat(elements.players.cards[i].style.width)) / 2;
        assert.equal(boundsLeft, expectedLefts[i]);
        assert.equal(boundsTop, expectedTops[i]);
    }

    app = createApp(600, 800, app.saved);
    elements = app.elements;
    assert.equal(elements["layout-all-upright"].attributes["aria-pressed"], "true");
    elements["settings-open"].listeners.click();
    elements["layout-open"].listeners.click();
    elements["layout-all-sideways"].listeners.click();
    assert.equal(elements["layout-all-sideways"].attributes["aria-pressed"], "true");
    assert.equal(JSON.parse(app.saved["mtg-commander-counter-v1"]).layoutMode, "all-sideways");

    cards = elements.players.cards;
    for (i = 0; i < cards.length; i += 1) {
        assert.equal(cards[i].style.webkitTransform, "none");
        assert.equal(parseFloat(cards[i].style.left), expectedLefts[i]);
        assert.equal(parseFloat(cards[i].style.top), expectedTops[i]);
    }

    app = createApp(600, 800, app.saved);
    assert.equal(app.elements["layout-all-sideways"].attributes["aria-pressed"], "true");
    assert.equal(app.elements.players.cards[0].style.webkitTransform, "none");
});

test("same-direction layouts are upright or sideways on landscape screens", function () {
    var app = createApp(800, 600);
    var cards;
    var i;

    app.elements["settings-open"].listeners.click();
    app.elements["layout-open"].listeners.click();
    app.elements["layout-all-upright"].listeners.click();
    cards = app.elements.players.cards;
    for (i = 0; i < cards.length; i += 1) {
        assert.equal(cards[i].style.webkitTransform, "none");
    }

    app.elements["layout-all-sideways"].listeners.click();
    cards = app.elements.players.cards;
    for (i = 0; i < cards.length; i += 1) {
        assert.equal(cards[i].style.webkitTransform, "rotate(90deg)");
    }
});

test("player cards show only single-life controls and nonzero counter summaries", function () {
    var app = createApp(600, 800);
    var players = app.elements.players;

    assert.match(players.innerHTML, /data-delta="-1"/);
    assert.match(players.innerHTML, /data-delta="1"/);
    assert.doesNotMatch(players.innerHTML, /data-delta="-5"|data-delta="5"/);
    assert.doesNotMatch(players.innerHTML, /counter-summary/);

    app.elements["settings-open"].listeners.click();
    app.elements["counters-open"].listeners.click();
    app.elements["poison-controls"].listeners.click({
        target: {
            getAttribute: function (name) {
                return {
                    "data-action": "poison",
                    "data-player": "0",
                    "data-delta": "1"
                }[name] || null;
            }
        }
    });

    assert.match(players.innerHTML, /counter-summary">Poison 1<\/div>/);
    assert.match(app.elements["poison-controls"].innerHTML, /Poison 1/);
});

test("ready status stays hidden while actionable errors remain visible", function () {
    var app = createApp(600, 800);
    var elements = app.elements;

    assert.equal(elements.status.hidden, true);
    assert.equal(elements.status.textContent, "Game state is ready.");

    elements["damage-to"].value = "0";
    elements["damage-plus"].listeners.click();

    assert.equal(elements.status.hidden, false);
    assert.equal(elements.status.textContent, "Choose two different players for commander damage.");
});

test("player names are edited in settings and stay visible on player cards", function () {
    var app = createApp(600, 800);
    var elements = app.elements;

    assert.doesNotMatch(elements.players.innerHTML, /data-name-player/);
    assert.match(elements.players.innerHTML, /<div class="player-name-display">Player 1<\/div>/);

    elements["settings-open"].listeners.click();
    elements["player-names-open"].listeners.click();
    assert.match(elements["player-name-controls"].innerHTML, /data-name-player="0"/);
    elements["player-name-controls"].listeners.change({
        target: {
            value: "Renamed",
            getAttribute: function (name) {
                return name === "data-name-player" ? "0" : null;
            }
        }
    });

    assert.match(elements.players.innerHTML, /<div class="player-name-display">Renamed<\/div>/);
    assert.match(elements["player-name-controls"].innerHTML, /value="Renamed"/);
});

test("reset can clear counters and undo history while keeping player names", function () {
    var app = createApp(600, 800);
    var elements = app.elements;
    var savedGame;

    elements["settings-open"].listeners.click();
    elements["player-names-open"].listeners.click();
    elements["player-name-controls"].listeners.change({
        target: {
            value: "Jack",
            getAttribute: function (name) {
                return name === "data-name-player" ? "0" : null;
            }
        }
    });
    elements["player-names-back"].listeners.click();
    elements["counters-open"].listeners.click();
    elements.players.listeners.click({
        target: {
            getAttribute: function (name) {
                return { "data-action": "life", "data-player": "0", "data-delta": "-1" }[name] || null;
            }
        }
    });
    elements["poison-controls"].listeners.click({
        target: {
            getAttribute: function (name) {
                return { "data-action": "poison", "data-player": "0", "data-delta": "1" }[name] || null;
            }
        }
    });
    elements["commander-open"].listeners.click();
    elements["damage-plus"].listeners.click();
    elements["close-commander"].listeners.click();
    elements["counters-back"].listeners.click();

    elements.reset.listeners.click();
    assert.equal(elements["reset-dialog"].hidden, false);
    elements["confirm-reset-keep-names"].listeners.click();

    savedGame = JSON.parse(app.saved["mtg-commander-counter-v1"]);
    assert.equal(elements["reset-dialog"].hidden, true);
    assert.match(elements.players.innerHTML, /<div class="player-name-display">Jack<\/div>/);
    assert.equal(savedGame.state.players[0].name, "Jack");
    assert.equal(savedGame.state.players[0].life, 40);
    assert.equal(savedGame.state.players[0].poison, 0);
    assert.equal(savedGame.state.commanderDamage[0][1], 0);
    assert.equal(savedGame.undoStack.length, 0);
    assert.equal(elements.undo.disabled, true);
});
