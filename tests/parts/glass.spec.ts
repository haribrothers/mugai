import { writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { themeNames, themes } from "../../packages/ui/gallery/themes";
import { about, parts } from "./examples";
import { faintOnPicture, withoutWords } from "./in-page";

const plain = themeNames.filter((name) => !themes[name].highContrast);

/** Words in Glass, measured on the pixels behind them: over its own soft colours, and over every colour a cover can bring there. */
for (const part of parts)
  test(`${part} in Glass`, async ({ page }, info) => {
    const wrong: string[] = [];
    await page.setViewportSize(about(part));
    for (const ground of ["soft", "strong"]) {
      await page.goto(`/?part=${part}&look=glass&ground=${ground}`);
      await page.waitForSelector("html[data-ready]", { state: "attached" });
      await page.waitForTimeout(300);
      const words = await page.addStyleTag({ content: withoutWords });
      for (const name of plain) {
        await page.evaluate(async ({ style, dark }) => {
          document.documentElement.dataset.style = style;
          document.documentElement.dataset.mode = dark ? "dark" : "light";
          const drawn = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          await drawn();
          // A style brings its own font. Until it is there, words have another width, and the picture would show them in another place than where they are measured.
          await document.fonts.ready;
          await drawn();
        }, themes[name]);
        const picture = await page.screenshot({ animations: "disabled", caret: "hide" });
        const { faint, read } = await page.evaluate(faintOnPicture, picture.toString("base64"));
        // The picture it was read from goes with what GitHub keeps of a failed run.
        if (faint.length) writeFileSync(info.outputPath(`${name} over ${ground}.png`), picture);
        wrong.push(...faint.map((text) => `${name} over ${ground}: contrast ${text}`));
        if (!read) wrong.push(`${name} over ${ground}: no words were read`);
      }
      await words.dispose();
    }
    expect([...new Set(wrong)]).toEqual([]);
  });

test("Glass is solid in high contrast", async ({ page }) => {
  await page.goto("/?part=TableChart&look=glass&theme=contrast-light");
  await page.waitForSelector("html[data-ready]", { state: "attached" });
  const ground = () =>
    page.evaluate(() => getComputedStyle(document.querySelector(".look-card") as Element).backgroundColor);
  expect(await ground()).toBe("rgb(255, 255, 255)");
  await page.goto("/?part=TableChart&look=glass&theme=quiet-light");
  await page.waitForSelector("html[data-ready]", { state: "attached" });
  expect(await ground()).toMatch(/\/ 0\.7|, 0\.7/);
});

test("the check finds words that are too faint for what is behind them", async ({ page }) => {
  await page.goto("/?part=Button");
  await page.waitForSelector("html[data-ready]", { state: "attached" });
  await page.evaluate(() => {
    document.body.innerHTML =
      '<div style="background:linear-gradient(90deg,#fff 70%,#777 70%);width:300px;font-size:16px"><p style="color:#555;white-space:nowrap">Words that run from a pale ground over a dark one</p></div>';
  });
  await page.addStyleTag({ content: withoutWords });
  const picture = await page.screenshot();
  const { faint } = await page.evaluate(faintOnPicture, picture.toString("base64"));
  expect(faint).toHaveLength(1);
});
