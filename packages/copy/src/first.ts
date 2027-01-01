/** The only screen there is until the first real ones. */
export const first = {
  nothingYet: "Mugai starts on this device. There is nothing to use yet.",
  version: (version: string, platform: string) => `Version ${version} · ${platform}`,
  platforms: {
    mac: "Mac",
    windows: "Windows",
    linux: "Linux",
    iphone: "iPhone",
    ipad: "iPad",
    android: "Android",
    web: "Browser",
  },
} as const;
