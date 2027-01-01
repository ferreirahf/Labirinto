# Labirinto · v1.7.0

A standalone, offline-capable maze game for iPhone and iPad by Helder Ferreira. The entire editable web app is in `dist/`. There is no build step, backend, package install or external asset dependency.

## Run locally

From the folder containing this README, run

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open http://localhost:8080/ in a browser. Use the arrow keys, swipes or buttons. Tap **Começar**, then choose **Jogar** or **Definições**. The first gesture enables audio.

For an iPhone or iPad, serve the contents of `dist/` on an HTTPS static host. Open the URL in Safari, add it to the Home Screen, launch once online and wait for **Disponível offline**. Test an offline relaunch. A file preview or an embedded chat preview may lack service workers or WebGL.

## Continue development

Read CLAUDE.md for the code map, project decisions, known limitations and release checklist. Run `node tests/smoke.cjs` with Node.js 20+ for a dependency-free check.

The game files match the published v1.7.0 snapshot. Hosting credentials, Git history, local player data and service caches are excluded. This package can be edited and hosted independently. The current deployment is https://labirinto.lustrouspark17.chatgpt.site/
