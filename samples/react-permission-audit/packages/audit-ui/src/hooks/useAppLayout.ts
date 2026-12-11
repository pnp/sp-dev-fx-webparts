import * as React from "react";
import type { IAppLayout, IAppLayoutOptions } from "../models/Hooks";

/**
 * Fills the remaining viewport height (unless a fixed height is given) and
 * reports whether the app is narrow. Mobile first: the layout starts compact,
 * navigation opens inline on hosts 768px or wider unless compact is forced.
 */
export function useAppLayout(
  root: React.RefObject<HTMLElement>,
  options: IAppLayoutOptions = {},
): IAppLayout {
  const {
    compact: forceCompact = false,
    height: fixedHeight,
    minHeight = 480,
    bottomGap = 16,
  } = options;
  const [compact, setCompact] = React.useState(true);
  const [navigationOpen, setNavigationOpen] = React.useState(false);
  const [height, setHeight] = React.useState<number>();
  const previousCompact = React.useRef<boolean>();
  React.useEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = (): void => {
      const bounds = element.getBoundingClientRect();
      if (bounds.width <= 0) return;
      const nextCompact = forceCompact || bounds.width < 768;
      if (previousCompact.current !== nextCompact) {
        previousCompact.current = nextCompact;
        setCompact(nextCompact);
        setNavigationOpen(!nextCompact);
      }
      setHeight(
        Math.max(
          minHeight,
          fixedHeight ??
            window.innerHeight - Math.max(0, bounds.top) - bottomGap,
        ),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [root, forceCompact, fixedHeight, minHeight, bottomGap]);
  const toggleNavigation = React.useCallback(
    (): void => setNavigationOpen((value) => !value),
    [],
  );
  const closeNavigation = React.useCallback(
    (): void => setNavigationOpen(false),
    [],
  );
  return { compact, navigationOpen, height, toggleNavigation, closeNavigation };
}
