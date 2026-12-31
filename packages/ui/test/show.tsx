import { parts } from "@mugai/copy";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { PartWordsProvider } from "../src";

/** Shows a part with the words of the app around it. */
export function show(part: ReactElement) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <PartWordsProvider value={parts}>{children}</PartWordsProvider>
  );
  return { user: userEvent.setup(), ...render(part, { wrapper }) };
}
