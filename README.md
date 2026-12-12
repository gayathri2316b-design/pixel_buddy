<<<<<<< HEAD
# Pixel Buddy

Interactive retro pixel-art pet project featuring both:
1. **Web Pixel Cat (`web/`)** — Pure HTML, CSS, and JavaScript version of **Mochi the Pixel Cat** with Web Audio synthesized sound effects.
2. **Windows Desktop Pet (`main.js`, `src/`, `renderer/`)** — Transparent, always-on-top Electron floating buddy with Cat, Slime, and Robot characters.

## Project Structure

```text
pixel_buddy/
├── .editorconfig           # Editor formatting rules
├── .env.example            # Environment variables template (HOST, PORT)
├── .gitignore              # Ignored artifacts (node_modules, .env, dist)
├── package.json            # Scripts: dev, start, check, test
├── main.js                 # Electron desktop pet main process
├── preload.js              # Electron IPC preload bridge
├── web/                    # Pure HTML/CSS/JS Pixel Cat web app
│   ├── index.html
│   ├── styles.css
│   ├── sprites.js
│   ├── sound.js
│   └── app.js
├── src/                    # Shared desktop pet sprite & engine modules
│   ├── sprites.js
│   ├── buddyEngine.js
│   └── trayIcon.js
├── renderer/               # Electron floating buddy & customizer windows
│   ├── buddy.html / buddy.js
│   └── customizer.html / customizer.js
├── scripts/                # Dev tooling
│   ├── dev-server.js       # Zero-dependency local server for web/
│   └── check.js            # JS syntax checker across the project
└── tests/                  # Automated tests
    ├── buddy.test.js
    ├── web.test.js
    └── run.js
```

## Environment Setup

1. Ensure **Node.js** (v18+) and **npm** are installed, then install dependencies:
   ```powershell
   npm install
   ```
2. (Optional) Copy `.env.example` to `.env` if you want to customize the local web server host or port:
   ```powershell
   Copy-Item .env.example .env
   ```

## Available Commands

- **Run Web Pixel Cat dev server** (`http://127.0.0.1:3000`):
  ```powershell
  npm run dev
  ```
- **Run Windows Desktop Pet (Electron)**:
  ```powershell
  npm start
  ```
- **Run all tests**:
  ```powershell
  npm test
  ```
- **Run JS syntax checks**:
  ```powershell
  npm run check
  ```
=======
# pixel_buddy
A cute pixel-art virtual pet game built with HTML, CSS and JavaScript.
>>>>>>> 683238fa6b1bf389d2126ce9a8aa09415568f10b
