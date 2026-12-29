# Shared check-ins on one computer

Run the demo from the repository root with Node.js 22 or newer. No packages, accounts or keys are required.

```sh
node server/index.js
```

Open [the local app](http://127.0.0.1:4173) in a normal window and a private window. Check in at the Library in one, then watch the available count fall in the other. Check out or move to another study room to release the seat. Tabs in the same browser profile share one check-in.

The server binds to `127.0.0.1` only. Set the `PORT` environment variable to choose another port. Stop it with Ctrl+C.

## What the server stores

The counts start with the fictional [Rowan Hall data](../app/src/main/assets/campus.js). A session cookie links a browser to one study room. The server keeps an anonymous identifier, the room code and the time of the last status request or check-in in memory. A check-in expires after 30 minutes without activity. Restarting the process clears every check-in.

Room searches and directory questions run in the browser. The server neither receives those questions nor connects to an external service. Static copies and the Android app use their own local counts.

## API

| Request | Behavior |
| --- | --- |
| `GET /api/status` | Returns `occupied` totals by study room code, plus `current` for this browser or `null`. |
| `POST /api/check-in` with `{"id":"G01"}` | Checks in or moves to the Library and returns updated status. A full room returns HTTP 409 with the previous check-in preserved. |
| `POST /api/check-in` with `{"id":null}` | Checks out and returns updated status. |

Send POST requests with `Content-Type: application/json`. The demo has no campus authentication, persistent database or sensor feed. Keep it local.

Run `node --test tests/server.test.js tests/directory.test.js` to check room availability, session expiry, simultaneous requests for the last seat, input validation and directory answers.
