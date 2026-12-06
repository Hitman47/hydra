
import type { LibraryGame } from "@types";
import { getGameCatalogueIdentity } from "@shared";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useFocusLayerId, useFocusRegionId } from "../../../context";
import {
  getBigPictureGameDetailsPath,
} from "../../../helpers";
import {
  NavigationItemActionsService,
  NavigationService,
  type FocusOverrides,
} from "../../../services";
import type { FocusItemActions } from "../../../types";

interface UseLibraryVirtualNavigationParams {
  games: LibraryGame[];
  getItemId: (gameId: string) => string;
  navigationOverridesByItemId: Record<string, FocusOverrides>;
  getRowIndex: (gameIndex: number) => number;
  scrollToRow: (rowIndex: number) => void;
  onOpenContextMenu?: (
    game: LibraryGame,
    position: { x: number; y: number },
    restoreFocusId: string
  ) => void;
}

export function useLibraryVirtualNavigation({
  games,
  getItemId,
  navigationOverridesByItemId,
  getRowIndex,
  scrollToRow,
  onOpenContextMenu,
}: Readonly<UseLibraryVirtualNavigationParams>) {
  const regionId = useFocusRegionId();
  const layerId = useFocusLayerId();
  const navigate = useNavigate();
  const onOpenContextMenuRef = useRef(onOpenContextMenu);
  const scrollToRowRef = useRef(scrollToRow);
  const getRowIndexRef = useRef(getRowIndex);
  const navigation = NavigationService.getInstance();
  const itemActions = NavigationItemActionsService.getInstance();

  onOpenContextMenuRef.current = onOpenContextMenu;
  scrollToRowRef.current = scrollToRow;
  getRowIndexRef.current = getRowIndex;

  useEffect(() => {
    if (!regionId || games.length === 0) return;

    let unregisterNodes = () => {};
    const unregisterActions: Array<() => void> = [];

    const frameId = globalThis.requestAnimationFrame(() => {
      const registrations = games.map((game, index) => {
        const itemId = getItemId(game.id);

        return {
          id: itemId,
          regionId,
          layerId,
          navigationState: "active" as const,
          navigationOrder: index,
          navigationOverrides: navigationOverridesByItemId[itemId],
          getElement: () =>
            globalThis.document.getElementById(itemId),
        };
      });

      unregisterNodes = navigation.registerNavigationNodes(registrations);

      games.forEach((game, index) => {
        const itemId = getItemId(game.id);
        const gameDetailsPath = getBigPictureGameDetailsPath({
          ...game,
          ...getGameCatalogueIdentity(game),
        });

        const actions: FocusItemActions = {
          primary: () => navigate(gameDetailsPath),
          ...(onOpenContextMenu
            ? {
                press: {
                  y: () => {
                    let attempts = 0;

                    const openWhenMounted = () => {
                      const element =
                        globalThis.document.getElementById(itemId);

                      if (element) {
                        const rect = element.getBoundingClientRect();
                        onOpenContextMenuRef.current?.(
                          game,
                          {
                            x: rect.left + rect.width / 2,
                            y: rect.top + rect.height / 2,
                          },
                          itemId
                        );
                        return;
                      }

                      if (attempts >= 12) return;

                      attempts += 1;
                      scrollToRowRef.current(getRowIndexRef.current(index));
                      globalThis.requestAnimationFrame(openWhenMounted);
                    };

                    openWhenMounted();
                  },
                },
              }
            : {}),
        };

        unregisterActions.push(
          itemActions.registerItemActions({
            itemId,
            actions,
            getElement: () =>
              globalThis.document.getElementById(itemId),
          })
        );
      });
    });

    return () => {
      globalThis.cancelAnimationFrame(frameId);
      unregisterActions.forEach((unregister) => unregister());
      unregisterNodes();
    };
  }, [
    games,
    getItemId,
    layerId,
    navigation,
    navigationOverridesByItemId,
    navigate,
    onOpenContextMenu,
    itemActions,
    regionId,
  ]);
}
