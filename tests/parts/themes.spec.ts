import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { themeNames, themes } from "../../packages/ui/gallery/themes";
import { about, parts } from "./examples";
import { cutOutlines, faintText } from "./in-page";

for (const part of parts)
  test(part, async ({ page }) => {
    const wrong: string[] = [];
    page.on("pageerror", (error) => wrong.push(`it broke: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error" || message.type() === "warning") {
        // The drawing of moving covers without a graphics card is slow, and Chrome says so.
        if (!/GPU stall|WebGL/.test(message.text())) wrong.push(`${message.type()}: ${message.text()}`);
      }
    });
    await page.setViewportSize(about(part));
    await page.goto(`/?part=${part}&theme=${themeNames[0]}`);
    await page.waitForSelector("html[data-ready]", { state: "attached" });
    // What an example opens by itself is open when nothing has changed for a moment.
    await page.waitForTimeout(300);

    const wear = (name: keyof typeof themes) =>
      page.evaluate(async ({ style, dark, highContrast }) => {
        const root = document.documentElement;
        root.dataset.style = style;
        root.dataset.mode = dark ? "dark" : "light";
        if (highContrast) root.dataset.contrast = "high";
        else delete root.dataset.contrast;
        const drawn = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        await drawn();
        // A style brings its own font, and its words have to be measured in it.
        await document.fonts.ready;
        await drawn();
        await Promise.all(
          document
            .getAnimations()
            .filter((a) => a.effect?.getTiming().iterations !== Number.POSITIVE_INFINITY)
            .map((a) => a.finished.catch(() => {})),
        );
      }, themes[name]);

    for (const name of themeNames) {
      await wear(name);
      const { faint, moving, read } = await page.evaluate(faintText, themes[name].highContrast);
      wrong.push(...faint.map((text) => `${name}: contrast ${text}`));
      if (moving) wrong.push(`${name}: ${moving} endless animations, with reduced motion`);
      expect(read, "the example shows no words").toBeGreaterThan(0);
      // Names, roles and states are the same in every theme, so all rules run once and then only the one about colour.
      // The guards around an open panel are unseen stops that send the focus back inside.
      const axe = new AxeBuilder({ page }).exclude("[data-base-ui-focus-guard]");
      const { violations } = await (name === themeNames[0]
        ? axe.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        : axe.withRules(["color-contrast"])
      ).analyze();
      for (const { id, nodes } of violations)
        wrong.push(
          ...nodes.map((node) => `${name}: ${id} at ${node.target.join(" ")}: ${node.html.slice(0, 140)}`),
        );
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 1) wrong.push(`${wide} px wider than its page`);

    // Last, because moving the focus closes what is open. The gallery lets a script move it after the first key.
    await page.keyboard.press("Shift");
    for (const name of themeNames) {
      await wear(name);
      const { cut } = await page.evaluate(cutOutlines);
      wrong.push(...cut.map((what) => `${name}: outline cut off, ${what}`));
    }
    expect([...new Set(wrong)]).toEqual([]);
  });

test("the check finds what is wrong", async ({ page }) => {
  await page.goto("/?part=Button");
  await page.waitForSelector("html[data-ready]", { state: "attached" });
  await page.keyboard.press("Shift");
  expect((await page.evaluate(cutOutlines)).focused).toBeGreaterThan(3);
  await page.evaluate(() => {
    document.body.innerHTML =
      '<p style="color:#999;background:#fff">Faint</p><div style="overflow:hidden;width:80px"><button style="width:80px">Cut</button></div>';
  });
  expect((await page.evaluate(faintText, false)).faint).toHaveLength(1);
  expect((await page.evaluate(cutOutlines)).cut).toHaveLength(1);
});
