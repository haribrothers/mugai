/** The phase that this build belongs to. What needs a later phase is hidden. */
export const phase = 0;

/** What a feature needs before anybody sees it. */
const from = {
  accounts: 1,
} as const satisfies Record<string, number>;

export type Feature = keyof typeof from;
export const isOn = (feature: Feature): boolean => from[feature] <= phase;
