import type { LibraryGame } from "@types";
import { getPresentLibrarySources, groupLibraryGames, type LibrarySource } from "@shared";
import { useDeferredValue, useMemo } from "react";
import { useRunningGameIds } from "../../../hooks/use-running-game-ids.hook";
import {
  getFirstLibraryFocusGridItemId,
  getFirstLibraryFocusListItemId,
} from "./navigation";
import {
  filterLibraryByPlatforms,
  filterLibraryBySources,
  getAvailableSelectedLibraryPlatforms,
  getAvailableSelectedLibrarySources,
  getPresentLibraryPlatforms as getPresentBigPictureLibraryPlatforms,
} from "./library-source-filter";
import {
  filterLibraryByTab,
  filterLibraryBySecondaryFilter,
  getLastPlayedGames,
  getLibraryFilterCounts,
  matchesSearchQuery,
  sortByLastPlayed,
  sortLibraryGames,
  type LibraryFilterTab,
  type LibrarySecondaryFilter,
  type LibrarySortOption,
} from "./library-data";

export function useLibraryPageData(
  library: LibraryGame[],
  selectedTab: LibraryFilterTab,
  search: string,
  sortBy: LibrarySortOption,
  secondaryFilter: LibrarySecondaryFilter,
  selectedSources: readonly LibrarySource[],
  selectedPlatforms: readonly string[]
) {
  const deferredSearch = useDeferredValue(search);
  const runningGameIds = useRunningGameIds();
  const groupedLibrary = useMemo(
    () => groupLibraryGames(library, runningGameIds),
    [library, runningGameIds]
  );

  const availableSources = useMemo(
    () => getPresentLibrarySources(groupedLibrary),
    [groupedLibrary]
  );

  const availablePlatforms = useMemo(
    () => getPresentBigPictureLibraryPlatforms(groupedLibrary),
    [groupedLibrary]
  );

  const lastPlayedSortedLibrary = useMemo(() => {
    return [...groupedLibrary].sort(sortByLastPlayed);
  }, [groupedLibrary]);

  const filteredLibrary = useMemo(() => {
    const tabFilteredLibrary = filterLibraryByTab(groupedLibrary, selectedTab);
    // Platform selections affect LaunchBox entries only; PC entries remain visible.
    const platformFilteredLibrary =
      selectedTab === "moderns"
        ? tabFilteredLibrary
        : filterLibraryByPlatforms(
            tabFilteredLibrary,
            getAvailableSelectedLibraryPlatforms(
              selectedPlatforms,
              availablePlatforms
            )
          );

    // Source selections affect PC entries only; LaunchBox entries remain visible.
    const originFilteredLibrary =
      selectedTab === "classics"
        ? platformFilteredLibrary
        : filterLibraryBySources(
            platformFilteredLibrary,
            getAvailableSelectedLibrarySources(selectedSources, availableSources)
          );
    const secondaryFilteredLibrary = filterLibraryBySecondaryFilter(
      originFilteredLibrary,
      secondaryFilter
    );
    const searchFilteredLibrary = secondaryFilteredLibrary.filter((game) =>
      matchesSearchQuery(game, deferredSearch)
    );

    return sortLibraryGames(searchFilteredLibrary, sortBy);
  }, [availablePlatforms, availableSources, deferredSearch, groupedLibrary, secondaryFilter, selectedPlatforms, selectedSources, selectedTab, sortBy]);

  const filterCounts = useMemo(() => {
    return getLibraryFilterCounts(groupedLibrary);
  }, [groupedLibrary]);

  const lastPlayedGames = useMemo(() => {
    return getLastPlayedGames(lastPlayedSortedLibrary);
  }, [lastPlayedSortedLibrary]);

  const firstGridItemId = useMemo(() => {
    return getFirstLibraryFocusGridItemId(filteredLibrary[0]?.id);
  }, [filteredLibrary]);

  const firstListItemId = useMemo(() => {
    return getFirstLibraryFocusListItemId(filteredLibrary[0]?.id);
  }, [filteredLibrary]);

  return {
    groupedLibrary,
    availableSources,
    availablePlatforms,
    filteredLibrary,
    filterCounts,
    firstGridItemId,
    firstListItemId,
    lastPlayedGames,
  };
}
