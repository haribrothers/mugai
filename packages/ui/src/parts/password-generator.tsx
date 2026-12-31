import { Check, Dices, RefreshCw } from "lucide-react";
import { type ReactElement, useRef, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import { SegmentedControl } from "#ui/segmented-control";
import { Slider } from "#ui/slider";
import { Switch } from "#ui/switch";
import { IconButton } from "./icon-button";
import { Spelled } from "./secret-value";

/** 0 is nothing yet, 4 is strong. */
export type StrengthLevel = 0 | 1 | 2 | 3 | 4;
const bars = [1, 2, 3, 4] as const;
const inks = { 1: "bg-danger-text", 2: "bg-marigold", 3: "bg-chart-1", 4: "bg-chart-1" } as const;
/** How hard a password is to guess, in bars and a word. */
export function PasswordStrength({ level }: { level: StrengthLevel }) {
  const words = useWords().secret;
  if (!level) return null;
  return (
    <span className="flex items-center gap-2 text-meta text-muted-foreground">
      <span className="flex gap-0.5" aria-hidden="true">
        {bars.map((n) => (
          <span
            key={n}
            className={cn("h-1 w-5 rounded-full transition-colors", n <= level ? inks[level] : "bg-track")}
          />
        ))}
      </span>
      {words.strength[level - 1]}
    </span>
  );
}

export interface PasswordRecipe {
  mode: "random" | "words" | "pin";
  length: number;
  words: number;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
}
export const firstRecipe: PasswordRecipe = {
  mode: "random",
  length: 20,
  words: 4,
  upper: true,
  digits: true,
  symbols: true,
};
const modes = ["random", "words", "pin"] as const;

export interface MadePassword {
  value: string;
  level: StrengthLevel;
}
export interface PasswordGeneratorProps {
  /** Makes a password to the recipe. It is asked at every change, and each time the panel opens. */
  make: (recipe: PasswordRecipe) => MadePassword | Promise<MadePassword>;
  /** Gets the password when it is taken. Then the panel closes. */
  onUse: (value: string) => void;
  /** A button of your own that opens it. Left out: a square of 32 with dice. */
  children?: ReactElement;
}
/** Makes a password to a recipe. */
export function PasswordGenerator({ make, onUse, children }: PasswordGeneratorProps) {
  const words = useWords().secret;
  const [open, setOpen] = useState(false);
  const [recipe, setRecipe] = useState(firstRecipe);
  const [made, setMade] = useState<MadePassword>({ value: "", level: 0 });
  // Only the answer to the last question counts: a slider asks many times in a row.
  const asked = useRef(0);
  const again = async (next: PasswordRecipe) => {
    const mine = ++asked.current;
    const answer = await make(next);
    if (mine === asked.current) setMade(answer);
  };
  const put = (change: Partial<PasswordRecipe>) => {
    const next = { ...recipe, ...change };
    setRecipe(next);
    void again(next);
  };

  const line = "flex h-8 items-center justify-between gap-3";
  const pin = recipe.mode === "pin";
  const amount =
    recipe.mode === "words"
      ? { name: words.count, min: 3, max: 8, value: recipe.words, set: (n: number) => put({ words: n }) }
      : {
          name: words.length,
          min: pin ? 4 : 8,
          max: pin ? 12 : 48,
          value: recipe.length,
          set: (n: number) => put({ length: n }),
        };
  const rules = [
    { id: "upper", name: words.capitals, off: pin },
    { id: "digits", name: words.digits, off: pin },
    { id: "symbols", name: words.symbols, off: recipe.mode !== "random" },
  ] as const;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void again(recipe);
      }}
      align="end"
    >
      <PopoverTrigger
        render={
          children ?? (
            <button
              type="button"
              aria-label={words.make}
              title={words.make}
              className="grid size-8 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-hover hover:text-foreground"
            >
              <Dices size={16} />
            </button>
          )
        }
      />
      <PopoverContent aria-label={words.make} className="w-80 max-w-none p-3.5 text-ui">
        <div className="mb-2.5 flex min-h-16 items-center gap-1 rounded-control bg-code py-2 pr-1.5 pl-3">
          <output className="min-w-0 flex-1 font-mono text-ui break-all">
            <Spelled value={made.value} />
          </output>
          <IconButton label={words.another} onClick={() => put({})}>
            <RefreshCw size={15} />
          </IconButton>
        </div>
        <div className="mb-2 min-h-5">
          <PasswordStrength level={made.level} />
        </div>
        <SegmentedControl
          size="sm"
          fullWidth
          aria-label={words.mode}
          value={recipe.mode}
          onValueChange={(mode) =>
            put({ mode: mode as PasswordRecipe["mode"], length: mode === "pin" ? 6 : firstRecipe.length })
          }
          options={modes.map((mode) => ({ value: mode, label: words.modes[mode] }))}
        />
        <div className="mt-2">
          <div className={line}>
            {amount.name}
            <span className="flex w-40 items-center gap-3">
              <Slider
                aria-label={amount.name}
                min={amount.min}
                max={amount.max}
                value={amount.value}
                onValueChange={(n) => amount.set(Number(n))}
              />
              <span className="w-5 text-right tabular-nums">{amount.value}</span>
            </span>
          </div>
          {rules
            .filter((rule) => !rule.off)
            .map(({ id, name }) => (
              <div key={id} className={line}>
                <span>{name}</span>
                <Switch
                  size="sm"
                  aria-label={name}
                  checked={recipe[id]}
                  onCheckedChange={(on) => put({ [id]: on })}
                />
              </div>
            ))}
        </div>
        <Button
          size="sm"
          className="mt-2.5 w-full"
          disabled={!made.value}
          startIcon={<Check size={14} />}
          onClick={() => {
            onUse(made.value);
            setOpen(false);
          }}
        >
          {words.use}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
