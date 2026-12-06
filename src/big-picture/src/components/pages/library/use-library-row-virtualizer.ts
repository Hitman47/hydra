
import { useLayoutEffect, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

export function useLibraryRowVirtualizer(count: number, estimateSize: number) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scrollElement, setScrollElement] = useState<HTMLElement | null>(null);
  const [scrollMargin, setScrollMargin] = useState(0);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const scroller = container?.closest<HTMLElement>(".library-page");

    if (!container || !scroller) return;

    setScrollElement(scroller);

    const updateScrollMargin = () => {
      const containerRect = container.getBoundingClientRect();
      const scrollerRect = scroller.getBoundingClientRect();
      const nextMargin =
        containerRect.top - scrollerRect.top + scroller.scrollTop;

      setScrollMargin(Math.max(0, nextMargin));
    };

    updateScrollMargin();

    const observer = new ResizeObserver(updateScrollMargin);
    observer.observe(container);
    observer.observe(scroller);
    globalThis.addEventListener("resize", updateScrollMargin);

    return () => {
      observer.disconnect();
      globalThis.removeEventListener("resize", updateScrollMargin);
    };
  }, []);

  const virtualizer = useVirtualizer({
    count,
    getScrollElement: () => scrollElement,
    estimateSize: () => estimateSize,
    overscan: 5,
    scrollMargin,
    measureElement: (element) => element.getBoundingClientRect().height,
  });

  return { containerRef, virtualizer, scrollMargin };
}
