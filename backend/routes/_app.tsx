// deno-lint-ignore-file react-no-danger
import { type PageProps } from "$fresh/server.ts";

export default function App({ Component }: PageProps) {
  return (
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>MOU-Guru | Strategic Protocol Intelligence</title>
        <meta
          name="description"
          content="AI-driven MOU lifecycle management, semantic search, and blockchain anchoring for institutions."
        />

        {/* Open Graph Tags */}
        <meta
          property="og:title"
          content="MOU-Guru | Strategic Protocol Intelligence"
        />
        <meta
          property="og:description"
          content="AI-driven MOU lifecycle management, semantic search, and blockchain anchoring for institutions."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://mou-guru.co.ke" />
        <link rel="stylesheet" href="/styles.css" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme') || 'semi-dark';
                  var isDarkMode = theme === 'dark' || theme === 'semi-dark';
                  if (isDarkMode) document.documentElement.classList.add('dark');
                  document.documentElement.setAttribute('data-theme', theme);
                } catch (_) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <Component />
      </body>
    </html>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
