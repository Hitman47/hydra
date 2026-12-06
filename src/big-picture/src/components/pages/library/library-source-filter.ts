import {
  getLibraryGameSources,
  isLibrarySource,
  LIBRARY_SOURCES,
  type LibrarySource,
  type LibrarySourceGame,
} from "../../../../../shared/library-source.js";

/**
 * Reads a stored Big Picture source selection. Unknown values and duplicates
 * are ignored, and the result always follows the shared source registry order.
 */
export function parseStoredBigPictureLibrarySources(
  value: string | null
): LibrarySource[] {
  if (!value) return [];

  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];

    const selected = new Set(parsed.filter(isLibrarySource));
    return LIBRARY_SOURCES.filter((source) => selected.has(source));
  } catch {
    return [];
  }
}

/**
 * Drops selected sources that are not currently represented in the library.
 * This prevents a persisted filter from hiding every game after an import is
 * disconnected, without discarding the stored preference permanently.
 */
export function getAvailableSelectedLibrarySources(
  selectedSources: readonly LibrarySource[],
  availableSources: readonly LibrarySource[]
): LibrarySource[] {
  const selected = new Set(selectedSources);
  return availableSources.filter((source) => selected.has(source));
}

/**
 * Reads selected Classics platforms from localStorage. Platform names are
 * supplied by the LaunchBox metadata already stored on each library game.
 */
export function parseStoredBigPictureLibraryPlatforms(
  value: string | null
): string[] {
  if (!value) return [];

  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];

    return [...new Set(
      parsed
        .filter((platform): platform is string =>
          typeof platform === "string" && platform.trim().length > 0
        )
        .map((platform) => platform.trim())
    )];
  } catch {
    return [];
  }
}

/**
 * Lists only platforms that are actually present on LaunchBox library games.
 * Group members are inspected so grouped entries keep their real platform.
 */
export function getPresentLibraryPlatforms(
  games: readonly LibrarySourceGame[]
): string[] {
  const platforms = new Set<string>();

  for (const game of games) {
    for (const member of game.members ?? [game]) {
      if (member.shop !== "launchbox") continue;
      const platform = member.platform?.trim();
      if (platform) platforms.add(platform);
    }
  }

  return [...platforms].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
}

/**
 * Intersects a saved Classics platform selection with the platforms currently
 * represented in the library. Stale choices remain stored but are inactive.
 */
export function getAvailableSelectedLibraryPlatforms(
  selectedPlatforms: readonly string[],
  availablePlatforms: readonly string[]
): string[] {
  const selected = new Set(selectedPlatforms);
  return availablePlatforms.filter((platform) => selected.has(platform));
}

/**
 * Filters grouped library entries to LaunchBox games on selected platforms.
 * When a platform is selected, PC storefront-only entries are excluded.
 */
export function filterLibraryByPlatforms<TGame extends LibrarySourceGame>(
  games: TGame[],
  selectedPlatforms: readonly string[]
): TGame[] {
  if (selectedPlatforms.length === 0) return games;

  const selected = new Set(selectedPlatforms);
  return games.filter((game) =>
    (game.members ?? [game]).some(
      (member) =>
        member.shop === "launchbox" &&
        typeof member.platform === "string" &&
        selected.has(member.platform.trim())
    )
  );
}

/**
 * Filters grouped library entries to PC games from the selected sources.
 * When a source is selected, LaunchBox-only classics are excluded.
 */
export function filterLibraryBySources<TGame extends LibrarySourceGame>(
  games: TGame[],
  selectedSources: readonly LibrarySource[]
): TGame[] {
  if (selectedSources.length === 0) return games;

  const selected = new Set(selectedSources);

  return games.filter((game) =>
    getLibraryGameSources(game).some((source) => selected.has(source))
  );
}

/**
 * Applies source and platform selections to the same library view.
 * A single active filter restricts the result to its own game category.
 * When both are active, matching PC games OR matching LaunchBox games remain.
 */
export function filterLibraryBySourcesAndPlatforms<
  TGame extends LibrarySourceGame,
>(
  games: TGame[],
  selectedSources: readonly LibrarySource[],
  selectedPlatforms: readonly string[]
): TGame[] {
  if (selectedSources.length === 0) {
    return filterLibraryByPlatforms(games, selectedPlatforms);
  }

  if (selectedPlatforms.length === 0) {
    return filterLibraryBySources(games, selectedSources);
  }

  const selectedSourcesSet = new Set(selectedSources);
  const selectedPlatformsSet = new Set(selectedPlatforms);

  return games.filter((game) =>
    (game.members ?? [game]).some((member) => {
      if (member.shop === "launchbox") {
        return (
          typeof member.platform === "string" &&
          selectedPlatformsSet.has(member.platform.trim())
        );
      }

      return getLibraryGameSources(member).some((source) =>
        selectedSourcesSet.has(source)
      );
    })
  );
}