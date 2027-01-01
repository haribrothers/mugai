// Which package may use which. `pnpm lint:deps` checks it, also in CI.
const outside = (names) => `node_modules/(${names})(/|$)`;

/** @type {import("dependency-cruiser").IConfiguration} */
export default {
  forbidden: [
    {
      name: "no-circles",
      severity: "error",
      from: { pathNot: "node_modules" },
      to: { circular: true, viaOnly: { dependencyTypesNot: ["type-only"] } },
    },
    {
      name: "found",
      comment: "An import that leads nowhere.",
      severity: "error",
      from: {},
      to: { couldNotResolve: true, pathNot: "\\.css$" },
    },
    {
      name: "packages-not-from-apps",
      severity: "error",
      from: { path: "^packages/" },
      to: { path: "^apps/" },
    },
    {
      name: "ui-uses-only-config",
      comment: "Texts come into a part from outside. Its page of parts and its tests may bring their own.",
      severity: "error",
      from: { path: "^packages/ui/src/" },
      to: { path: "^packages/(?!ui/|config/)" },
    },
    {
      name: "editor-canvas-pads-apart",
      comment: "What one shows of another comes through screens.",
      severity: "error",
      from: { path: "^packages/(editor|canvas|pads)/" },
      to: { path: "^packages/(editor|canvas|pads)/", pathNot: "^packages/$1/" },
    },
    {
      name: "only-contract-calls-tauri",
      severity: "error",
      from: { path: "^(packages|apps)/", pathNot: "^packages/contract/" },
      to: { path: outside("@tauri-apps") },
    },
    {
      name: "copy-and-config-stand-alone",
      severity: "error",
      from: { path: "^packages/(copy|config)/" },
      to: { path: "^packages/", pathNot: "^packages/$1/" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(^|/)(dist|target|gen)/" },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: { exportsFields: ["exports"], conditionNames: ["import", "types", "default"] },
  },
};
