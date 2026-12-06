
import type { LibraryGame } from "@types";
import { useCallback, useEffect, useMemo } from "react";
import { useNavigationStore } from "../../../../stores";
import { GridFocusGroup } from "../../../common";
import type { FocusOverrides } from "../../../../services";
import {
  getLibraryFocusGridItemId,
  LIBRARY_FOCUS_GRID_REGION_ID,
} from "../navigation";
import { useLibraryGridNavigation } from "../grid-navigation";
import { useLibraryGridLayout } from "./use-library-grid-layout";
import { VerticalLibraryGameCard } from "../game-card";
import { useLibraryRowVirtualizer } from "../use-library-row-virtualizer";
import { useLibraryVirtualNavigation } from "../use-library-virtual-navigation";

import "./focus-grid.scss";

export interface LibraryFocusGridProps {
  games: LibraryGame[];
  contextMenuGameId?: string | null;
  onOpenContextMenu?: (
    game: LibraryGame,
    position: { x: number; y: number },
    restoreFocusId: string
  ) => void;
}

interface LibraryFocusGridContentProps extends LibraryFocusGridProps {
  columnCount: number;
  navigationOverridesByItemId: Record<string, FocusOverrides>;
}

function LibraryFocusGridContent({
  games,
  contextMenuGameId,
  onOpenContextMenu,
  columnCount,
  navigationOverridesByItemId,
}: Readonly<LibraryFocusGridContentProps>) {
  const rowCount = Math.ceil(games.length / columnCount);
  const estimateRowHeight = 680;
  const { containerRef, virtualizer, scrollMargin } = useLibraryRowVirtualizer(
    rowCount,
    estimateRowHeight
  );
  const scrollToRow = useCallback(
    (rowIndex: number) => {
      virtualizer.scrollToIndex(rowIndex, { align: "auto" });
    },
    [virtualizer]
  );
  const getRowIndex = useCallback(
    (gameIndex: number) => Math.floor(gameIndex / columnCount),
    [columnCount]
  );

  useEffect(() => {
    virtualizer.measure();
  }, [columnCount, virtualizer]);

  useLibraryVirtualNavigation({
    games,
    getItemId: getLibraryFocusGridItemId,
    navigationOverridesByItemId,
    getRowIndex,
    scrollToRow,
    onOpenContextMenu,
  });

  const currentFocusId = useNavigationStore((state) => state.currentFocusId);
  const focusIndexById = useMemo(
    () =>
      new Map(
        games.map((game, index) => [
          getLibraryFocusGridItemId(game.id),
          index,
        ])
      ),
    [games]
  );

  useEffect(() => {
    if (!currentFocusId) return;

    const focusIndex = focusIndexById.get(currentFocusId);
    if (focusIndex === undefined) return;

    virtualizer.scrollToIndex(getRowIndex(focusIndex), { align: "auto" });
  }, [currentFocusId, focusIndexById, getRowIndex, virtualizer]);

  if (games.length === 0) return null;

  const virtualRows = virtualizer.getVirtualItems();
  const rowsToRender =
    virtualRows.length > 0
      ? virtualRows
      : Array.from(
          { length: Math.min(rowCount, 5) },
          (_, index) => ({
            index,
            start: index * estimateRowHeight + scrollMargin,
            key: index,
          })
        );

  return (
    <div
      ref={containerRef}
      className="library-focus-grid__virtual-content"
      style={{ height: virtualizer.getTotalSize() }}
    >
      {rowsToRender.map((virtualRow) => {
        const rowStartIndex = virtualRow.index * columnCount;
        const rowGames = games.slice(
          rowStartIndex,
          rowStartIndex + columnCount
        );
        const isLastRow = virtualRow.index === rowCount - 1;

        return (
          <div
            key={virtualRow.key}
            data-index={virtualRow.index}
            ref={virtualizer.measureElement}
            className={`library-focus-grid__virtual-row${isLastRow ? " library-focus-grid__virtual-row--last" : ""}`}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
              transform: `translateY(${virtualRow.start - scrollMargin}px)`,
            }}
          >
            {rowGames.map((game) => (
              <VerticalLibraryGameCard
                key={game.id}
                game={game}
                contextMenuOpen={contextMenuGameId === game.id}
                onOpenContextMenu={onOpenContextMenu}
                registerNavigationNode={false}
                registerItemActions={false}
                navigationOverrides={
                  navigationOverridesByItemId[
                    getLibraryFocusGridItemId(game.id)
                  ]
                }
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function LibraryFocusGrid({
  games,
  contextMenuGameId = null,
  onOpenContextMenu,
}: Readonly<LibraryFocusGridProps>) {
  const { style, columnCount } = useLibraryGridLayout(games.length);
  const navigationOverridesByItemId = useLibraryGridNavigation(
    games,
    columnCount
  );

  return (
    <section className="library-focus-grid">
      <GridFocusGroup
        className="library-focus-grid__grid"
        regionId={LIBRARY_FOCUS_GRID_REGION_ID}
        style={style}
      >
        <LibraryFocusGridContent
          games={games}
          contextMenuGameId={contextMenuGameId}
          onOpenContextMenu={onOpenContextMenu}
          columnCount={columnCount}
          navigationOverridesByItemId={navigationOverridesByItemId}
        />
      </GridFocusGroup>
    </section>
  );
}
