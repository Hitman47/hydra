import assert from "node:assert/strict";
import { test } from "node:test";
import type { LibrarySourceGame } from "../../../../../shared/library-source.js";
import {
  filterLibraryByPlatforms,
  filterLibraryBySources,
  filterLibraryBySourcesAndPlatforms,
  getAvailableSelectedLibrarySources,
  parseStoredBigPictureLibrarySources,
} from "./library-source-filter.js";

const hydraGame: LibrarySourceGame = { shop: "hydra" };
const steamGame: LibrarySourceGame = {
  shop: "steam",
  hasActiveSteamImport: true,
};
const epicGame: LibrarySourceGame = {
  shop: "epic",
  hasActiveEpicImport: true,
};
const groupedGame: LibrarySourceGame = {
  shop: "hydra",
  members: [hydraGame, steamGame],
};
const classicsGame: LibrarySourceGame = { shop: "launchbox", platform: "Sony Playstation 2" };
const games = [hydraGame, steamGame, epicGame, groupedGame, classicsGame];

test("returns every game when no source is selected", () => {
  assert.deepEqual(filterLibraryBySources(games, []), games);
});

test("filters to the selected PC source and excludes LaunchBox classics", () => {
  assert.deepEqual(filterLibraryBySources(games, ["steam"]), [
    steamGame,
    groupedGame,
  ]);
});

test("multiple selected sources use union semantics without classics", () => {
  assert.deepEqual(filterLibraryBySources(games, ["steam", "epic"]), [
    steamGame,
    epicGame,
    groupedGame,
  ]);
});

test("filters to the selected LaunchBox platform and excludes PC games", () => {
  assert.deepEqual(
    filterLibraryByPlatforms(games, ["Sony Playstation 2"]),
    [classicsGame]
  );
});

test("a selected PC source takes precedence over a stale Classics platform selection", () => {
  assert.deepEqual(
    filterLibraryBySourcesAndPlatforms(
      games,
      ["epic"],
      ["Sony Playstation 2"]
    ),
    [epicGame]
  );
});

test("a Classics platform selection applies when no PC source is selected", () => {
  assert.deepEqual(
    filterLibraryBySourcesAndPlatforms(
      games,
      [],
      ["Sony Playstation 2"]
    ),
    [classicsGame]
  );
});

test("returns every game when neither source nor platform is selected", () => {
  assert.deepEqual(filterLibraryBySourcesAndPlatforms(games, [], []), games);
});

test("a source selection returns no result for a LaunchBox-only library", () => {
  assert.deepEqual(filterLibraryBySources([classicsGame], ["epic"]), []);
});
test("keeps a single valid stored source selection", () => {
  assert.deepEqual(
    parseStoredBigPictureLibrarySources('["epic", "unknown", "epic"]'),
    ["epic"]
  );
});

test("clears legacy multi-source selections instead of combining stores", () => {
  assert.deepEqual(
    parseStoredBigPictureLibrarySources('["epic", "steam", "hydra"]'),
    []
  );
});

test("returns no selected sources for empty or malformed storage", () => {
  assert.deepEqual(parseStoredBigPictureLibrarySources(null), []);
  assert.deepEqual(parseStoredBigPictureLibrarySources(""), []);
  assert.deepEqual(parseStoredBigPictureLibrarySources("not-json"), []);
  assert.deepEqual(parseStoredBigPictureLibrarySources("{}"), []);
});

test("ignores stored filters for sources that are not currently available", () => {
  assert.deepEqual(
    getAvailableSelectedLibrarySources(["steam", "epic"], ["steam"]),
    ["steam"]
  );
  assert.deepEqual(
    getAvailableSelectedLibrarySources(["epic"], ["hydra", "steam"]),
    []
  );
});