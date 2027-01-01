import { type App, type Client, CommandError } from "@mugai/contract";
import { errorWords, first, app as words } from "@mugai/copy";
import { Button, Logo, MessagePage } from "@mugai/ui";
import { useCallback, useEffect, useState } from "react";

type State = { app: App } | { error: string } | undefined;

/** The only screen until there are others: it says which Mugai this is, straight from the core. */
export function First({ client, drawn }: { client: Client; drawn?: () => void }) {
  const [state, setState] = useState<State>();
  const ask = useCallback(
    () =>
      client.run("app.get", {}).then(
        ({ value }) => setState({ app: value }),
        (e: unknown) => setState({ error: e instanceof CommandError ? e.code : "E_BROKEN" }),
      ),
    [client],
  );
  useEffect(() => void ask(), [ask]);
  const stands = state !== undefined && "app" in state;
  useEffect(() => {
    if (stands) drawn?.();
  }, [stands, drawn]);

  if (!state) return null;
  if ("error" in state) {
    const { title, way } = errorWords(state.error);
    return (
      <MessagePage whole role="alert" title={title} words={way}>
        <Button onClick={ask}>{words.tryAgain}</Button>
      </MessagePage>
    );
  }
  const { version, platform } = state.app;
  return (
    <MessagePage whole mark={<Logo size={26} />} title={words.name} words={first.nothingYet}>
      <p className="mt-2 text-muted-foreground">{first.version(version, first.platforms[platform])}</p>
    </MessagePage>
  );
}
