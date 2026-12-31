import { defineConfig } from "vitest/config";

/** Every package's tests in one run. Parts need a page to stand in; the rest runs in plain Node. */
export default defineConfig({
  test: {
    projects: [
      "packages/ui",
      {
        test: {
          name: "node",
          environment: "node",
          include: ["packages/*/{src,test,tests}/**/*.test.ts", "{scripts,proofs}/**/*.test.{ts,mjs}"],
          exclude: ["packages/ui/**", "**/node_modules/**", "**/dist/**"],
        },
      },
    ],
  },
});
