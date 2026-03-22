import { isTauri, convertFileSrc } from '@tauri-apps/api/core';
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';

const dropZone = document.getElementById('drop-zone');
const fileContent = document.getElementById('file-content');
const assetPreview = document.getElementById('asset-preview');
const assetPlaceholder = document.getElementById('asset-placeholder');

const writePathInput = document.getElementById('write-path');
const writeBtn = document.getElementById('write-btn');
const statusMsg = document.getElementById('status-msg');

let currentFileContents = "";

async function init() {
  if (!isTauri()) {
    console.warn("Not running in Tauri. File operations won't work.");
    dropZone.innerHTML = "<p class='text-red-500'>Not running in Tauri</p>";
    return;
  }

  const appWindow = getCurrentWindow();

  // Listen for Drag and Drop events
  await appWindow.listen('tauri://drag-drop', async (event) => {
    dropZone.classList.remove('bg-blue-50', 'border-blue-500');

    // Handle v2 payload structures
    const paths = Array.isArray(event.payload)
      ? event.payload
      : event.payload?.paths;

    if (!paths || paths.length === 0) return;

    const firstFile = paths[0];
    dropZone.innerHTML = `<p class="font-bold text-gray-700 break-all p-4">${firstFile}</p>`;

    // Set up write path with a default `.copy` extension
    writePathInput.value = firstFile + ".copy.txt";

    // Detect if image
    const ext = firstFile.split('.').pop()?.toLowerCase();
    const isImage = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext);

    if (isImage) {
      // 1. Asset Read
      const assetUrl = convertFileSrc(firstFile);
      assetPreview.src = assetUrl;
      assetPreview.classList.remove('hidden');
      assetPlaceholder.classList.add('hidden');
      fileContent.value = `[Binary Image File: ${firstFile}]`;
      currentFileContents = "Base64 or blob would go here in a real app if you wanted bytes, but we use Asset Protocol!";
    } else {
      // 2. File Read
      try {
        const content = await readTextFile(firstFile);
        fileContent.value = content;
        currentFileContents = content;

        assetPreview.classList.add('hidden');
        assetPlaceholder.classList.remove('hidden');
        assetPlaceholder.textContent = "Not an image";
      } catch (err) {
        fileContent.value = `Error reading file: ${err}`;
      }
    }
  });

  await appWindow.listen('tauri://drag-over', () => {
    dropZone.classList.add('bg-blue-50', 'border-blue-500');
  });

  await appWindow.listen('tauri://drag-leave', () => {
    dropZone.classList.remove('bg-blue-50', 'border-blue-500');
  });

  // 3. File Write
  writeBtn.addEventListener('click', async () => {
    if (!writePathInput.value) {
      showStatus("Please enter a path", "red");
      return;
    }
    try {
      await writeTextFile(writePathInput.value, currentFileContents || "Hello from Tauri v2 Scaffolding!");
      showStatus("File written successfully!", "green");
    } catch (err) {
      showStatus(`Error writing: ${err}`, "red");
    }
  });
}

function showStatus(msg, color) {
  statusMsg.textContent = msg;
  statusMsg.className = `text-sm text-${color}-600`;
  setTimeout(() => { statusMsg.textContent = ""; }, 3000);
}

init();
