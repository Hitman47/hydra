import { app } from "electron";
import fs from "node:fs";
import path from "node:path";
import { IS_BIG_PICTURE_BUILD } from "@shared/app-variant";

if (IS_BIG_PICTURE_BUILD) {
  app.setName("Hydra Big Picture");

  const userDataPath = path.join(app.getPath("appData"), "Hydra Big Picture");
  const sessionDataPath = path.join(userDataPath, "Session Data");
  const downloadsPath = path.join(app.getPath("downloads"), "Hydra Big Picture");

  fs.mkdirSync(userDataPath, { recursive: true, mode: 0o700 });
  fs.mkdirSync(sessionDataPath, { recursive: true, mode: 0o700 });
  fs.mkdirSync(downloadsPath, { recursive: true, mode: 0o700 });

  app.setPath("userData", userDataPath);
  app.setPath("sessionData", sessionDataPath);
}