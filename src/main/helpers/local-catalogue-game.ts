import type { Game, GameShop, ShopAssets } from "@types";

export type LocalCatalogueGameShop = Extract<GameShop, "steam" | "epic">;

type LocalCatalogueGameAssets = Pick<
  ShopAssets,
  "title" | "iconUrl" | "libraryHeroImageUrl" | "logoImageUrl"
>;

/**
 * Creates a normal local library record for a catalogue item that was not
 * previously added to the library. It deliberately keeps the catalogue shop
 * and object ID instead of creating a separate custom-game identity.
 */
export function createLocalCatalogueGameRecord(
  shop: LocalCatalogueGameShop,
  objectId: string,
  assets: LocalCatalogueGameAssets | null
): Game {
  return {
    title: assets?.title ?? objectId,
    iconUrl: assets?.iconUrl ?? null,
    libraryHeroImageUrl: assets?.libraryHeroImageUrl ?? null,
    logoImageUrl: assets?.logoImageUrl ?? null,
    playTimeInMilliseconds: 0,
    lastTimePlayed: null,
    addedToLibraryAt: new Date(),
    objectId,
    shop,
    remoteId: null,
    isDeleted: false,
    source: "hydra",
  };
}
