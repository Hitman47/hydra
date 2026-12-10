import { updateGameRecord } from "@main/services/game-record-updater";
import { registerEvent } from "../register-event";
import { parseExecutablePath } from "../helpers/parse-executable-path";
import { getDirectorySize } from "../helpers/get-directory-size";
import { findGameRootFromExe } from "../helpers/find-game-root";
import { gamesShopAssetsSublevel, gamesSublevel, levelKeys } from "@main/level";
import { libraryWriteQueue } from "@main/services/library-sync/library-write-queue";
import {
  updateGameExecutablePath,
  updateGameTrackingExecutablePaths,
} from "@main/helpers/update-executable-path";
import { logger } from "@main/services";
import { runAutomaticCloudSaveSync } from "@main/services/cloud-save";
import { AchievementWatcherManager } from "@main/services/achievements/achievement-watcher-manager";
import type { GameShop } from "@types";
import { createLocalCatalogueGameRecord } from "@main/helpers/local-catalogue-game";

const updateExecutablePath = async (
  _event: Electron.IpcMainInvokeEvent,
  shop: GameShop,
  objectId: string,
  executablePath: string | null
) => {
  const parsedPath = executablePath
    ? parseExecutablePath(executablePath)
    : null;

  const gameKey = levelKeys.game(shop, objectId);
  const existingGame = await gamesSublevel.get(gameKey);

  // Catalogue detail pages can expose a game before it has a local library
  // record. In that case, create a standard record under the catalogue identity
  // so its executable path can be persisted without creating a custom game.
  if (
    !existingGame &&
    (parsedPath === null || (shop !== "steam" && shop !== "epic"))
  ) {
    return;
  }

  const cachedAssets = existingGame
    ? null
    : await gamesShopAssetsSublevel.get(gameKey);

  const updateResult = await libraryWriteQueue.run(async () => {
    const currentGame = await gamesSublevel.get(gameKey);
    if (currentGame?.isDeleted) return null;

    const baseGame =
      currentGame ??
      (shop === "steam" || shop === "epic"
        ? createLocalCatalogueGameRecord(shop, objectId, cachedAssets ?? null)
        : null);
    if (!baseGame) return null;

    const updatedGame = {
      ...updateGameExecutablePath(baseGame, parsedPath),
      installedSizeInBytes:
        parsedPath !== null ? (baseGame.installedSizeInBytes ?? null) : null,
      automaticCloudSync:
        executablePath === null ? false : Boolean(baseGame.automaticCloudSync),
    };

    await gamesSublevel.put(gameKey, updatedGame);
    return { previousGame: currentGame };
  });

  if (!updateResult) return;
  const environmentChanged =
    updateResult.previousGame !== undefined &&
    parsedPath !== null &&
    updateResult.previousGame.executablePath !== parsedPath;

  if (environmentChanged) {
    void runAutomaticCloudSaveSync(objectId, shop, "environment-changed");
  }

  if (parsedPath) {
    void AchievementWatcherManager.syncGameAchievementFiles(shop, objectId);
  }

  // Calculate size in background and update later
  if (parsedPath) {
    findGameRootFromExe(parsedPath)
      .then(async (gameRoot) => {
        if (!gameRoot) {
          logger.warn(`Could not determine game root for: ${parsedPath}`);
          return;
        }

        logger.log(`Game root detected: ${gameRoot} (exe: ${parsedPath})`);

        const installedSizeInBytes = await getDirectorySize(gameRoot);

        const currentGame = await gamesSublevel.get(gameKey);
        if (!currentGame) return;

        await updateGameRecord(gameKey, (current) =>
          current.executablePath === parsedPath ? { installedSizeInBytes } : {}
        );
      })
      .catch((err) => {
        logger.error(`Failed to calculate game size: ${err}`);
      });
  }
};

registerEvent("updateExecutablePath", updateExecutablePath);

const updateTrackingExecutablePaths = async (
  _event: Electron.IpcMainInvokeEvent,
  shop: GameShop,
  objectId: string,
  trackingExecutablePaths: string[]
) => {
  const parsedPaths = trackingExecutablePaths.map((trackingExecutablePath) =>
    parseExecutablePath(trackingExecutablePath)
  );

  const gameKey = levelKeys.game(shop, objectId);

  const game = await gamesSublevel.get(gameKey);
  if (!game) return;

  await updateGameRecord(gameKey, (current) =>
    updateGameTrackingExecutablePaths(current, parsedPaths)
  );
};

registerEvent("updateTrackingExecutablePaths", updateTrackingExecutablePaths);
