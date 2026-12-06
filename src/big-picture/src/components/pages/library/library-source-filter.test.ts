import assert from "node:assert/strict";
import { test } from "node:test";
import type { LibrarySourceGame } from "../../../../../shared/library-source.js";
import {
  filterLibraryBySources,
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
const classicsGame: LibrarySourceGame = { shop: "launchbox" };
const games = [hydraGame, steamGame, epicGame, groupedGame, classicsGame];

test("returns every game when no source is selected", () => {
  assert.deepEqual(filterLibraryBySources(games, []), games);
});

test("filters by an actual member source and retains LaunchBox classics", () => {
  assert.deepEqual(
    filterLibraryBySources(games, ["steam"]),
    [steamGame, groupedGame, classicsGame]
  );
});

test("multiple selected sources use union semantics", () => {
  assert.deepEqual(
    filterLibraryBySources(games, ["steam", "epic"]),
    [steamGame, epicGame, groupedGame, classicsGame]
  );
});

test("classics remain visible even when a selected source is absent", () => {
  assert.deepEqual(filterLibraryBySources([classicsGame], ["epic"]), [
    classicsGame,
  ]);
});
test("parses stored sources defensively and keeps registry order", () => {
  assert.deepEqual(
    parseStoredBigPictureLibrarySources('["epic", "steam", "steam", "unknown"]'),
    ["steam", "epic"]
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