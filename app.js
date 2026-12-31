(function () {
    var STORAGE_KEY = "mtg-commander-counter-v1";
    var state;
    var undoStack = [];
    var storage = null;
    var storageWarning = "";
    var statusElement = document.getElementById("status");
    var playersElement = document.getElementById("players");
    var fromSelect = document.getElementById("damage-from");
    var toSelect = document.getElementById("damage-to");
    var damageValue = document.getElementById("damage-value");
    var undoButton = document.getElementById("undo");
    var resetDialog = document.getElementById("reset-dialog");
    var commanderDialog = document.getElementById("commander-dialog");
    var optionsDialog = document.getElementById("options-dialog");
    var playerNameControlsElement = document.getElementById("player-name-controls");
    var poisonControlsElement = document.getElementById("poison-controls");
    var appElement = document.getElementById("app");
    var mainElement = document.getElementById("main");
    var layoutWarning = "";
    var layoutMode = "rotated";
    var returnToSettings = false;

    function setTransform(element, transform) {
        element.style.webkitTransform = transform;
        element.style.transform = transform;
        element.style.webkitTransformOrigin = "center center";
        element.style.transformOrigin = "center center";
    }

    function configureAppOrientation() {
        var viewportWidth = window.innerWidth || document.documentElement.clientWidth;
        var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        var isPortrait = viewportWidth <= viewportHeight;

        if (!viewportWidth || !viewportHeight) {
            layoutWarning = "Unable to determine screen size for the table layout.";
            return;
        }

        appElement.style.position = "absolute";
        appElement.style.left = "0";
        appElement.style.top = "0";
        appElement.style.width = (isPortrait ? viewportHeight : viewportWidth) + "px";
        appElement.style.height = (isPortrait ? viewportWidth : viewportHeight) + "px";
        appElement.style.webkitTransformOrigin = "top left";
        appElement.style.transformOrigin = "top left";
        if (isPortrait) {
            appElement.style.webkitTransform = "translateX(" + viewportWidth + "px) rotate(90deg)";
            appElement.style.transform = "translateX(" + viewportWidth + "px) rotate(90deg)";
        } else {
            appElement.style.webkitTransform = "none";
            appElement.style.transform = "none";
        }
    }

    function setCardPosition(card, left, top, width, height, transform) {
        card.style.position = "absolute";
        card.style.left = left + "px";
        card.style.top = top + "px";
        card.style.width = width + "px";
        card.style.height = height + "px";
        setTransform(card, transform);
    }

    function layoutTable() {
        var width = mainElement.clientWidth;
        var height = mainElement.clientHeight;
        var cardWidth = width / 2;
        var cardHeight = height / 2;
        var sideWidth = height / 2;
        var sideHeight = width / 2;
        var cards = playersElement.getElementsByTagName("section");
        var centerLefts;
        var centerTops;
        var sideways;
        var rotateCard;
        var cardRotation;
        var i;

        if (!width || !height || cards.length !== 4) {
            layoutWarning = "Unable to size the table layout in this browser.";
            return;
        }

        layoutWarning = "";
        playersElement.style.position = "absolute";
        playersElement.style.left = "0";
        playersElement.style.top = "0";
        playersElement.style.width = "100%";
        playersElement.style.height = "100%";

        if (layoutMode === "all-upright" || layoutMode === "all-sideways") {
            centerLefts = [width * 0.25, width * 0.75, width * 0.75, width * 0.25];
            centerTops = [height * 0.25, height * 0.25, height * 0.75, height * 0.75];
            sideways = layoutMode === "all-sideways";
            rotateCard = sideways !== (window.innerWidth <= window.innerHeight);
            cardRotation = rotateCard ? (sideways ? "rotate(90deg)" : "rotate(-90deg)") : "none";

            for (i = 0; i < cards.length; i += 1) {
                setCardPosition(
                    cards[i],
                    centerLefts[i] - (rotateCard ? sideWidth : cardWidth) / 2,
                    centerTops[i] - (rotateCard ? sideHeight : cardHeight) / 2,
                    rotateCard ? sideWidth : cardWidth,
                    rotateCard ? sideHeight : cardHeight,
                    cardRotation
                );
            }
            return;
        }

        setCardPosition(
            cards[0],
            0,
            0,
            cardWidth,
            cardHeight,
            "rotate(180deg)"
        );
        if (layoutMode === "rotated") {
            setCardPosition(
                cards[1],
                width * 0.75 - sideWidth / 2,
                height * 0.25 - sideHeight / 2,
                sideWidth,
                sideHeight,
                "rotate(-90deg)"
            );
        } else {
            setCardPosition(cards[1], width / 2, 0, cardWidth, cardHeight, "rotate(180deg)");
        }
        setCardPosition(
            cards[2],
            width / 2,
            height / 2,
            cardWidth,
            cardHeight,
            "none"
        );
        if (layoutMode === "rotated") {
            setCardPosition(
                cards[3],
                width * 0.25 - sideWidth / 2,
                height * 0.75 - sideHeight / 2,
                sideWidth,
                sideHeight,
                "rotate(90deg)"
            );
        } else {
            setCardPosition(cards[3], 0, height / 2, cardWidth, cardHeight, "none");
        }
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function showStatus(message) {
        var status = message || storageWarning || layoutWarning || "Game state is ready.";

        statusElement.textContent = status;
        statusElement.className = storageWarning || layoutWarning ? "status status-warning" : "status";
        statusElement.hidden = status === "Game state is ready.";
    }

    function getSavedGame(parsed) {
        var i;

        if (!parsed || parsed.version !== 1 || !window.MTGCounter.isValidState(parsed.state) ||
            Object.prototype.toString.call(parsed.undoStack) !== "[object Array]" ||
            parsed.undoStack.length > window.MTGCounter.maxUndoSteps ||
            (parsed.layoutMode !== undefined && parsed.layoutMode !== "rotated" &&
                parsed.layoutMode !== "face-to-face" && parsed.layoutMode !== "all-upright" &&
                parsed.layoutMode !== "all-sideways")) {
            return false;
        }

        for (i = 0; i < parsed.undoStack.length; i += 1) {
            if (!window.MTGCounter.isValidState(parsed.undoStack[i])) {
                return false;
            }
        }

        return true;
    }

    function loadGame() {
        var saved;

        state = window.MTGCounter.createInitialState();
        try {
            storage = window.localStorage;
            saved = storage.getItem(STORAGE_KEY);
        } catch (error) {
            storageWarning = "On-device saving is unavailable in this browser. Keep this page open during the game.";
            return;
        }

        if (!saved) {
            return;
        }

        try {
            saved = JSON.parse(saved);
        } catch (error) {
            storageWarning = "Saved game data could not be read; a fresh game has started.";
            return;
        }

        if (!getSavedGame(saved)) {
            storageWarning = "Saved game data was invalid; a fresh game has started.";
            return;
        }

        state = saved.state;
        undoStack = saved.undoStack;
        layoutMode = saved.layoutMode || "rotated";
    }

    function saveGame() {
        if (!storage) {
            showStatus();
            return;
        }

        try {
            storage.setItem(STORAGE_KEY, JSON.stringify({
                version: 1,
                state: state,
                undoStack: undoStack,
                layoutMode: layoutMode
            }));
        } catch (error) {
            storageWarning = "Could not save this game. Keep this page open or check available storage.";
        }
        showStatus();
    }

    function renderPlayers() {
        var html = "";
        var summary;
        var i;
        var j;

        for (i = 0; i < state.players.length; i += 1) {
            html += '<section class="player-card" aria-label="' + escapeHtml(state.players[i].name) + '">';
            html += '<div class="player-name-display">' + escapeHtml(state.players[i].name) + '</div>';
            html += '<div class="life-controls">';
            html += '<button type="button" class="counter-button" data-action="life" data-player="' + i +
                '" data-delta="-1" aria-label="Lose 1 life">-</button>';
            html += '<div class="life-total" aria-label="' + escapeHtml(state.players[i].name) +
                ' life total">' + state.players[i].life + '</div>';
            html += '<button type="button" class="counter-button" data-action="life" data-player="' + i +
                '" data-delta="1" aria-label="Gain 1 life">+</button>';
            html += '</div>';
            summary = [];
            if (state.players[i].poison > 0) {
                summary.push("Poison " + state.players[i].poison);
            }
            for (j = 0; j < state.players.length; j += 1) {
                if (j !== i && state.commanderDamage[j][i] > 0) {
                    summary.push("Cmd " + escapeHtml(state.players[j].name) + " " +
                        state.commanderDamage[j][i]);
                }
            }
            if (summary.length) {
                html += '<div class="counter-summary">' + summary.join(" · ") + '</div>';
            }
            html += '</section>';
        }

        playersElement.innerHTML = html;
    }

    function renderPlayerNameControls() {
        var html = "";
        var i;

        for (i = 0; i < state.players.length; i += 1) {
            html += '<div class="player-name-row"><label for="player-name-' + i + '">' +
                escapeHtml(state.players[i].name) + '</label>';
            html += '<input class="player-name-input" id="player-name-' + i +
                '" type="text" maxlength="20" data-name-player="' + i + '" value="' +
                escapeHtml(state.players[i].name) + '"></div>';
        }

        playerNameControlsElement.innerHTML = html;
    }

    function renderPoisonControls() {
        var html = "";
        var i;

        for (i = 0; i < state.players.length; i += 1) {
            html += '<div class="poison-control-row"><strong>' + escapeHtml(state.players[i].name) +
                '</strong><span>Poison ' + state.players[i].poison + '</span>';
            html += '<button type="button" class="small-button" data-action="poison" data-player="' + i +
                '" data-delta="-1" aria-label="Remove one poison counter from ' +
                escapeHtml(state.players[i].name) + '">-</button>';
            html += '<button type="button" class="small-button" data-action="poison" data-player="' + i +
                '" data-delta="1" aria-label="Add one poison counter to ' +
                escapeHtml(state.players[i].name) + '">+</button></div>';
        }

        poisonControlsElement.innerHTML = html;
    }

    function renderSelectors() {
        var from = parseInt(fromSelect.value, 10);
        var to = parseInt(toSelect.value, 10);
        var html = "";
        var i;

        for (i = 0; i < state.players.length; i += 1) {
            html += '<option value="' + i + '">' + escapeHtml(state.players[i].name) + '</option>';
        }

        fromSelect.innerHTML = html;
        toSelect.innerHTML = html;
        fromSelect.value = isNaN(from) ? "0" : String(from);
        toSelect.value = isNaN(to) ? "1" : String(to);

        if (fromSelect.value === toSelect.value) {
            damageValue.textContent = "—";
            document.getElementById("damage-minus").disabled = true;
            document.getElementById("damage-plus").disabled = true;
            document.getElementById("damage-hint").textContent =
                "Choose two different players. Commander damage is tracked by source and target.";
        } else {
            document.getElementById("damage-minus").disabled = false;
            document.getElementById("damage-plus").disabled = false;
            damageValue.textContent = state.commanderDamage[parseInt(fromSelect.value, 10)]
                [parseInt(toSelect.value, 10)];
            document.getElementById("damage-hint").textContent =
                state.players[parseInt(fromSelect.value, 10)].name + " to " +
                state.players[parseInt(toSelect.value, 10)].name;
        }
    }

    function render() {
        renderPlayers();
        renderPlayerNameControls();
        renderPoisonControls();
        renderSelectors();
        renderOptions();
        layoutTable();
        undoButton.disabled = undoStack.length === 0;
        showStatus();
    }

    function renderOptions() {
        document.getElementById("layout-rotated").setAttribute(
            "aria-pressed",
            layoutMode === "rotated" ? "true" : "false"
        );
        document.getElementById("layout-face-to-face").setAttribute(
            "aria-pressed",
            layoutMode === "face-to-face" ? "true" : "false"
        );
        document.getElementById("layout-all-upright").setAttribute(
            "aria-pressed",
            layoutMode === "all-upright" ? "true" : "false"
        );
        document.getElementById("layout-all-sideways").setAttribute(
            "aria-pressed",
            layoutMode === "all-sideways" ? "true" : "false"
        );
    }

    function showSettingsPage(pageId) {
        var pageIds = [
            "settings-home",
            "player-names-page",
            "counters-page",
            "layout-page"
        ];
        var i;

        for (i = 0; i < pageIds.length; i += 1) {
            document.getElementById(pageIds[i]).hidden = pageIds[i] !== pageId;
        }
    }

    function chooseLayout(mode) {
        if (mode !== "rotated" && mode !== "face-to-face" &&
            mode !== "all-upright" && mode !== "all-sideways") {
            showStatus("Choose a supported player layout.");
            return;
        }

        layoutMode = mode;
        saveGame();
        layoutTable();
        renderOptions();
    }

    function recordChange(type, source, target, delta) {
        try {
            if (window.MTGCounter.changeWithUndo(state, undoStack, type, source, target, delta)) {
                saveGame();
                render();
            }
        } catch (error) {
            showStatus(error.message);
        }
    }

    function handlePlayerClick(event) {
        var target = event.target;
        var action;
        var player;
        var delta;

        while (target && target !== playersElement && !target.getAttribute("data-action")) {
            target = target.parentNode;
        }
        if (!target || target === playersElement) {
            return;
        }

        action = target.getAttribute("data-action");
        player = parseInt(target.getAttribute("data-player"), 10);
        delta = parseInt(target.getAttribute("data-delta"), 10);
        recordChange(action, player, null, delta);
    }

    function handlePlayerName(event) {
        var target = event.target;
        var player;
        var name;

        if (!target.getAttribute("data-name-player")) {
            return;
        }

        player = parseInt(target.getAttribute("data-name-player"), 10);
        name = target.value.replace(/^\s+|\s+$/g, "");
        if (!name) {
            showStatus("Player names cannot be blank.");
            renderPlayers();
            return;
        }

        state.players[player].name = name.substring(0, 20);
        saveGame();
        render();
    }

    function handleCommanderChange(delta) {
        var from = parseInt(fromSelect.value, 10);
        var to = parseInt(toSelect.value, 10);

        if (from === to) {
            showStatus("Choose two different players for commander damage.");
            return;
        }
        recordChange("commanderDamage", from, to, delta);
    }

    function undo() {
        var previous = window.MTGCounter.undoLast(undoStack);

        if (previous) {
            state = previous;
            saveGame();
            render();
        }
    }

    function startNewGame(keepPlayerNames) {
        var names = [];
        var i;

        if (keepPlayerNames) {
            for (i = 0; i < state.players.length; i += 1) {
                names.push(state.players[i].name);
            }
        }

        state = window.MTGCounter.resetGame();
        for (i = 0; i < names.length; i += 1) {
            state.players[i].name = names[i];
        }
        undoStack = [];
        resetDialog.hidden = true;
        saveGame();
        render();
    }

    configureAppOrientation();
    loadGame();
    render();

    playersElement.addEventListener("click", handlePlayerClick);
    poisonControlsElement.addEventListener("click", handlePlayerClick);
    playerNameControlsElement.addEventListener("change", handlePlayerName);
    fromSelect.addEventListener("change", renderSelectors);
    toSelect.addEventListener("change", renderSelectors);
    document.getElementById("damage-minus").addEventListener("click", function () {
        handleCommanderChange(-1);
    });
    document.getElementById("damage-plus").addEventListener("click", function () {
        handleCommanderChange(1);
    });
    undoButton.addEventListener("click", undo);
    document.getElementById("reset").addEventListener("click", function () {
        resetDialog.hidden = false;
    });
    document.getElementById("settings-open").addEventListener("click", function () {
        renderOptions();
        renderPlayerNameControls();
        renderPoisonControls();
        showSettingsPage("settings-home");
        optionsDialog.hidden = false;
    });
    document.getElementById("player-names-open").addEventListener("click", function () {
        renderPlayerNameControls();
        showSettingsPage("player-names-page");
    });
    document.getElementById("counters-open").addEventListener("click", function () {
        renderPoisonControls();
        showSettingsPage("counters-page");
    });
    document.getElementById("layout-open").addEventListener("click", function () {
        renderOptions();
        showSettingsPage("layout-page");
    });
    document.getElementById("player-names-back").addEventListener("click", function () {
        showSettingsPage("settings-home");
    });
    document.getElementById("counters-back").addEventListener("click", function () {
        showSettingsPage("settings-home");
    });
    document.getElementById("layout-back").addEventListener("click", function () {
        showSettingsPage("settings-home");
    });
    document.getElementById("commander-open").addEventListener("click", function () {
        returnToSettings = true;
        optionsDialog.hidden = true;
        commanderDialog.hidden = false;
    });
    document.getElementById("close-commander").addEventListener("click", function () {
        commanderDialog.hidden = true;
        if (returnToSettings) {
            optionsDialog.hidden = false;
            showSettingsPage("counters-page");
            returnToSettings = false;
        }
    });
    commanderDialog.addEventListener("click", function (event) {
        if (event.target === commanderDialog) {
            commanderDialog.hidden = true;
            if (returnToSettings) {
                optionsDialog.hidden = false;
                showSettingsPage("counters-page");
                returnToSettings = false;
            }
        }
    });
    document.getElementById("close-options").addEventListener("click", function () {
        optionsDialog.hidden = true;
    });
    document.getElementById("layout-rotated").addEventListener("click", function () {
        chooseLayout("rotated");
    });
    document.getElementById("layout-face-to-face").addEventListener("click", function () {
        chooseLayout("face-to-face");
    });
    document.getElementById("layout-all-upright").addEventListener("click", function () {
        chooseLayout("all-upright");
    });
    document.getElementById("layout-all-sideways").addEventListener("click", function () {
        chooseLayout("all-sideways");
    });
    optionsDialog.addEventListener("click", function (event) {
        if (event.target === optionsDialog) {
            optionsDialog.hidden = true;
        }
    });
    document.getElementById("cancel-reset").addEventListener("click", function () {
        resetDialog.hidden = true;
    });
    document.getElementById("confirm-reset-keep-names").addEventListener("click", function () {
        startNewGame(true);
    });
    document.getElementById("confirm-reset").addEventListener("click", function () {
        startNewGame(false);
    });
    window.addEventListener("resize", function () {
        configureAppOrientation();
        layoutTable();
        showStatus();
    });
}());
