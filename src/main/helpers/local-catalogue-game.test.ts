import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createLocalCatalogueGameRecord } from "./local-catalogue-game.js";

describe("createLocalCatalogueGameRecord", () => {
  it("keeps the existing catalogue identity and catalogue artwork", () => {
    const assets = {
      title: "Cyberpunk 2077",
      iconUrl: "https://cdn.example/icon.jpg",
      libraryHeroImageUrl: "https://cdn.example/hero.jpg",
      logoImageUrl: "https://cdn.example/logo.png",
    };

    const game = createLocalCatalogueGameRecord("steam", "1091500", assets);

    assert.equal(game.shop, "steam");
    assert.equal(game.objectId, "1091500");
    assert.equal(game.title, "Cyberpunk 2077");
    assert.equal(game.iconUrl, assets.iconUrl);
    assert.equal(game.libraryHeroImageUrl, assets.libraryHeroImageUrl);
    assert.equal(game.logoImageUrl, assets.logoImageUrl);
    assert.equal(game.source, "hydra");
    assert.equal(game.remoteId, null);
    assert.equal(game.isDeleted, false);
    assert.equal(game.playTimeInMilliseconds, 0);
    assert.ok(game.addedToLibraryAt instanceof Date);
    assert.equal("canonicalId" in game, false);
    assert.notEqual(game.shop, "custom");
  });

  it("uses safe defaults when catalogue artwork has not been cached", () => {
    const game = createLocalCatalogueGameRecord("epic", "cyberpunk-namespace", null);

    assert.equal(game.title, "cyberpunk-namespace");
    assert.equal(game.iconUrl, null);
    assert.equal(game.libraryHeroImageUrl, null);
    assert.equal(game.logoImageUrl, null);
  });
});
