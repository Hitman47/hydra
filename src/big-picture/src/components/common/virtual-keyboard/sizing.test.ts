import assert from "node:assert/strict";
import { test } from "node:test";
import { getVirtualKeyboardDimensions } from "./sizing.js";

test("scales the same keyboard preset proportionally between 1080p and 4K", () => {
  const fullHd = getVirtualKeyboardDimensions("large", {
    width: 1920,
    height: 1080,
  });
  const ultraHd = getVirtualKeyboardDimensions("large", {
    width: 3840,
    height: 2160,
  });

  assert.equal(fullHd.keyHeight, 84);
  assert.equal(ultraHd.keyHeight, 168);
  assert.equal(fullHd.maxWidth, 1529);
  assert.equal(ultraHd.maxWidth, 3058);
  assert.equal(fullHd.keyHeight / 1080, ultraHd.keyHeight / 2160);
});

test("provides four ordered size presets at common TV resolutions", () => {
  const sizes = ["compact", "standard", "large", "extra-large"] as const;

  for (const viewport of [
    { width: 1920, height: 1080 },
    { width: 3840, height: 2160 },
  ]) {
    const dimensions = sizes.map(size =>
      getVirtualKeyboardDimensions(size, viewport)
    );

    for (let index = 1; index < dimensions.length; index += 1) {
      assert.ok(dimensions[index].keyHeight > dimensions[index - 1].keyHeight);
      assert.ok(dimensions[index].maxWidth > dimensions[index - 1].maxWidth);
    }
  }
});

test("keeps the keyboard within narrow viewports", () => {
  const viewport = { width: 1280, height: 720 };
  const dimensions = getVirtualKeyboardDimensions("extra-large", viewport);

  assert.ok(dimensions.maxWidth <= viewport.width - dimensions.dockPaddingX * 2);
  assert.ok(dimensions.keyHeight > 0);
  assert.ok(dimensions.estimatedDockHeight > dimensions.keyHeight * 5);
});
