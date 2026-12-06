import assert from "node:assert/strict";
import { test } from "node:test";
import { getSessionScopedKeysToClear } from "./session-state-keys.js";

const BIG_PICTURE_LIBRARY_SOURCES_KEY = "hydra:big-picture:library-sources";

test("clears the Big Picture source filter when filter persistence is disabled", () => {
  assert.ok(
    getSessionScopedKeysToClear(false).includes(BIG_PICTURE_LIBRARY_SOURCES_KEY)
  );
});

test("keeps the Big Picture source filter when filter persistence is enabled", () => {
  assert.ok(
    !getSessionScopedKeysToClear(true).includes(BIG_PICTURE_LIBRARY_SOURCES_KEY)
  );
});