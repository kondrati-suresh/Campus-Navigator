# Campus Navigator

Find a classroom, plan a route between floors, or check whether a quiet study space has seats. Campus Navigator runs in a browser and as an offline Android app.

**[Open the live demo](https://kondrati-suresh.github.io/Campus-Navigator/)** · [Android builds](https://github.com/kondrati-suresh/Campus-Navigator/actions/workflows/android.yml) · [Room QR codes](docs/qr/README.md) · [Roadmap](ROADMAP.md) · [Contribute](CONTRIBUTING.md)

[![Rowan Hall ground floor with a searchable room list, the Library selected, and 12 of 24 seats free](docs/screenshots/map.png)](https://kondrati-suresh.github.io/Campus-Navigator/)

## Take a one-minute tour

1. Open the [Study Lounge](https://kondrati-suresh.github.io/Campus-Navigator/#room=106) and choose **Directions**. The route starts at the main entrance.
2. Select **Step-free route** to switch from the stairs to the lift. Choose **Show Floor 1** to see the rest of the walk.
3. End the route, open **Study spaces**, then select **Quiet** and **Available**. Pick a room and check in. Moving to another room releases your previous seat.
4. Choose **Ask** and try “Where is the design lab?” or “Which quiet rooms have seats?” The directory matches room names, numbers, floors and amenities on your device.

Rowan Hall is a **fictional two-floor building** with 17 mapped locations and six study spaces. Room capacities, starting occupancy and walking distances are examples. The map does not track your position or measure occupancy at a real campus.

## Screenshots

![Step-free directions from the main entrance to the Study Lounge, with the second floor segment highlighted](docs/screenshots/route.png)

<p align="center">
  <img src="docs/screenshots/mobile.png" width="36%" alt="Ground floor map and Library details at phone width">
  <img src="docs/screenshots/study.png" width="36%" alt="Study spaces across both floors with seat counts and filters at phone width">
</p>

Screenshots captured from the running web app at desktop and phone widths.

## Run it

| Mode | How to start | Where check-ins live |
| --- | --- | --- |
| Browser | Open the [hosted demo](https://kondrati-suresh.github.io/Campus-Navigator/) or open [index.html](app/src/main/assets/index.html) from a local checkout in a modern browser. | The browser profile, using local storage when available. |
| Android | Install a [debug build](https://github.com/kondrati-suresh/Campus-Navigator/actions/workflows/android.yml) or build locally. | The app's WebView storage. The app needs no network, camera or location permissions. |
| Shared demo | Run `node server/index.js` with Node.js 22+ and open [localhost](http://127.0.0.1:4173). | In memory on the local server, shared across browser profiles on the same computer. |

The browser and Android app use the same HTML, CSS and JavaScript. No API keys, package installation or sign-in are needed to run the browser version. The [printable QR codes](docs/qr/README.md) open rooms in the hosted browser demo. Scanning a code leaves check-in up to you.

For a shared occupancy example, open the local server in a normal window and a private window. Check in using one window and watch the other update within six seconds. Inactive sessions expire after 30 minutes. Restarting the server resets the counts. See [how shared check-ins work](server/README.md).

### Android

Use Android Studio or JDK 17 with Android SDK platform 36 and Build Tools 36.0.0. Set `ANDROID_HOME` or configure `sdk.dir` in `local.properties`. The Gradle wrapper downloads build dependencies on first use.

```sh
# macOS or Linux
./gradlew :app:assembleDebug

# Windows PowerShell
.\gradlew.bat :app:assembleDebug
```

Find the debug APK at `app/build/outputs/apk/debug/app-debug.apk`. The minimum Android version is 8.0 (API 26). Use an up-to-date Android System WebView. To get a build from GitHub, open a successful **Android debug build** run and download the **campus-navigator-debug** artifact while signed in. These builds are for testing.

## How it works

- [Room model and routing](app/src/main/assets/campus.js) defines the room geometry, capacity and amenities. Each floor has a central corridor. Cross-floor trips compare the distances via the stairs and lift. Step-free trips use the lift.
- [Floor plan](app/src/main/assets/floor-plan.js) draws the rooms, clickable targets and route in the same SVG coordinate system.
- [Local directory](app/src/main/assets/directory.js) interprets supported questions and ranks matches by available seats.
- [Shared server](server/index.js) handles one seat per browser session and checks capacity before moving a check-in.

Run `node --test` at the repository root with Node.js 22+ to check the map, routes, room search, directory answers and shared check-ins. The [contribution guide](CONTRIBUTING.md) includes browser checks and instructions for editing rooms.

## License

[MIT](LICENSE) © 2026 Kondrati Suresh.
