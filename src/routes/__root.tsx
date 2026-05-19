import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "O Espelho — Jogo Pixel Art baseado em Machado de Assis" },
      { name: "description", content: "Recupere a alma exterior de Jacobina corrigindo erros de português neste jogo pixel art inspirado no conto 'O Espelho' de Machado de Assis." },
      { name: "author", content: "Inspirado em Machado de Assis" },
      { property: "og:title", content: "O Espelho — Jogo Pixel Art baseado em Machado de Assis" },
      { property: "og:description", content: "Recupere a alma exterior de Jacobina corrigindo erros de português neste jogo pixel art inspirado no conto 'O Espelho' de Machado de Assis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@Lovable" },
      { name: "twitter:title", content: "O Espelho — Jogo Pixel Art baseado em Machado de Assis" },
      { name: "twitter:description", content: "Recupere a alma exterior de Jacobina corrigindo erros de português neste jogo pixel art inspirado no conto 'O Espelho' de Machado de Assis." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/af3a3940-52aa-406c-9912-63d17fc7d7c3/id-preview-ca0cb912--ecd0ae55-b3e8-461f-aa87-121c13e3296a.lovable.app-1778157068505.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/af3a3940-52aa-406c-9912-63d17fc7d7c3/id-preview-ca0cb912--ecd0ae55-b3e8-461f-aa87-121c13e3296a.lovable.app-1778157068505.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Press+Start+2P&family=IM+Fell+English:ital@0;1&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return <Outlet />;
}
