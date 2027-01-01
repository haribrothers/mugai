// Made from crates/contract by `pnpm contract`. Changes here are lost.

export type Platform = "mac" | "windows" | "linux" | "iphone" | "ipad" | "android" | "web";

/**
 * Something that not every platform can do. The screens hide what isn't in the list.
 */
export type Ability = "terminal" | "tray" | "biometric" | "widgets" | "pen" | "updates";

/**
 * What Mugai knows about itself and this device.
 */
export type App = { version: string, platform: Platform, 
/**
 * Language and region of the device, such as `en-IN`.
 */
region: string, 
/**
 * What a new personal workspace calls its person. Empty until somebody says so.
 */
name: string | null, can: Array<Ability>, };

export interface AppCommands {
  /** Level: device */
  "app.get": { input: Record<string, never>; output: App };
}
