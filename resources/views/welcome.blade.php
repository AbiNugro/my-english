<!doctype html>
<html lang="en" class="antialiased">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>My English — Learn. Practice. Improve.</title>
    <link rel="icon" href="/logo-myenglish.png">
    <script>
        try {
            const theme = localStorage.getItem('me.theme') || 'System';
            document.documentElement.classList.toggle('dark', theme === 'Dark' || (theme === 'System' && matchMedia('(prefers-color-scheme: dark)').matches));
        } catch {}
    </script>
    @php($assetsReady = file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
    @if ($assetsReady)
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    @endif
</head>
<body>
    <div id="app"><div class="skeleton" role="status">{{ $assetsReady ? 'Loading My English…' : 'Run npm run build to prepare My English.' }}</div></div>
    <dialog aria-labelledby="modal-title"></dialog>
    <div id="toast" role="status"></div>
    <div id="warning" role="alert"></div>
    <noscript>Enable JavaScript to use My English.</noscript>
</body>
</html>
