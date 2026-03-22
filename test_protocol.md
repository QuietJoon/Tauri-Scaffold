In Tauri v2, custom protocols on Windows (WebView2) often face issues because WebView2 handles non-standard schemes (like `tauri://` or `myapp://`) strictly regarding CORS and fetch APIs.
To bypass this, Tauri uses standard schemes with localhost, e.g., `http://asset.localhost` or `http://myapp.localhost` on Windows.
