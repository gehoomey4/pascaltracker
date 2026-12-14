import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { Toaster } from "sonner";
import appCss from "../styles.css?url";
import { readTheme, themeBootScript, type ThemeName } from "@/lib/theme";

const APP_NAME = "Pascal Tracker";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale-1" },
      { title: APP_NAME },
      {
        name: "description",
        content: "Live whale and smart-money buys on Pascal prediction markets.",
      },
      { name: "theme-color", content: "#221f1d" },
    ],
    links: [
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "stylesheet", href: appCss },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Chivo+Mono:wght@400;500&family=Chivo:wght@400;500;600;700&display=swap",
      },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  component: Root,
});

function Root() {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript() }} />
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
        <ThemedToaster />
        <Scripts />
      </body>
    </html>
  );
}

function ThemedToaster() {
  const [theme, setTheme] = useState<ThemeName>("dark");
  useEffect(() => {
    const sync = () => setTheme(readTheme());
    sync();
    window.addEventListener("sounding-theme", sync);
    return () => window.removeEventListener("sounding-theme", sync);
  }, []);
  return (
    <Toaster
      theme={theme}
      position="top-center"
      toastOptions={{
        style: {
          background: "var(--color-surface)",
          color: "var(--color-fg)",
          border: "1px solid var(--color-line)",
        },
      }}
    />
  );
}
