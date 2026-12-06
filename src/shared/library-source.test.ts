import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getLibraryGameSource,
  getLibraryGameSources,
  getPresentLibrarySources,
  isLibrarySource,
  LIBRARY_SOURCES,
} from "./library-source.js";

const game = (overrides: Record<string, unknown> = {}) => ({
  shop: "custom",
  ...overrides,
});

describe("shared library source classification", () => {
  it("keeps the existing Hydra, Steam and Epic classification rules", () => {
    assert.equal(getLibraryGameSource(game()), "hydra");
    assert.equal(
      getLibraryGameSource(game({ shop: "steam", hasActiveSteamImport: true })),
      "steam"
    );
    assert.equal(
      getLibraryGameSource(game({ shop: "epic", hasActiveEpicImport: true })),
      "epic"
    );
    assert.equal(
      getLibraryGameSource(game({ shop: "steam", hasActiveSteamImport: false })),
      "hydra"
    );
  });

  it("collects all origins represented by a grouped game", () => {
    assert.deepEqual(
      getLibraryGameSources({
        shop: "steam",
        members: [
          game(),
          game({ shop: "steam", hasActiveSteamImport: true }),
          game({ shop: "epic", hasActiveEpicImport: true }),
          game({ shop: "launchbox" }),
        ],
      }),
      ["hydra", "steam", "epic"]
    );
  });

  it("excludes LaunchBox classics and sources with no games", () => {
    assert.deepEqual(getPresentLibrarySources([]), []);
    assert.deepEqual(getPresentLibrarySources([game({ shop: "launchbox" })]), []);
    assert.deepEqual(
      getPresentLibrarySources([
        game({ shop: "epic", hasActiveEpicImport: true }),
      ]),
      ["epic"]
    );
  });

  it("keeps source ordering and rejects unknown source identifiers", () => {
    assert.deepEqual(LIBRARY_SOURCES, ["hydra", "steam", "epic"]);
    assert.equal(isLibrarySource("steam"), true);
    assert.equal(isLibrarySource("origin"), false);
    assert.equal(isLibrarySource(null), false);
  });
});