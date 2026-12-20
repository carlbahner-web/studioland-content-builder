/* TWO TABS. The builder open in two tabs of one browser kept whichever tab
 * changed last: both wrote the one draft, so a reload of the other tab opened
 * its neighbour's design and its own new layers were gone (Godzilla, 19 Dec
 * 2026). Each tab now keeps a draft of its own; see store.ts. */
import { strict as assert } from "node:assert";
import { after, test } from "node:test";
import { add, newContext, open, stop } from "./harness.ts";

after(stop);

test("two tabs do not wipe each other's new layers", async () => {
  const browser = await newContext();
  const a = await open({ context: browser });
  await a.page.keyboard.press("Control+a");
  await a.page.keyboard.press("Delete");
  await add(a, "Rule");
  await a.page.waitForTimeout(700);
  assert.equal(await a.layers(), 1);

  const b = await open({ context: browser, keepStorage: true });
  assert.equal(await b.layers(), 1, "a new tab opens the latest draft");
  await add(b, "Starburst");
  await add(b, "Starburst");
  await b.page.waitForTimeout(700);
  assert.equal(await b.layers(), 3);

  // A changes after B, so with one shared draft A's would be all that is left.
  await add(a, "Rule");
  await a.page.waitForTimeout(700);
  assert.equal(await a.layers(), 2);

  await b.reload();
  assert.equal(await b.layers(), 3, "the second tab's layers survive a reload");
  await a.reload();
  assert.equal(await a.layers(), 2, "the first tab's layers survive a reload");

  // A new tab opens the design changed last.
  const c = await open({ context: browser, keepStorage: true });
  assert.equal(await c.layers(), 2, "a new tab opens the draft changed last");

  for (const ed of [a, b, c]) assert.deepEqual(ed.errors, [], "the page logged errors");
  await browser.close();
});
