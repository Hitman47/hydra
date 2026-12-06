
import type { LibraryGame } from "@types";
import { useEffect, useState } from "react";
import { getLibraryFocusListItemId } from "./navigation";
import { useMeasuredRowNavigation } from "./measured-row-navigation";

function getLibraryListColumnCount() {
  if (typeof globalThis.innerWidth !== "number") return 2;
  if (globalThis.innerWidth >= 2240) return 4;
  if (globalThis.innerWidth >= 1281) return 3;
  return 2;
}

export function useLibraryListColumnCount() {
  const [columnCount, setColumnCount] = useState(getLibraryListColumnCount);

  useEffect(() => {
    const updateColumnCount = () => {
      setColumnCount(getLibraryListColumnCount());
    };

    globalThis.addEventListener("resize", updateColumnCount);
    return () => {
      globalThis.removeEventListener("resize", updateColumnCount);
    };
  }, []);

  return columnCount;
}

export function useLibraryListNavigation(
  games: LibraryGame[],
  columnCount: number
) {
  return useMeasuredRowNavigation({
    games,
    getItemId: getLibraryFocusListItemId,
    columnCount,
  });
}
