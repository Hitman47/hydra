/**
 * Build identity for the optional parallel Big Picture package.
 * electron.vite.config.ts replaces process.env.HYDRA_APP_VARIANT in the main bundle.
 * Normal builds and Node-based tests default to the official Hydra identity.
 */
export const IS_BIG_PICTURE_BUILD =
  process.env.HYDRA_APP_VARIANT === "bigpicture";

export const APP_PROTOCOL = IS_BIG_PICTURE_BUILD
  ? "hydralauncher-bigpicture"
  : "hydralauncher";

export const APP_USER_MODEL_ID = IS_BIG_PICTURE_BUILD
  ? "gg.hydralauncher.hydrabigpicture"
  : "gg.hydralauncher.hydra";