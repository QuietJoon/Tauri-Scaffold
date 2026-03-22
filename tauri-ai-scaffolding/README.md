# Tauri v2 AI Agent Scaffolding

This repository provides boilerplate scaffolding and a "Skills Document" designed specifically to help AI coding agents implement common Tauri v2 features correctly on their first attempt, reducing trial and error.

## Included Features
- **Tauri v2 Architecture**: Follows best practices for the latest v2 schema, plugins, and capabilities.
- **Tailwind CSS v4**: Streamlined styling configuration.
- **File System Operations**: Reading and writing files using `@tauri-apps/plugin-fs`.
- **Asset Reading**: Displaying local files directly using the `tauri://` custom protocol.
- **Drag & Drop**: Handling file drop events accurately across both plain HTML/JS and React.

## Structure
1. [`SKILL.md`](./SKILL.md) - The core instruction document that AI agents should read to understand Tauri v2 mechanics.
2. [`vanilla-js/`](./vanilla-js/) - A basic Tauri v2 project using plain HTML, CSS, and JavaScript.
3. [`react-ts/`](./react-ts/) - A Tauri v2 project using React and TypeScript.

## Getting Started
Each subfolder is an independent Tauri project.
```bash
# For Vanilla JS
cd vanilla-js
npm install
npm run tauri dev

# For React + TS
cd react-ts
npm install
npm run tauri dev
```
