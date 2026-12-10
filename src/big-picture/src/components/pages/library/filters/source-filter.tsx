import "./source-filter.scss";

import { flip, offset, shift, size } from "@floating-ui/dom";
import { CaretDownIcon, GameControllerIcon, StorefrontIcon } from "@phosphor-icons/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  useFloatingPanelPosition,
  useNavigation,
  useNavigationScreenActions,
} from "../../../../hooks";
import type { FocusOverrides } from "../../../../services";
import { FocusRegionContext } from "../../../context";
import {
  Checkbox,
  FocusItem,
  NavigationLayer,
  VerticalFocusGroup,
} from "../../../common";
import { MODAL_OWNED_OVERLAY_ATTRIBUTE } from "../../../common/modal";
import {
  LIBRARY_FILTERS_PLATFORM_FILTER_BUTTON_ID,
  LIBRARY_FILTERS_PLATFORM_MENU_REGION_ID,
  LIBRARY_FILTERS_SOURCE_FILTER_BUTTON_ID,
  LIBRARY_FILTERS_SOURCE_MENU_REGION_ID,
} from "../navigation";

const MENU_MIN_WIDTH = 220;
const MENU_MAX_HEIGHT = 320;
const VIEWPORT_MARGIN = 16;
const STATIC_PANEL_AUTO_UPDATE_OPTIONS = { animationFrame: false };

export interface LibraryMultiSelectFilterProps<TOption extends string = string> {
  options: readonly TOption[];
  selectedOptions: readonly TOption[];
  onSelectedOptionsChange: (options: TOption[]) => void;
  filterLabel: string;
  allLabel: string;
  isPlatformFilter: boolean;
  /** Restricts source filters to one storefront; platform filters remain multi-select. */
  singleSelect?: boolean;
  navigationOverrides?: FocusOverrides;
}

const getOptionFocusId = (index: number, triggerFocusId: string) =>
  `${triggerFocusId}-option-${index}`;

const getOptionLabel = (option: string) =>
  option.length > 0 ? option.charAt(0).toUpperCase() + option.slice(1) : option;

export function LibraryMultiSelectFilter<TOption extends string>({
  options,
  selectedOptions,
  onSelectedOptionsChange,
  filterLabel,
  allLabel,
  isPlatformFilter,
  singleSelect = false,
  navigationOverrides,
}: Readonly<LibraryMultiSelectFilterProps<TOption>>) {
  const { setFocus } = useNavigation();
  const referenceRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const triggerFocusId = isPlatformFilter
    ? LIBRARY_FILTERS_PLATFORM_FILTER_BUTTON_ID
    : LIBRARY_FILTERS_SOURCE_FILTER_BUTTON_ID;
  const menuRegionId = isPlatformFilter
    ? LIBRARY_FILTERS_PLATFORM_MENU_REGION_ID
    : LIBRARY_FILTERS_SOURCE_MENU_REGION_ID;
  const selectedSet = useMemo(() => new Set(selectedOptions), [selectedOptions]);
  const triggerLabel =
    selectedOptions.length === 0
      ? allLabel
      : `${filterLabel} (${selectedOptions.length})`;
  const initialFocusId = options[0]
    ? getOptionFocusId(0, triggerFocusId)
    : undefined;

  const restoreTriggerFocus = useCallback(() => {
    globalThis.window?.requestAnimationFrame(() => {
      setFocus(triggerFocusId);
    });
  }, [setFocus, triggerFocusId]);

  const closeMenu = useCallback(
    (restoreFocus = false) => {
      setIsOpen(false);
      if (restoreFocus) restoreTriggerFocus();
    },
    [restoreTriggerFocus]
  );

  const floatingMiddleware = useMemo(
    () => [
      offset(8),
      flip({ fallbackPlacements: ["top"] }),
      shift({ padding: VIEWPORT_MARGIN }),
      size({
        apply({ rects, elements, availableWidth, availableHeight }) {
          const maxWidth =
            Number.isFinite(availableWidth) && availableWidth > 0
              ? availableWidth
              : 360;
          const width = Math.min(
            Math.max(rects.reference.width, MENU_MIN_WIDTH),
            maxWidth
          );
          const height =
            Number.isFinite(availableHeight) && availableHeight > 0
              ? Math.min(MENU_MAX_HEIGHT, availableHeight)
              : MENU_MAX_HEIGHT;

          Object.assign(elements.floating.style, {
            width: `${width}px`,
            minWidth: `${width}px`,
            maxWidth: `${maxWidth}px`,
            maxHeight: `${height}px`,
          });
        },
      }),
    ],
    []
  );

  const { floatingRef } = useFloatingPanelPosition<HTMLDivElement>({
    isOpen,
    reference: referenceRef.current,
    placement: "bottom",
    middleware: floatingMiddleware,
    autoUpdateOptions: STATIC_PANEL_AUTO_UPDATE_OPTIONS,
  });

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        !target ||
        referenceRef.current?.contains(target) ||
        floatingRef.current?.contains(target)
      ) {
        return;
      }

      closeMenu(false);
    };

    globalThis.document.addEventListener("mousedown", handlePointerDown);
    return () => {
      globalThis.document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [closeMenu, floatingRef, isOpen]);

  useNavigationScreenActions(
    isOpen
      ? {
          press: {
            b: () => closeMenu(true),
          },
        }
      : {}
  );

  const handleTriggerClick = useCallback(() => {
    if (!isOpen) setFocus(triggerFocusId);
    setIsOpen((currentOpen) => !currentOpen);
  }, [isOpen, setFocus, triggerFocusId]);

  const handleOptionChange = useCallback(
    (option: TOption, checked: boolean) => {
      if (singleSelect) {
        onSelectedOptionsChange(checked ? [option] : []);
        return;
      }

      const next = new Set(selectedOptions);
      if (checked) next.add(option);
      else next.delete(option);

      // Preserve the deterministic order supplied by the caller.
      onSelectedOptionsChange(options.filter((available) => next.has(available)));
    },
    [onSelectedOptionsChange, options, selectedOptions, singleSelect]
  );

  if (options.length === 0) return null;

  const portalTarget =
    globalThis.document === undefined
      ? null
      : (globalThis.document.getElementById("big-picture") ??
        globalThis.document.getElementById("root") ??
        globalThis.document.body);

  return (
    <div className="dropdown-select dropdown-select--compact library-filters__select library-source-filter">
      <div ref={referenceRef} className="dropdown-select__trigger-anchor">
        <FocusItem
          id={triggerFocusId}
          asChild
          navigationOverrides={navigationOverrides}
        >
          <button
            type="button"
            className="dropdown-select__trigger"
            aria-label={filterLabel}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            data-open={isOpen || undefined}
            onClick={handleTriggerClick}
          >
            <span className="dropdown-select__trigger-main">
              <span className="dropdown-select__lead" aria-hidden="true">
                {isPlatformFilter ? (
                  <GameControllerIcon size={22} />
                ) : (
                  <StorefrontIcon size={22} />
                )}
              </span>
              <span className="dropdown-select__value">{triggerLabel}</span>
            </span>
            <CaretDownIcon
              size={18}
              className="dropdown-select__chevron"
              aria-hidden="true"
            />
          </button>
        </FocusItem>
      </div>

      {isOpen && portalTarget
        ? createPortal(
            <FocusRegionContext.Provider value={null}>
              <NavigationLayer
                rootRegionId={menuRegionId}
                initialFocusId={initialFocusId}
              >
                <div
                  ref={floatingRef}
                  className="dropdown-select__popover-wrapper library-source-filter__popover"
                  role="dialog"
                  aria-label={filterLabel}
                  {...{ [MODAL_OWNED_OVERLAY_ATTRIBUTE]: "" }}
                >
                  <VerticalFocusGroup
                    regionId={menuRegionId}
                    className="dropdown-select__menu library-source-filter__menu"
                    style={{ gap: 0 }}
                    role="group"
                    aria-label={filterLabel}
                  >
                    {options.map((option, index) => (
                      <Checkbox
                        key={option}
                        block
                        label={getOptionLabel(option)}
                        checked={selectedSet.has(option)}
                        focusId={getOptionFocusId(index, triggerFocusId)}
                        navigationOverrides={{
                          left: { type: "block" },
                          right: { type: "block" },
                        }}
                        onChange={(checked) =>
                          handleOptionChange(option, checked)
                        }
                      />
                    ))}
                  </VerticalFocusGroup>
                </div>
              </NavigationLayer>
            </FocusRegionContext.Provider>,
            portalTarget
          )
        : null}
    </div>
  );
}