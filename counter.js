(function (root) {
    var PLAYER_COUNT = 4;
    var MAX_UNDO_STEPS = 50;

    function createInitialState() {
        var players = [];
        var commanderDamage = [];
        var i;
        var j;

        for (i = 0; i < PLAYER_COUNT; i += 1) {
            players.push({
                name: "Player " + (i + 1),
                life: 40,
                poison: 0
            });
            commanderDamage.push([]);

            for (j = 0; j < PLAYER_COUNT; j += 1) {
                commanderDamage[i].push(0);
            }
        }

        return {
            players: players,
            commanderDamage: commanderDamage
        };
    }

    function isInteger(value) {
        return typeof value === "number" && isFinite(value) && Math.floor(value) === value;
    }

    function isValidState(state) {
        var i;
        var j;

        if (!state || !state.players || state.players.length !== PLAYER_COUNT ||
            !state.commanderDamage || state.commanderDamage.length !== PLAYER_COUNT) {
            return false;
        }

        for (i = 0; i < PLAYER_COUNT; i += 1) {
            if (!state.players[i] || typeof state.players[i].name !== "string" ||
                state.players[i].name.length === 0 || state.players[i].name.length > 20 ||
                !isInteger(state.players[i].life) ||
                !isInteger(state.players[i].poison) || state.players[i].poison < 0 ||
                !state.commanderDamage[i] || state.commanderDamage[i].length !== PLAYER_COUNT) {
                return false;
            }

            for (j = 0; j < PLAYER_COUNT; j += 1) {
                if (!isInteger(state.commanderDamage[i][j]) || state.commanderDamage[i][j] < 0) {
                    return false;
                }
                if (i === j && state.commanderDamage[i][j] !== 0) {
                    return false;
                }
            }
        }

        return true;
    }

    function cloneState(state) {
        return JSON.parse(JSON.stringify(state));
    }

    function assertPlayerIndex(index) {
        if (!isInteger(index) || index < 0 || index >= PLAYER_COUNT) {
            throw new RangeError("Player index is out of range.");
        }
    }

    function changeCounter(state, type, source, target, delta) {
        var nextValue;

        assertPlayerIndex(source);
        if (!isInteger(delta) || delta === 0) {
            throw new RangeError("Counter change must be a non-zero integer.");
        }

        if (type === "life") {
            nextValue = state.players[source].life + delta;
            if (!isInteger(nextValue)) {
                throw new RangeError("Life total is outside the supported range.");
            }
            state.players[source].life = nextValue;
            return true;
        }

        if (type === "poison") {
            nextValue = Math.max(0, state.players[source].poison + delta);
            if (nextValue === state.players[source].poison) {
                return false;
            }
            state.players[source].poison = nextValue;
            return true;
        }

        if (type === "commanderDamage") {
            assertPlayerIndex(target);
            if (source === target) {
                throw new RangeError("A player cannot deal commander damage to themself.");
            }
            nextValue = Math.max(0, state.commanderDamage[source][target] + delta);
            if (nextValue === state.commanderDamage[source][target]) {
                return false;
            }
            state.commanderDamage[source][target] = nextValue;
            return true;
        }

        throw new TypeError("Unknown counter type.");
    }

    function changeWithUndo(state, undoStack, type, source, target, delta) {
        var previous = cloneState(state);

        if (!changeCounter(state, type, source, target, delta)) {
            return false;
        }

        undoStack.push(previous);
        if (undoStack.length > MAX_UNDO_STEPS) {
            undoStack.shift();
        }
        return true;
    }

    function undoLast(undoStack) {
        if (undoStack.length === 0) {
            return null;
        }
        return undoStack.pop();
    }

    function resetGame() {
        return createInitialState();
    }

    var api = {
        createInitialState: createInitialState,
        isValidState: isValidState,
        cloneState: cloneState,
        changeCounter: changeCounter,
        changeWithUndo: changeWithUndo,
        undoLast: undoLast,
        resetGame: resetGame,
        playerCount: PLAYER_COUNT,
        maxUndoSteps: MAX_UNDO_STEPS
    };

    root.MTGCounter = api;
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
}(typeof window !== "undefined" ? window : this));
