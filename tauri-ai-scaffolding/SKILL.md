# Tauri v2 AI Agent Skills Document

This document serves as a standard operating procedure for AI coding assistants working on Tauri v2 projects. By following these guidelines, you can implement common features (like Drag & Drop, File Read/Write, Asset Reading, and Styling with Tailwind v4) correctly the first time without excessive trial and error.

## Table of Contents
1. [Core Principles](#1-core-principles)
2. [Styling: Tailwind CSS v4](#2-styling-tailwind-css-v4)
3. [File System Operations: Read & Write](#3-file-system-operations-read--write)
4. [File System Operations: Asset Read](#4-file-system-operations-asset-read)
5. [Window Drag & Drop](#5-window-drag--drop)

---

## 1. Core Principles

- **Tauri v2 Only:** Ensure all configurations and API calls use Tauri v2 specifications. Do not use v1 allowlists or deprecated keys.
- **Capabilities over Allowlists:** Tauri v2 relies on capabilities defined in `src-tauri/capabilities/`. Make sure permissions are explicitly granted in these JSON files.
- **Plugins:** Many core features (fs, opener, dialog) are now separate plugins in v2. You must:
  1. Add the Rust crate dependency (`tauri-plugin-fs`).
  2. Initialize it in `src-tauri/src/lib.rs` (e.g., `builder.plugin(tauri_plugin_fs::init())`).
  3. Add the JS package dependency (`@tauri-apps/plugin-fs`).
  4. Enable the capability in `capabilities/default.json` (e.g., `"fs:default"`).
- **Graceful Degradation:** Always implement a guard in the frontend to check if the app is running inside Tauri (`import { isTauri } from '@tauri-apps/api/core'`). If not, the web code should fail gracefully or mock the behavior.

---

## 2. Styling: Tailwind CSS v4

Tailwind CSS v4 simplifies configuration drastically compared to v3.

**Installation & Setup:**
1. Install dependencies: `npm install tailwindcss @tailwindcss/vite`
2. Configure Vite (`vite.config.ts` or `vite.config.js`):
   ```javascript
   import { defineConfig } from 'vite';
   import tailwindcss from '@tailwindcss/vite';

   export default defineConfig({
     plugins: [
       tailwindcss(),
       // ... other plugins like react()
     ],
     // ...
   });
   ```
3. Import Tailwind in your main CSS file (`src/style.css` or `src/index.css`):
   ```css
   @import "tailwindcss";
   ```
4. **No `tailwind.config.js` is required for basic setups in v4.**

---

## 3. File System Operations: Read & Write

**Setup:**
1. Rust: `cargo add tauri-plugin-fs` in `src-tauri/`.
2. Rust initialization: In `src-tauri/src/lib.rs`, add `.plugin(tauri_plugin_fs::init())`.
3. JS: `npm install @tauri-apps/plugin-fs`.
4. Capabilities (`src-tauri/capabilities/default.json`): Add `"fs:default"` to the `"permissions"` array.

**Usage (JS/TS):**
```typescript
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';

// Read
const contents = await readTextFile('/path/to/file.txt');

// Write
await writeTextFile('/path/to/file.txt', 'Hello Tauri!');
```

---

## 4. File System Operations: Asset Read

To load local files as assets (e.g., displaying an image from the user's disk directly in an `<img>` tag without reading its bytes into memory), use the custom protocol `tauri://` via `convertFileSrc`.

**Setup:**
Ensure `core:protocol-asset` permission is enabled in capabilities if you are reading arbitrary paths. If using it with dialogs, ensure the dialog scopes are correct.

**Usage (JS/TS):**
```typescript
import { convertFileSrc } from '@tauri-apps/api/core';

const filePath = '/path/to/local/image.png';
const assetUrl = convertFileSrc(filePath);

// In React: <img src={assetUrl} alt="Local asset" />
// In Vanilla JS: document.getElementById('my-image').src = assetUrl;
```

---

## 5. Window Drag & Drop

Tauri v2 emits specific events when files are dragged over or dropped onto the webview.

**Setup:**
1. Capabilities (`src-tauri/capabilities/default.json`): Ensure `"core:default"` and `"core:event:default"` are present.

**Usage (JS/TS Frontend Listeners):**
Listen to the built-in `tauri://drag-*` events. Note that the event payload shape can vary slightly depending on whether it's an app-level or window-level event, so handle `payload.paths` or `payload` directly if it's an array.

```typescript
import { getCurrentWindow } from '@tauri-apps/api/window';
import { listen } from '@tauri-apps/api/event';
import { isTauri } from '@tauri-apps/api/core';

async function setupDragAndDrop() {
  if (!isTauri()) return;

  const appWindow = getCurrentWindow();

  // Listen for drop
  await appWindow.listen('tauri://drag-drop', (event) => {
    // Determine the paths structure
    const paths = Array.isArray(event.payload)
      ? event.payload
      : (event.payload as { paths: string[] }).paths;

    console.log('Files dropped:', paths);

    // You can now use readTextFile or convertFileSrc on these paths
  });

  // Listen for drag over (useful for showing drop zones)
  await appWindow.listen('tauri://drag-over', (event) => {
    console.log('Dragging over window');
  });

  // Listen for drag leave
  await appWindow.listen('tauri://drag-leave', (event) => {
    console.log('Drag left window');
  });
}
```

*Note: In some edge cases or specific OS versions, frontend-only listeners might be inconsistent. If issues arise, an alternative approach involves handling `WindowEvent::DragDrop` in Rust (`lib.rs`) and emitting custom events (`file-drop-hover`, `file-drop`) to the frontend.*

### Windows Specific Note on Custom Protocols & Asset Read:
On Windows (WebView2), custom URI schemes (like `tauri://`) are generally unsupported or problematic for `fetch()` and media loading (like `<img src="tauri://..." />`) due to strict CORS and security boundaries.

Instead of hardcoding `"tauri://localhost"`, you **must** use the built-in `@tauri-apps/api/core` utility: `convertFileSrc()`.
This utility automatically translates absolute file paths into the platform-specific asset protocol.
- On macOS/Linux: It uses `asset://localhost/...` or `tauri://localhost/...`
- On Windows: It typically generates `http://asset.localhost/...`

**Do not try to manipulate the `tauri://` string directly, or it will fail on Windows.**

**Example:**
```typescript
import { convertFileSrc } from '@tauri-apps/api/core';

// ✅ Correct
const imageSrc = convertFileSrc("C:\\Users\\example\\image.png");
// Result on Windows: "http://asset.localhost/C%3A%5CUsers%5Cexample%5Cimage.png"

// ❌ Incorrect (will fail on Windows)
const badSrc = `tauri://localhost/C:/Users/example/image.png`;
```
