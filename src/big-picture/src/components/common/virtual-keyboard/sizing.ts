import type { BigPictureVirtualKeyboardSize } from "@types";

export interface VirtualKeyboardViewport {
  width: number;
  height: number;
}

export interface VirtualKeyboardDimensions {
  maxWidth: number;
  keyHeight: number;
  keyFontSize: number;
  keyGap: number;
  cardGap: number;
  cardPadding: number;
  dockPaddingX: number;
  dockPaddingY: number;
  keyPaddingX: number;
  keyRadius: number;
  shortcutHeight: number;
  shortcutFontSize: number;
  shortcutPaddingX: number;
  estimatedDockHeight: number;
}

interface VirtualKeyboardSizePreset {
  viewportHeightRatio: number;
  minKeyHeight: number;
  maxKeyHeight: number;
}

const SIZE_PRESETS: Record<
  BigPictureVirtualKeyboardSize,
  VirtualKeyboardSizePreset
> = {
  compact: {
    viewportHeightRatio: 0.055,
    minKeyHeight: 44,
    maxKeyHeight: 120,
  },
  standard: {
    viewportHeightRatio: 0.065,
    minKeyHeight: 52,
    maxKeyHeight: 140,
  },
  large: {
    viewportHeightRatio: 0.078,
    minKeyHeight: 60,
    maxKeyHeight: 172,
  },
  "extra-large": {
    viewportHeightRatio: 0.09,
    minKeyHeight: 68,
    maxKeyHeight: 200,
  },
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function getVirtualKeyboardDimensions(
  size: BigPictureVirtualKeyboardSize,
  viewport: VirtualKeyboardViewport
): VirtualKeyboardDimensions {
  const width = Number.isFinite(viewport.width)
    ? Math.max(1, viewport.width)
    : 1920;
  const height = Number.isFinite(viewport.height)
    ? Math.max(1, viewport.height)
    : 1080;
  const preset = SIZE_PRESETS[size] ?? SIZE_PRESETS.large;
  const keyHeight = clamp(
    Math.round(height * preset.viewportHeightRatio),
    preset.minKeyHeight,
    preset.maxKeyHeight
  );

  const dockPaddingX = Math.round(clamp(keyHeight * 0.42, 16, 64));
  const dockPaddingY = Math.round(clamp(keyHeight * 0.16, 8, 32));
  const keyGap = Math.round(clamp(keyHeight * 0.08, 4, 18));
  const cardGap = Math.round(clamp(keyHeight * 0.12, 8, 26));
  const cardPadding = Math.round(clamp(keyHeight * 0.18, 12, 36));
  const maxWidth = Math.max(
    1,
    Math.min(
      Math.round(keyHeight * 18.2),
      width - dockPaddingX * 2
    )
  );

  return {
    maxWidth,
    keyHeight,
    keyFontSize: Math.round(clamp(keyHeight * 0.28, 16, 58)),
    keyGap,
    cardGap,
    cardPadding,
    dockPaddingX,
    dockPaddingY,
    keyPaddingX: Math.round(clamp(keyHeight * 0.1, 6, 20)),
    keyRadius: Math.round(clamp(keyHeight * 0.08, 5, 16)),
    shortcutHeight: Math.round(clamp(keyHeight * 0.25, 18, 48)),
    shortcutFontSize: Math.round(clamp(keyHeight * 0.14, 9, 26)),
    shortcutPaddingX: Math.round(clamp(keyHeight * 0.1, 6, 16)),
    estimatedDockHeight:
      keyHeight * 5 + keyGap * 4 + cardPadding * 2 + dockPaddingY * 2 + 2,
  };
}
