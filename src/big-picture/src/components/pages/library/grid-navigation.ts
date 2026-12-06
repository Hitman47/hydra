import type { LibraryGame } from "@types";
import { getLibraryFocusGridItemId } from "./navigation";
import { useMeasuredRowNavigation } from "./measured-row-navigation";

export function useLibraryGridNavigation(
  games: LibraryGame[],
  columnCount: number
) {
  return useMeasuredRowNavigation({
    games,
    getItemId: getLibraryFocusGridItemId,
    columnCount,
  });
}
