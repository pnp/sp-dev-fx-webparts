import * as React from "react";
import type {
  IUseDetailsListViewportOptions,
  IUseDetailsListViewportResult,
} from "../../models/DetailsList";
import { errorMessage, logError } from "../../hooks/useLogging";

export const useDetailsListViewport = <T>({
  itemCount,
  enableInfiniteScroll,
  infiniteScrollThreshold,
  onLoadMore,
  hasNextPage,
  isLoadingMore,
  setKey,
}: IUseDetailsListViewportOptions<T>): IUseDetailsListViewportResult => {
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const loadTriggeredForLengthRef = React.useRef(-1);
  const infiniteScrollArmedRef = React.useRef(true);
  const generation = React.useRef(0);
  const [viewportWidth, setViewportWidth] = React.useState(0);
  const [viewportHeight, setViewportHeight] = React.useState(0);
  const [scrollTop, setScrollTop] = React.useState(0);
  const [isLoadingMoreInternally, setIsLoadingMoreInternally] =
    React.useState(false);
  const [loadMoreError, setLoadMoreError] = React.useState<string>();

  React.useEffect(() => {
    generation.current++;
    loadTriggeredForLengthRef.current = -1;
    infiniteScrollArmedRef.current = true;
    setIsLoadingMoreInternally(false);
    setLoadMoreError(undefined);
    if (viewportRef.current) viewportRef.current.scrollTop = 0;
    setScrollTop(0);
    return () => {
      generation.current++;
    };
  }, [setKey]);

  React.useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return undefined;
    }

    const resizeObserver = new ResizeObserver((entries): void => {
      const entry = entries.find((candidate) => candidate.target === viewport);
      if (!entry) {
        return;
      }

      setViewportWidth(entry.contentRect.width);
      setViewportHeight(viewport.clientHeight);
    });
    resizeObserver.observe(viewport);
    // Width waits for the content-box report because clientWidth rounds fractional CSS pixels.
    setViewportHeight(viewport.clientHeight);

    return () => resizeObserver.disconnect();
  }, []);

  React.useEffect(() => {
    if (itemCount !== loadTriggeredForLengthRef.current) {
      setIsLoadingMoreInternally(false);
      infiniteScrollArmedRef.current = true;
    }
  }, [itemCount]);

  const triggerLoadMore = React.useCallback((): void => {
    if (
      !enableInfiniteScroll ||
      !hasNextPage ||
      !onLoadMore ||
      isLoadingMore ||
      isLoadingMoreInternally ||
      loadTriggeredForLengthRef.current === itemCount
    ) {
      return;
    }

    loadTriggeredForLengthRef.current = itemCount;
    infiniteScrollArmedRef.current = false;
    const version = generation.current;
    setLoadMoreError(undefined);
    setIsLoadingMoreInternally(true);
    Promise.resolve()
      .then(onLoadMore)
      .catch((failure: unknown) => {
        if (generation.current !== version) return;
        logError("DetailsList", failure);
        loadTriggeredForLengthRef.current = -1;
        infiniteScrollArmedRef.current = true;
        setLoadMoreError(errorMessage(failure));
      })
      .finally(() => {
        if (generation.current === version) setIsLoadingMoreInternally(false);
      });
  }, [
    enableInfiniteScroll,
    hasNextPage,
    isLoadingMore,
    isLoadingMoreInternally,
    itemCount,
    onLoadMore,
  ]);

  const handleScroll = React.useCallback(
    (event: React.UIEvent<HTMLDivElement>): void => {
      const viewport = event.currentTarget;
      setScrollTop(viewport.scrollTop);
      const remainingScroll =
        viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
      if (
        remainingScroll <= infiniteScrollThreshold &&
        infiniteScrollArmedRef.current
      ) {
        triggerLoadMore();
      }
    },
    [infiniteScrollThreshold, triggerLoadMore],
  );

  const handleScrollIntent = React.useCallback(
    (viewport: HTMLDivElement): void => {
      if (isLoadingMore || isLoadingMoreInternally) {
        return;
      }
      infiniteScrollArmedRef.current = true;
      const remainingScroll =
        viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
      if (remainingScroll <= infiniteScrollThreshold) {
        triggerLoadMore();
      }
    },
    [
      infiniteScrollThreshold,
      isLoadingMore,
      isLoadingMoreInternally,
      triggerLoadMore,
    ],
  );

  return {
    viewportRef,
    viewportWidth,
    viewportHeight,
    scrollTop,
    setScrollTop,
    isLoadingMoreInternally,
    loadMoreError,
    handleScroll,
    handleScrollIntent,
  };
};
