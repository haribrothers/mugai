import { type Carrier, makeClient } from "@mugai/contract";
import { parts } from "@mugai/copy";
import { applyLook, applyTheme, PartWordsProvider, Toaster } from "@mugai/ui";
import "@mugai/ui/styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { First } from "./first";

/**
 * Starts the screens. The app and the browser differ only in how a command gets to the core.
 * `drawn` hears when the first screen with something on it stands.
 */
export function start(carry: Carrier, drawn?: () => void) {
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const strong = matchMedia("(prefers-contrast: more)");
  const theme = () => applyTheme({ style: "quiet", dark: dark.matches, highContrast: strong.matches });
  theme();
  applyLook("flat");
  dark.addEventListener("change", theme);
  strong.addEventListener("change", theme);

  const root = document.getElementById("root");
  if (!root) throw new Error("the page has no #root");
  createRoot(root).render(
    <StrictMode>
      <PartWordsProvider value={parts}>
        <First client={makeClient(carry)} drawn={drawn} />
        <Toaster />
      </PartWordsProvider>
    </StrictMode>,
  );
}
