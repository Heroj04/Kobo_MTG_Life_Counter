# Kobo Commander Life Counter

An offline four-player Commander counter for Kobo eReaders. It is a small local web app opened from NickelMenu's built-in browser.

## Features

- Four players, each starting at 40 life.
- Life total buttons for -5, -1, +1, and +5; life can go below zero.
- Poison counters and directional commander damage, both clamped at zero.
- Undo the latest counter change (up to 50 actions).
- Player names and game state saved in the browser's local storage when available.
- A confirmed new-game flow clears counters, names, and undo history.
- Automatically rotates the play surface into a landscape table while the Kobo remains in portrait, with one player in each corner.
- The four player panels meet edge-to-edge to use the whole play area.
- Commander damage selectors are tucked into a popup opened from the toolbar.
- Options switch between one player facing each direction or two players on each side facing inward, with panel bottoms toward the outer edges; the choice is saved.
- High-contrast layout with large touch controls and no network requests.

## Install

1. Connect the Kobo to a computer and open its USB storage.
2. Copy `index.html`, `app.js`, `counter.js`, and `styles.css` to `.adds/mtg-commander/`, creating the folder if needed.
3. Open `.adds/nm/config` in a text editor and add both entries from [`nickelmenu.conf`](./nickelmenu.conf). If you use another folder name, edit the `file:///mnt/onboard/...` URL in the main-menu entry to match.
4. Safely eject the Kobo. NickelMenu normally reloads configuration changes without a reboot; if the new entry does not show, reboot and check NickelMenu's own error item/log.
5. From the NickelMenu menu, select **Commander Counter** while the Kobo is in portrait. The page rotates its play surface into a landscape table, with each player area in a corner and facing that seat.
6. To exit the browser, open its menu and tap **Quit**. The browser-menu entry in `nickelmenu.conf` adds it.

The config uses NickelMenu's documented `nickel_browser` action with a custom URL. The local `file:///mnt/onboard/` URL and browser storage behavior still need confirmation on the actual device/firmware. On first launch, test the life buttons, refresh the page, and check whether the values persisted. If the browser reports a storage warning, the counter remains usable while the page stays open, but refreshes may discard the active game.

NickelMenu's [website and documentation](https://pgaskin.net/NickelMenu/) describe custom-URL browser launching and recent firmware compatibility. The published tested range currently ends at firmware 4.31, so your 4.46.x firmware is newer than that test range; verify the menu action on-device before relying on it.

## Use

- Tap a player's name to edit it; changes are saved when you leave the field.
- Use the life and poison buttons on each player card.
- Use **-5** for larger life reductions; the corner player areas rotate so their controls face those seats.
- Tap **Options** to choose **Rotated** (one facing each direction) or **Face-to-face** (two players on each side facing inward). Both layouts keep panel bottoms toward the outer edges without overlapping.
- Tap **Commander damage** in the toolbar to open its popup. Choose the commander owner and the player they damaged, then tap +1 or -1. The cards list each opponent's commander damage received.
- Damage is grouped by attacking player and assumes one commander per player; partner commanders are not tracked separately.
- **Undo** reverses the most recent counter change. Name edits are not part of undo.
- **New game** opens a confirmation before clearing the current game.

## Compatibility notes

This app does not install or modify NickelMenu. Behavior of local files, JavaScript, and persistent browser storage should be verified on the target firmware. The project was not run on a physical Kobo during development.

## Development checks

Run the focused counter and layout tests with `node --test tests/counter.test.js tests/app.test.js`.
