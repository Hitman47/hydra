import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  filterLibraryByPlatforms,
  getAvailableSelectedLibraryPlatforms,
  getPresentLibraryPlatforms,
  parseStoredBigPictureLibraryPlatforms,
} from "./library-source-filter.js";

const ps1 = {
  shop: "launchbox",
  platform: "Sony Playstation",
  discs: [{ path: "/roms/ps1/game.bin" }],
};
const ps2 = {
  shop: "launchbox",
  platform: "Sony Playstation 2",
  discs: [{ path: "/roms/ps2/game.iso" }],
};
const steam = { shop: "steam", platform: null };

describe("Big Picture Classics platform filters", () => {
  it("lists distinct platforms from LaunchBox games with platform metadata, including grouped members", () => {
    const games = [
      ps1,
      ps2,
      steam,
      { shop: "launchbox", members: [ps1, ps2] },
      { shop: "launchbox", platform: "  ", discs: [{ path: "/roms/unknown.bin" }] },
      { shop: "launchbox", platform: "Nintendo Switch" },
      { shop: "launchbox", platform: "Game Boy Advance", discs: [] },
      { shop: "launchbox", platform: "Dreamcast", discs: [{ path: "  " }] },
    ];

    assert.deepEqual(getPresentLibraryPlatforms(games), [
      "Dreamcast",
      "Game Boy Advance",
      "Nintendo Switch",
      "Sony Playstation",
      "Sony Playstation 2",
    ]);
  });

  it("filters selected LaunchBox platforms while retaining PC games", () => {
    const games = [ps1, ps2, steam];
    assert.deepEqual(filterLibraryByPlatforms(games, ["Sony Playstation 2"]), [
      ps2,
    
      { shop: "steam", platform: null },
    ]);
    assert.deepEqual(filterLibraryByPlatforms(games, []), [ps1, ps2,
      { shop: "steam", platform: null },
    ]);
  });

  it("ignores malformed values and removes duplicates from storage", () => {
    assert.deepEqual(
      parseStoredBigPictureLibraryPlatforms(
        '["Sony Playstation 2", "Sony Playstation 2", 4, null, ""]'
      ),
      ["Sony Playstation 2"]
    );
    assert.deepEqual(parseStoredBigPictureLibraryPlatforms("not-json"), []);
    assert.deepEqual(
      getAvailableSelectedLibraryPlatforms(
        ["Missing platform", "Sony Playstation 2"],
        ["Sony Playstation", "Sony Playstation 2"]
      ),
      ["Sony Playstation 2"]
    );
  });
});