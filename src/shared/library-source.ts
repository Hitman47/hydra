/**
 * Library origins shared by the classic and Big Picture library views.
 * Extend this registry when Hydra adds another first-class library source.
 */
export const LIBRARY_SOURCES = ["hydra", "steam", "epic"] as const;

export type LibrarySource = (typeof LIBRARY_SOURCES)[number];

/**
 * Minimal shape needed to classify a library record. Keeping this structural
 * lets both the classic library and Big Picture use the same rules without
 * depending on renderer-specific types.
 */
export interface LibrarySourceGame {
  shop: string;
  platform?: string | null;
  hasActiveSteamImport?: boolean;
  hasActiveEpicImport?: boolean;
  members?: readonly LibrarySourceGame[];
  discs?: readonly { path?: string | null }[] | null;
}

export const isLibrarySource = (value: unknown): value is LibrarySource =>
  typeof value === "string" &&
  (LIBRARY_SOURCES as readonly string[]).includes(value);

export const isSteamLibraryGame = (game: LibrarySourceGame) =>
  game.hasActiveSteamImport === true;

/** Mirrors the source classification already used by the classic library. */
export const getLibraryGameSource = (
  game: LibrarySourceGame
): LibrarySource =>
  game.shop === "epic" && game.hasActiveEpicImport
    ? "epic"
    : isSteamLibraryGame(game)
      ? "steam"
      : "hydra";

/**
 * Returns all real source origins represented by a game or grouped game.
 * LaunchBox classics are intentionally excluded: they are classified by
 * their console/platform, not by a PC game-store source.
 */
export const getLibraryGameSources = (
  game: LibrarySourceGame
): LibrarySource[] => {
  const sources = new Set<LibrarySource>();

  for (const member of game.members ?? [game]) {
    if (member.shop === "launchbox") continue;
    sources.add(getLibraryGameSource(member));
  }

  return LIBRARY_SOURCES.filter((source) => sources.has(source));
};

/**
 * Sources actually represented by the supplied games. Unlike the classic
 * library's legacy options list, this does not add Hydra when it has no games.
 */
export const getPresentLibrarySources = (
  games: readonly LibrarySourceGame[]
): LibrarySource[] => {
  const sources = new Set<LibrarySource>();

  for (const game of games) {
    for (const source of getLibraryGameSources(game)) {
      sources.add(source);
    }
  }

  return LIBRARY_SOURCES.filter((source) => sources.has(source));
};