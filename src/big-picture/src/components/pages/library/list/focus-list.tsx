
import type { LibraryGame } from "@types";
import { useCallback, useEffect, useMemo } from "react";
import { useNavigationStore } from "../../../../stores";
import { GridFocusGroup } from "../../../common";
import type { FocusOverrides } from "../../../../services";
import {
  getLibraryFocusListItemId,
  LIBRARY_FOCUS_LIST_REGION_ID,
} from "../navigation";
import {
  useLibraryListColumnCount,
  useLibraryListNavigation,
} from "../list-navigation";
import { HorizontalLibraryGameListCard } from "../game-card";
import { useLibraryRowVirtualizer } from "../use-library-row-virtualizer";
import { useLibraryVirtualNavigation } from "../use-library-virtual-navigation";

import "./focus-list.scss";

export interface LibraryFocusListProps {
  games: LibraryGame[];
  contextMenuGameId?: string | null;
  onOpenContextMenu?: (
    game: LibraryGame,
    position: { x: number; y: number },
    restoreFocusId: string
  ) => void;
}

interface LibraryFocusListContentProps extends LibraryFocusListProps {
  columnCount: number;
  navigationOverridesByItemId: Record<string, FocusOverrides>;
}

function LibraryFocusListContent({
  games,
  contextMenuGameId,
  onOpenContextMenu,
  columnCount,
  navigationOverridesByItemId,
}: Readonly<LibraryFocusListContentProps>) {
  const rowCount = Math.ceil(games.length / columnCount);
  const estimateRowHeight = 360;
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
    getItemId: getLibraryFocusListItemId,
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
          getLibraryFocusListItemId(game.id),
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
      className="library-focus-list__virtual-content"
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
            className={`library-focus-list__virtual-row${isLastRow ? " library-focus-list__virtual-row--last" : ""}`}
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
              <HorizontalLibraryGameListCard
                key={game.id}
                game={game}
                contextMenuOpen={contextMenuGameId === game.id}
                onOpenContextMenu={onOpenContextMenu}
                registerNavigationNode={false}
                registerItemActions={false}
                navigationOverrides={
                  navigationOverridesByItemId[
                    getLibraryFocusListItemId(game.id)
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

export function LibraryFocusList({
  games,
  contextMenuGameId = null,
  onOpenContextMenu,
}: Readonly<LibraryFocusListProps>) {
  const columnCount = useLibraryListColumnCount();
  const navigationOverridesByItemId = useLibraryListNavigation(
    games,
    columnCount
  );

  return (
    <section className="library-focus-list">
      <GridFocusGroup
        className="library-focus-list__grid"
        regionId={LIBRARY_FOCUS_LIST_REGION_ID}
      >
        <LibraryFocusListContent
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
