# Contributing to Campus Navigator

Good first changes include adding a directory synonym, improving a room label at small screen sizes, or writing a test for a route that puzzled you.

## Get started

1. Fork the repository and clone your fork. Create a branch with `git switch -c improve-room-search`.
2. Open `app/src/main/assets/index.html` directly in a modern browser. No build step is required.
3. With Node.js 22 or newer, run `node --test` from the project root.
4. For shared counts, run `node server/index.js` and open [the local demo](http://127.0.0.1:4173) in two browser profiles. See [server setup](server/README.md).
5. For Android changes, follow the [build instructions](README.md#android). The app and browser use the same files in `app/src/main/assets/`.

## Edit a room

Find the corresponding `room(...)` call in [campus.js](app/src/main/assets/campus.js). Keep existing IDs stable because saved check-ins and QR links use them. The current sample places doors on the north or south wall of a single horizontal corridor on each floor. Changing that assumption also requires changes to routing and rendering.

For a new study room, set a positive capacity, a starting count between zero and capacity, and an array of amenities. Check its position in [floor-plan.js](app/src/main/assets/floor-plan.js), its results in [directory.js](app/src/main/assets/directory.js), and any affected [room links](docs/qr/README.md). Use fictional or authorized public data. Keep restricted plans, credentials, signing keys and personal records out of commits.

## Verify a change

Run `node --test` and include a regression test for behavior changes. For interface changes, try the affected steps at desktop and phone widths.

- Search for `106`, start directions from the main entrance and switch to **Step-free route**. Follow both floor segments.
- In **Study spaces**, apply **Quiet** and **Available**. Check in, refresh, move to another room, then check out.
- Open the full room `103`. Check-in should be disabled.
- Open a QR link. Confirm that it selects a room without checking you in.
- Use the keyboard to select a map room, open **Ask**, choose an answer and close the dialog.
- For changes to shared counts, compare two independent browser profiles against the local server.

## Submit a change

Open a pull request against `main`. Explain the problem, what changed and how you checked it. Include before and after screenshots for visual changes, and mention anything you could not test. Keep unrelated edits in separate pull requests.

For bugs, [open an issue](https://github.com/kondrati-suresh/Campus-Navigator/issues/new) with the device, OS, browser or WebView version, steps, expected result and actual result. Remove personal information from screenshots and logs.

Contributions are shared under the repository's [MIT license](LICENSE).
