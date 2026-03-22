import { useState, useEffect } from "react";
import { isTauri, convertFileSrc } from "@tauri-apps/api/core";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { listen, Event } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import "./index.css";

interface DropPayload {
  paths: string[];
}

function App() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [droppedFile, setDroppedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [assetUrl, setAssetUrl] = useState<string | null>(null);
  const [writePath, setWritePath] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!isTauri()) return;

    const setupDragDrop = async () => {
      const appWindow = getCurrentWindow();

      const unlistenDrop = await appWindow.listen("tauri://drag-drop", async (event: Event<string[] | DropPayload>) => {
        setIsDragOver(false);

        const paths = Array.isArray(event.payload)
          ? event.payload
          : event.payload?.paths;

        if (!paths || paths.length === 0) return;

        const firstFile = paths[0];
        setDroppedFile(firstFile);
        setWritePath(firstFile + ".copy.txt");

        const ext = firstFile.split('.').pop()?.toLowerCase() || '';
        const isImage = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext);

        if (isImage) {
          const url = convertFileSrc(firstFile);
          setAssetUrl(url);
          setFileContent(`[Binary Image File: ${firstFile}]`);
        } else {
          try {
            const content = await readTextFile(firstFile);
            setFileContent(content);
            setAssetUrl(null);
          } catch (err) {
            setFileContent(`Error reading file: ${err}`);
            setAssetUrl(null);
          }
        }
      });

      const unlistenOver = await appWindow.listen("tauri://drag-over", () => setIsDragOver(true));
      const unlistenLeave = await appWindow.listen("tauri://drag-leave", () => setIsDragOver(false));

      return () => {
        unlistenDrop();
        unlistenOver();
        unlistenLeave();
      };
    };

    let cleanupFn: (() => void) | undefined;
    setupDragDrop().then(cleanup => cleanupFn = cleanup);

    return () => {
      if (cleanupFn) cleanupFn();
    };
  }, []);

  const handleWriteFile = async () => {
    if (!writePath) {
      showStatus("Please enter a path", "red");
      return;
    }
    try {
      await writeTextFile(writePath, fileContent || "Hello from React Tauri v2!");
      showStatus("File written successfully!", "green");
    } catch (err) {
      showStatus(`Error writing: ${err}`, "red");
    }
  };

  const showStatus = (msg: string, color: string) => {
    setStatusMsg(`<span class="text-${color}-600">${msg}</span>`);
    setTimeout(() => setStatusMsg(""), 3000);
  };

  return (
    <div className="p-8 h-screen w-screen flex flex-col gap-6">
      <h1 className="text-3xl font-bold text-center">Tauri v2 Scaffolding (React)</h1>

      {!isTauri() && <p className="text-red-500 text-center font-bold">Not running in Tauri</p>}

      <div className="grid grid-cols-2 gap-4 h-full min-h-0">
        <div
          className={`border-4 border-dashed rounded-xl flex items-center justify-center bg-white shadow-sm transition-colors duration-200
            ${isDragOver ? "bg-blue-50 border-blue-500" : "border-gray-400"}`}
        >
          {droppedFile ? (
            <p className="font-bold text-gray-700 break-all p-4">{droppedFile}</p>
          ) : (
            <p className="text-gray-500 font-medium">Drag and drop files here</p>
          )}
        </div>

        <div className="flex flex-col gap-4 min-h-0">
          <div className="bg-white p-4 rounded-xl shadow-sm h-1/2 flex flex-col">
            <h2 className="text-xl font-semibold mb-2">File Contents (Read)</h2>
            <textarea
              className="w-full h-full p-2 border border-gray-300 rounded resize-none"
              readOnly
              value={fileContent}
            />
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm h-1/2 flex flex-col">
            <h2 className="text-xl font-semibold mb-2">Asset Preview (Image)</h2>
            <div className="flex-1 border border-gray-300 rounded flex items-center justify-center overflow-hidden bg-gray-50">
               {assetUrl ? (
                 <img src={assetUrl} alt="Preview" className="max-w-full max-h-full object-contain" />
               ) : (
                 <p className="text-gray-400 text-sm">Drop an image to preview</p>
               )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm flex flex-col gap-2">
        <h2 className="text-xl font-semibold">File Operations</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={writePath}
            onChange={(e) => setWritePath(e.target.value)}
            placeholder="Path to save..."
            className="border p-2 rounded flex-1"
          />
          <button
            onClick={handleWriteFile}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-medium transition-colors cursor-pointer"
          >
            Write File
          </button>
        </div>
        <p className="text-sm" dangerouslySetInnerHTML={{ __html: statusMsg }}></p>
      </div>
    </div>
  );
}

export default App;
