/**
 * @file Defines Tango's top-level application shell.
 * Authentication, display settings, and router setup live here while route definitions are owned by
 * the app/routes segment.
 */

import React from "react";
import { RouterProvider } from "react-router-dom";

import { usePreferences } from "@/entities/preference";
import { useRouterLocationSource } from "@/shared/router";
import { ToastViewport } from "@/shared/ui/toast";

import { AuthProvider } from "./auth";
import { I18nProvider } from "./i18n";

interface AppProps {
  router: React.ComponentProps<typeof RouterProvider>["router"];
}

/**
 * Renders the App user interface.
 * Reads display settings and installs the application routes.
 */
const AppShell: React.FC<AppProps> = ({ router }) => {
  useRouterLocationSource(router);
  const { darkMode } = usePreferences().appearance;
  const focusFallbackRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", darkMode);
    // Until here the tags in index.html follow the system theme; from now on the browser chrome matches Tango's canvas.
    const canvasColor = getComputedStyle(root).getPropertyValue("--calm-color-canvas");
    for (const tag of document.querySelectorAll('meta[name="theme-color"]')) tag.setAttribute("content", canvasColor);
  }, [darkMode]);

  return (
    <>
      <div
        ref={focusFallbackRef}
        // This container survives route replacement so removing a focused Toast never leaves focus on the document body.
        tabIndex={-1}
      >
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </div>
      <ToastViewport focusFallbackRef={focusFallbackRef} />
    </>
  );
};

const App: React.FC<AppProps> = ({ router }) => (
  // The provider remains above the router so a locale update rerenders translations without replacing route state.
  <I18nProvider>
    <AppShell router={router} />
  </I18nProvider>
);

export default App;
