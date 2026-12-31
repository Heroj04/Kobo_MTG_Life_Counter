# Kobo Commander Life Counter

An offline four-player Commander counter for Kobo eReaders. It is a small local web app opened from NickelMenu's built-in browser.

## Features

- Four players, each starting at 40 life.
- Large centered life totals with edge buttons that add or remove one life; life can go below zero.
- Poison counters and directional commander damage, both clamped at zero.
- Undo the latest counter change (up to 50 actions).
- Player names and game state saved in the browser's local storage when available.
- New-game confirmation offers a full reset or a counters-only reset that keeps player names; both clear undo history.
- Automatically rotates the play surface into a landscape table while the Kobo remains in portrait, with one player in each corner.
- The four player panels meet edge-to-edge to use the whole play area.
- The centered Settings button opens short Player names, Counters, and Player orientation pages, plus Undo and New game actions.
- Player cards show poison and incoming commander damage only when those counters are nonzero.
- Four saved layouts: one player facing each direction, two on each side facing inward, or all players facing the same direction with card text upright or sideways.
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

- Tap the centered Settings button to edit player names; changes are saved when you leave a field.
- Use the `-` and `+` buttons at each card's edges to change life by one; the corner player areas rotate so the controls face those seats.
- Tap the centered **Settings** button, then choose **Player names**, **Counters**, or **Player orientation**. Undo and New game are available on the Settings home page.
- Choose **Rotated** (one player facing each direction), **Face-to-face** (two players on each side facing inward), **All upright**, or **All sideways** in Settings. The last two keep every player's text facing the same way, either upright or turned 90 degrees. Each layout choice is saved.
- In **Commander damage**, choose the commander owner and the player they damaged, then tap +1 or -1. Player cards show each opponent's nonzero commander damage received.
- Damage is grouped by attacking player and assumes one commander per player; partner commanders are not tracked separately.
- **Undo** reverses the most recent counter change. Name edits are not part of undo.
- **New game** opens a confirmation to reset everything or reset counters while keeping player names; either choice clears undo history.

## Compatibility notes

This app does not install or modify NickelMenu. Behavior of local files, JavaScript, and persistent browser storage should be verified on the target firmware. The project was not run on a physical Kobo during development.

## Development checks

Run the focused counter and layout tests with `node --test tests/counter.test.js tests/app.test.js`.
