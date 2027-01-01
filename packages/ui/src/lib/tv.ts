import { createTV } from "tailwind-variants/config";
import { mergeConfig } from "#lib/utils";

/** The variants of a part, merged with the same knowledge of Mugai's names as `cn`. */
export const tv = createTV({ twMergeConfig: mergeConfig });
