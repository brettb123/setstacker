# Running SetStacker Locally

Instructions for running the SetStacker PWA in a browser on your machine for testing.

## Requirements

- Python 3 (ships with macOS; check with `python3 --version`)
- A modern browser (Chrome, Edge, Firefox, or Safari)

No build step or `npm install` is needed. The app is plain HTML, CSS, and JavaScript.

## Start the server

From the project root (the folder containing `index.html`):

```bash
cd /Users/brett/src/setstacker
python3 -m http.server 8000
```

Leave this terminal open while you test. Press `Ctrl+C` to stop the server.

Then open **http://localhost:8000** in your browser.

> **Important:** Use the server. Opening `index.html` directly from the file system (`file://`) will not work, because the app loads its routines from `routines/config.json` and `routines/*.json` with `fetch()`, and the service worker requires an HTTP origin.

### Use a different port

If port 8000 is already in use, pick another one:

```bash
python3 -m http.server 8080
```

Then open **http://localhost:8080**.

## Test the PWA features

`localhost` counts as a secure origin, so the service worker and install prompt work without HTTPS.

- **Service worker:** In Chrome or Edge, open DevTools (`Cmd+Option+I`) → **Application** → **Service Workers** to confirm `sw.js` is registered and activated.
- **Install prompt:** In Chrome or Edge, use the install icon in the address bar, or open the menu → **Install SetStacker**. Check **Application** → **Manifest** for any manifest errors.
- **Offline mode:** In DevTools → **Network**, set throttling to **Offline** and reload. The app shell should still load.

## Testing your changes

The service worker caches the app shell (`index.html`, `src/*.js`, `manifest.json`) with a cache-first strategy. Because of this, edits to those files may not appear on a normal refresh. Routines under `routines/` are network-first, so changes there show up right away.

To force fresh files while developing:

1. Open DevTools → **Application** → **Service Workers**. (In Chrome, the tab is named **Application**. If you don't see it, click the **»** at the right end of the DevTools tab bar, or press `Cmd+Shift+P` in DevTools and type "Show Application".)
2. Check **Update on reload**, or click **Unregister**.
3. Hard-refresh the page (`Cmd+Shift+R`).

You can also turn off caching for the session: DevTools → **Network** → check **Disable cache**. Keep DevTools open while you test.

Routines are JSON files. To add one:

1. Add your JSON file to `routines/`.
2. Add its ID to the `routines` array in `routines/config.json`.
3. Refresh the app and tap **Start** on the home screen.

## Resetting local data

Workout history is stored in the browser's localStorage for the origin `http://localhost:8000`. It is separate from your deployed site and from other ports. To clear it, use DevTools → **Application** → **Local Storage** → select the origin → **Clear All**, or use the in-app export before clearing so you keep a backup.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Blank page or routines don't load | Confirm you started the server from the project root and are using `http://localhost:...`, not `file://`. |
| `Address already in use` | Another process is on that port. Use a different port or stop the other process. |
| Old version still showing after edits | Clear the service worker and cache (see **Testing your changes**). |
| Service worker not registering | Check the DevTools Console for errors. Make sure you're on `localhost` or HTTPS. |
| Routine JSON not appearing | Validate the JSON (for example, with `python3 -m json.tool routines/your-file.json`) and confirm its ID is in `config.json`. |
| Mobile device can't reach `localhost` | Use your Mac's LAN IP instead (for example, `http://192.168.1.20:8000`). Service worker features need HTTPS there, so use a tunnel or deploy for full PWA testing on a phone. |

## Stopping the server

Press `Ctrl+C` in the terminal running `python3 -m http.server`.
