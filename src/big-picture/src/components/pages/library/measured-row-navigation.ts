import type { LibraryGame } from "@types";
import { useMemo } from "react";
import type { FocusOverrides } from "../../../services";
import { LIBRARY_FILTERS_TOOLBAR_REGION_ID } from "./navigation";
import { BIG_PICTURE_SIDEBAR_REGION_ID } from "../../../layout/navigation";
import { getClosestItemByCenterX } from "../../../helpers/row-navigation-utils";

interface ItemPosition {
  id: string;
  centerX: number;
}

interface UseMeasuredRowNavigationParams {
  games: LibraryGame[];
  getItemId: (gameId: string) => string;
  columnCount: number;
}

function buildFocusOverridesForItem(
  item: ItemPosition,
  row: ItemPosition[],
  itemIndex: number,
  rowIndex: number,
  rows: ItemPosition[][]
): FocusOverrides {
  const leftItem = row[itemIndex - 1];
  const rightItem = row[itemIndex + 1];
  const upItem = getClosestItemByCenterX(rows[rowIndex - 1], item.centerX);
  const downItem = getClosestItemByCenterX(rows[rowIndex + 1], item.centerX);

  return {
    ...(leftItem
      ? { left: { type: "item" as const, itemId: leftItem.id } }
      : rowIndex === 0
        ? {
            left: {
              type: "region" as const,
              regionId: BIG_PICTURE_SIDEBAR_REGION_ID,
              entryDirection: "right" as const,
              preferRememberedFocus: true,
            },
          }
        : { left: { type: "block" as const } }),
    ...(rightItem
      ? { right: { type: "item" as const, itemId: rightItem.id } }
      : { right: { type: "block" as const } }),
    ...(upItem
      ? { up: { type: "item" as const, itemId: upItem.id } }
      : {
          up: {
            type: "region" as const,
            regionId: LIBRARY_FILTERS_TOOLBAR_REGION_ID,
            entryDirection: "down" as const,
          },
        }),
    ...(downItem
      ? { down: { type: "item" as const, itemId: downItem.id } }
      : { down: { type: "block" as const } }),
  };
}

function buildOverridesMapFromRows(rows: ItemPosition[][]) {
  const nextOverridesByItemId: Record<string, FocusOverrides> = {};

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex];

    for (let itemIndex = 0; itemIndex < row.length; itemIndex++) {
      const item = row[itemIndex];
      nextOverridesByItemId[item.id] = buildFocusOverridesForItem(
        item,
        row,
        itemIndex,
        rowIndex,
        rows
      );
    }
  }

  return nextOverridesByItemId;
}

/**
 * The library uses fixed CSS grid columns. Build focus neighbours from the
 * same row-major order instead of measuring every card in the DOM.
 */
export function useMeasuredRowNavigation({
  games,
  getItemId,
  columnCount,
}: Readonly<UseMeasuredRowNavigationParams>) {
  return useMemo(() => {
    const columns = Math.max(1, Math.floor(columnCount) || 1);
    const rows: ItemPosition[][] = [];

    for (let index = 0; index < games.length; index += columns) {
      const row = games.slice(index, index + columns).map((game, columnIndex) => ({
        id: getItemId(game.id),
        centerX: columnIndex,
      }));
      rows.push(row);
    }

    return buildOverridesMapFromRows(rows);
  }, [columnCount, games, getItemId]);
}
