export function GET() {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>API Documentation | Draftmark</title>
  <meta name="description" content="Draftmark REST API reference — OpenAPI 3.1 specification" />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Schibsted+Grotesk:wght@400;500;700;800&display=swap" rel="stylesheet" />
  <style>
    #home { display: inline-block; padding: 14px 20px; font: 800 20px "Schibsted Grotesk", system-ui, sans-serif; letter-spacing: -0.03em; color: inherit; text-decoration: none; }
    #home u { text-decoration: underline wavy #d92b1a 2px; text-underline-offset: 4px; }
    body { margin: 0; padding: 0; }
    body.dark { background: #161616; color: #f1f1f1; }
    body.light { background: #fff; color: #111; }

    #theme-toggle {
      position: fixed; top: 12px; right: 16px; z-index: 1000;
      background: none; border: 1px solid; border-radius: 6px;
      width: 34px; height: 34px; font-size: 16px;
      cursor: pointer; line-height: 1;
    }
    body.dark #theme-toggle { border-color: #373737; color: #a6a6a6; }
    body.dark #theme-toggle:hover { color: #f1f1f1; border-color: #444; }
    body.light #theme-toggle { border-color: #dcdcdc; color: #5b5b5b; }
    body.light #theme-toggle:hover { color: #111; border-color: #bbb; }

    /* ── Dark overrides ── */
    body.dark .redoc-wrap { background: #161616 !important; }
    body.dark .redoc-wrap > div > div { background: #161616 !important; }

    /* Tables */
    body.dark table { border-color: #373737 !important; }
    body.dark table th { background: #212121 !important; color: #a6a6a6 !important; border-color: #373737 !important; }
    body.dark table td { background: #161616 !important; color: #f1f1f1 !important; border-color: #373737 !important; }
    body.dark table tr:nth-child(2n) td { background: #1b1b1b !important; }

    /* Schema property rows, field descriptions, content area */
    body.dark [kind="field"] { background: #161616 !important; }
    body.dark div[class*="property"] { border-color: #373737 !important; }
    body.dark tr[class*="row"] { background: #161616 !important; }
    body.dark ul > li { border-color: #373737 !important; }
    body.dark div[class*="cell"] { background: transparent !important; }

    /* Catch-all: any white backgrounds inside the main content */
    body.dark .redoc-wrap div[style*="background"] { background-color: #161616 !important; }
    body.dark .redoc-wrap [data-role="redoc-description"] { color: #f1f1f1 !important; }

    /* Tabs (Payload, response codes) */
    body.dark [role="tab"] { background: #212121 !important; color: #a6a6a6 !important; border-color: #373737 !important; }
    body.dark [role="tab"][aria-selected="true"] { background: #262626 !important; color: #f1f1f1 !important; border-color: #ff6f5c !important; }
    body.dark li[role="tab"] { background: #212121 !important; border-color: #373737 !important; }
    body.dark li[role="tab"].react-tabs__tab--selected { background: #262626 !important; color: #f1f1f1 !important; }
    body.dark ul[role="tablist"] { border-color: #373737 !important; }

    /* Badges, pills, enum values, constraints */
    body.dark span[class*="enum"] { background: #262626 !important; color: #ff6f5c !important; border-color: #333 !important; }
    body.dark span[class*="constraint"] { background: #262626 !important; color: #a6a6a6 !important; }
    body.dark div[class*="schema"] span { border-color: #333 !important; }

    /* Operation method badges */
    body.dark div[class*="operation"] { background: transparent !important; }

    /* Expand/collapse buttons, misc controls */
    body.dark button[class*="expand"] { color: #a6a6a6 !important; }
    body.dark button:not(#theme-toggle) { border-color: #333 !important; }

    /* Request/response section labels, auth labels, content-type */
    body.dark h5 { color: #a6a6a6 !important; }
    body.dark h3 { color: #f1f1f1 !important; }
    body.dark [class*="header"] { border-color: #373737 !important; }
    body.dark [class*="auth"] { color: #a6a6a6 !important; }
    body.dark [class*="security"] { color: #a6a6a6 !important; }
    body.dark [class*="body-schema"] span { color: #a6a6a6 !important; }
    body.dark span[class*="type"] { color: #a6a6a6 !important; }
    body.dark span[class*="label"] { color: #a6a6a6 !important; }
    body.dark [class*="req-"] { color: #a6a6a6 !important; }
    body.dark [class*="params"] { color: #a6a6a6 !important; }

    /* Code blocks in descriptions */
    body.dark pre { background: #262626 !important; color: #f1f1f1 !important; border-color: #373737 !important; }
    body.dark pre code { background: transparent !important; color: #f1f1f1 !important; }
    body.dark code { background: #262626 !important; color: #f1f1f1 !important; }
    body.dark [class*="markdown"] pre { background: #262626 !important; }

    /* Borders and dividers */
    body.dark hr { border-color: #373737 !important; }

    /* ── Light overrides ── */
    body.light pre code { background: transparent !important; }

    /* ── Scrollbars ── */
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    body.dark ::-webkit-scrollbar-track { background: #161616; }
    body.dark ::-webkit-scrollbar-thumb { background: #333; border-radius: 4px; }
    body.light ::-webkit-scrollbar-track { background: #fff; }
    body.light ::-webkit-scrollbar-thumb { background: #ccc; border-radius: 4px; }
  </style>
</head>
<body>
  <a id="home" href="/">draft<u>mark</u></a>
  <button id="theme-toggle" aria-label="Toggle theme"></button>
  <div id="redoc-container"></div>
  <!-- Pinned: version 3 is an ES module and no longer defines window.Redoc. -->
  <script src="https://cdn.redoc.ly/redoc/v2.5.2/bundles/redoc.standalone.js" integrity="sha384-70P5pmIdaQdVbxvjhrcTDv1uKcKqalZ3OHi7S2J+uzDl0PW8dO6L+pHOpm9EEjGJ" crossorigin="anonymous"></script>
  <script>
    var themes = {
      dark: {
        colors: {
          primary: { main: '#ff6f5c' },
          success: { main: '#62cf94' },
          error: { main: '#ff6f5c' },
          text: { primary: '#f1f1f1', secondary: '#a6a6a6' },
          http: { get: '#8ab8ea', post: '#62cf94', patch: '#ff6f5c', delete: '#ff6f5c' },
        },
        typography: {
          fontFamily: '"Schibsted Grotesk", system-ui, sans-serif',
          headings: { fontFamily: '"Schibsted Grotesk", system-ui, sans-serif', fontWeight: '800' },
          code: { fontFamily: '"JetBrains Mono", ui-monospace, monospace', backgroundColor: '#262626', color: '#f1f1f1' },
          links: { color: '#ff6f5c' },
        },
        sidebar: {
          backgroundColor: '#161616',
          textColor: '#a6a6a6',
          activeTextColor: '#f1f1f1',
          groupItems: { activeBackgroundColor: '#212121', activeTextColor: '#f1f1f1' },
        },
        rightPanel: { backgroundColor: '#1b1b1b' },
        schema: { nestedBackground: '#212121', typeNameColor: '#8ab8ea' },
      },
      light: {
        colors: {
          primary: { main: '#d92b1a' },
          success: { main: '#11703c' },
          error: { main: '#d92b1a' },
          text: { primary: '#111', secondary: '#5b5b5b' },
          http: { get: '#1f5fa8', post: '#11703c', patch: '#d92b1a', delete: '#d92b1a' },
        },
        typography: {
          fontFamily: '"Schibsted Grotesk", system-ui, sans-serif',
          headings: { fontFamily: '"Schibsted Grotesk", system-ui, sans-serif', fontWeight: '800' },
          code: { fontFamily: '"JetBrains Mono", ui-monospace, monospace', backgroundColor: '#f4f4f4', color: '#111' },
          links: { color: '#d92b1a' },
        },
        sidebar: {
          backgroundColor: '#fff',
          textColor: '#5b5b5b',
          activeTextColor: '#111',
          groupItems: { activeBackgroundColor: '#f4f4f4', activeTextColor: '#111' },
        },
        rightPanel: { backgroundColor: '#1b1b1b', textColor: '#f1f1f1' },
        schema: { nestedBackground: '#f4f4f4', typeNameColor: '#1f5fa8' },
      },
    };

    function getTheme() {
      var saved; try { saved = localStorage.getItem('theme'); } catch(e) {}
      return saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    }

    function renderRedoc(mode) {
      document.body.className = mode;
      document.getElementById('theme-toggle').textContent = mode === 'dark' ? '\\u2600' : '\\u263E';
      var container = document.getElementById('redoc-container');
      container.innerHTML = '';
      Redoc.init('/openapi.yaml', {
        theme: themes[mode],
        hideDownloadButton: false,
        expandResponses: '200,201',
        sortPropsAlphabetically: false,
        pathInMiddlePanel: true,
      }, container);
    }

    function initRedoc() {
      if (window.Redoc) {
        renderRedoc(getTheme());
      } else {
        setTimeout(initRedoc, 100);
      }
    }

    document.getElementById('theme-toggle').addEventListener('click', function() {
      var next = getTheme() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', next); } catch(e) {}
      renderRedoc(next);
    });

    initRedoc();
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html" },
  });
}
