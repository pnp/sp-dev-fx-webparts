jest.mock("@microsoft/sp-core-library", () => ({ Log: { error: jest.fn() } }));
jest.mock("@spteck/spfx-react-controls/spfx", () => ({
  useSPFxTheme: jest.fn(() => undefined),
}));

import * as React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { FluentProvider, webLightTheme } from "@fluentui/react-components";
import { Log } from "@microsoft/sp-core-library";
import {
  DetailsList,
  DetailsListLayoutMode,
  SelectionMode,
  type IDetailsListProps,
} from "@spfx-permission-audit/audit-ui";
import * as strings from "AuditUiStrings";
import type { IDetailsListTestItem } from "../models/TestFixtures";

const items: readonly IDetailsListTestItem[] = Array.from({ length: 200 }, (_, index) => ({
  key: `item-${index}`,
  name: `Name ${index}`,
  department: "Engineering",
}));
const defaults: IDetailsListProps<IDetailsListTestItem> = {
  items,
  columns: [
    {
      key: "name",
      name: "Name",
      fieldName: "name",
      minWidth: 120,
      isResizable: true,
    },
  ],
  getKey: (item) => item.key,
  layoutMode: DetailsListLayoutMode.fixedColumns,
  selectionMode: SelectionMode.none,
  enableVirtualization: true,
  rowHeight: 48,
  overscanCount: 2,
};

function Provider({ children }: React.PropsWithChildren): React.ReactElement {
  return <FluentProvider theme={webLightTheme}>{children}</FluentProvider>;
}

function scrollToBottom(region: HTMLElement, height: number): void {
  Object.defineProperty(region, "scrollHeight", {
    configurable: true,
    value: height,
  });
  fireEvent.scroll(region, { target: { scrollTop: height - 240 } });
}

describe("DetailsList", () => {
  const originalResizeObserver = globalThis.ResizeObserver;
  beforeAll(() => {
    globalThis.ResizeObserver = class {
      observe = jest.fn();
      unobserve = jest.fn();
      disconnect = jest.fn();
    };
  });
  afterAll(() => {
    globalThis.ResizeObserver = originalResizeObserver;
  });
  beforeEach(() => {
    jest
      .spyOn(HTMLElement.prototype, "clientHeight", "get")
      .mockReturnValue(240);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it("bounds mounted rows and preserves full-result ARIA counts and virtual row indexes", () => {
    const { container } = render(
      <DetailsList {...defaults} ariaRowCount={2001} />,
      { wrapper: Provider },
    );
    expect(container.querySelectorAll("[data-details-row-index]")).toHaveLength(
      8,
    );
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("2001");
    fireEvent.scroll(screen.getByRole("region"), {
      target: { scrollTop: 4800 },
    });
    expect(container.querySelectorAll("[data-details-row-index]")).toHaveLength(
      10,
    );
    expect(screen.getByText("Name 100")).not.toBeNull();
    expect(screen.queryByText("Name 0")).toBeNull();
    expect(
      container
        .querySelector('[data-details-row-index="98"]')
        ?.getAttribute("aria-rowindex"),
    ).toBe("100");
  });

  it("honors incoming shared column order and does not enable header drag/drop", () => {
    const columns = [
      ...defaults.columns,
      {
        key: "department",
        name: "Department",
        fieldName: "department" as const,
        minWidth: 120,
      },
    ];
    const { rerender } = render(
      <DetailsList {...defaults} columns={columns} />,
      { wrapper: Provider },
    );
    rerender(<DetailsList {...defaults} columns={[...columns].reverse()} />);
    expect(
      screen
        .getAllByRole("columnheader")
        .map((header) => header.getAttribute("data-details-column-key")),
    ).toEqual(["department", "name"]);
    for (const header of screen.getAllByRole("columnheader")) {
      expect(header.getAttribute("draggable")).toBe("false");
    }
  });

  it("centers an empty state within the viewport rather than the wide columns", () => {
    let notifyResize!: ResizeObserverCallback;
    const observer: ResizeObserver = {
      observe: jest.fn(),
      unobserve: jest.fn(),
      disconnect: jest.fn(),
    };
    jest.spyOn(globalThis, "ResizeObserver").mockImplementation((callback) => {
      notifyResize = callback;
      return observer;
    });
    render(
      <DetailsList
        {...defaults}
        items={[]}
        columns={[{ ...defaults.columns[0], minWidth: 5000 }]}
        emptyState={<div role="status">Nothing to show</div>}
      />,
      { wrapper: Provider },
    );
    const viewport = screen.getByRole("region");
    act(() =>
      notifyResize(
        [
          {
            target: viewport,
            contentRect: new DOMRectReadOnly(0, 0, 640, 240),
            borderBoxSize: [],
            contentBoxSize: [],
            devicePixelContentBoxSize: [],
          },
        ],
        observer,
      ),
    );
    const state = screen.getByRole("status").parentElement!;
    expect(state.style.width).toBe("640px");
    expect(state.style.minHeight).toBe("240px");
    expect(state.style.position).toBe("sticky");
    expect(state.style.left).toBe("0px");
    const body = state.closest('[role="rowgroup"]')!;
    expect(body.parentElement!.style.minWidth).toBe("5000px");
    fireEvent.scroll(viewport, { target: { scrollLeft: 900 } });
    expect(state.style.left).toBe("0px");
  });

  it("does not steal focus when records arrive after typing in search", () => {
    jest
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback) => {
        callback(0);
        return 0;
      });
    const tree = (loaded: boolean): React.ReactElement => (
      <>
        <input aria-label="Search" />
        <DetailsList {...defaults} items={loaded ? items : []} />
      </>
    );
    const { rerender } = render(tree(false), { wrapper: Provider });
    const input = screen.getByRole("textbox", { name: "Search" });
    input.focus();
    rerender(tree(true));
    expect(document.activeElement).toBe(input);
  });

  it("resizes columns from the keyboard without invoking sorting", () => {
    const onColumnResize = jest.fn();
    const onColumnHeaderClick = jest.fn();
    render(
      <DetailsList
        {...defaults}
        onColumnResize={onColumnResize}
        onColumnHeaderClick={onColumnHeaderClick}
      />,
      { wrapper: Provider },
    );
    fireEvent.keyDown(
      screen.getByRole("button", {
        name: strings.Ui.ResizeColumn.replace("{0}", "Name"),
      }),
      { key: "ArrowRight" },
    );
    expect(onColumnResize).toHaveBeenLastCalledWith(
      defaults.columns[0],
      130,
      0,
    );
    expect(
      screen
        .getByRole("columnheader")
        .closest('[role="row"]')
        ?.getAttribute("style"),
    ).toContain("130px");
    expect(onColumnHeaderClick).not.toHaveBeenCalled();
  });

  it("leaves keyboard activation of a cell link intact while Enter on the row invokes details", () => {
    const onItemInvoked = jest.fn();
    render(
      <DetailsList
        {...defaults}
        items={items.slice(0, 1)}
        columns={[
          {
            ...defaults.columns[0],
            onRender: () => (
              <a href="https://example.sharepoint.com/sites/resource">
                Resource
              </a>
            ),
          },
        ]}
        onItemInvoked={onItemInvoked}
      />,
      { wrapper: Provider },
    );
    const link = screen.getByRole("link", { name: "Resource" });
    const menuEvent = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
    });
    fireEvent(link, menuEvent);
    expect(menuEvent.defaultPrevented).toBe(false);
    fireEvent.keyDown(link, { key: "Enter" });
    expect(onItemInvoked).not.toHaveBeenCalled();
    fireEvent.keyDown(link.closest('[role="row"]')!, { key: "Enter" });
    expect(onItemInvoked).toHaveBeenCalledWith(items[0], 0, expect.anything());
  });

  it("prevents overlapping next-page requests and continues after appended pages without a wheel event", async () => {
    let finish!: () => void;
    const onLoadMore = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const props = {
      ...defaults,
      items: items.slice(0, 20),
      enableInfiniteScroll: true,
      hasNextPage: true,
      onLoadMore,
    };
    const { rerender } = render(<DetailsList {...props} />, {
      wrapper: Provider,
    });
    const region = screen.getByRole("region");
    await act(async () => {
      scrollToBottom(region, 960);
      fireEvent.scroll(region);
      fireEvent.wheel(region, { deltaY: 100 });
    });
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    rerender(<DetailsList {...props} items={items.slice(0, 40)} />);
    await act(async () => scrollToBottom(region, 1920));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    await act(async () => finish());
  });

  it.each([
    { hasNextPage: false },
    { isLoadingMore: true },
    { isLoading: true },
    { enableShimmer: true },
  ])("does not fetch more when loading is blocked by %j", async (state) => {
    const onLoadMore = jest.fn();
    render(
      <DetailsList
        {...defaults}
        enableInfiniteScroll
        hasNextPage
        onLoadMore={onLoadMore}
        {...state}
      />,
      { wrapper: Provider },
    );
    await act(async () => {
      scrollToBottom(screen.getByRole("region"), 9600);
      fireEvent.wheel(screen.getByRole("region"), { deltaY: 100 });
    });
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it("resets scroll and load guards for a new query even when the item count is unchanged", async () => {
    const onLoadMore = jest.fn().mockResolvedValue(undefined);
    const props = {
      ...defaults,
      items: items.slice(0, 20),
      enableInfiniteScroll: true,
      hasNextPage: true,
      onLoadMore,
    };
    const { rerender } = render(
      <DetailsList {...props} setKey="first-query" />,
      { wrapper: Provider },
    );
    const region = screen.getByRole("region");
    await act(async () => scrollToBottom(region, 960));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(<DetailsList {...props} setKey="second-query" />);
    expect(region.scrollTop).toBe(0);
    await act(async () => scrollToBottom(region, 960));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  it("logs and visibly reports a rejected or synchronously thrown load-more request", async () => {
    const failure = new Error("The next directory page is unavailable.");
    render(
      <DetailsList
        {...defaults}
        enableInfiniteScroll
        hasNextPage
        onLoadMore={() => {
          throw failure;
        }}
      />,
      { wrapper: Provider },
    );
    await act(async () => scrollToBottom(screen.getByRole("region"), 9600));
    expect(screen.getByText(failure.message)).not.toBeNull();
    expect(Log.error).toHaveBeenCalled();
  });

  it("ignores an old load failure after a query reset", async () => {
    let rejectLoad!: (failure: Error) => void;
    const onLoadMore = jest.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectLoad = reject;
        }),
    );
    const props = {
      ...defaults,
      enableInfiniteScroll: true,
      hasNextPage: true,
      onLoadMore,
    };
    const { rerender } = render(<DetailsList {...props} setKey="old-query" />, {
      wrapper: Provider,
    });
    await act(async () => scrollToBottom(screen.getByRole("region"), 9600));
    rerender(<DetailsList {...props} setKey="new-query" />);
    await act(async () => rejectLoad(new Error("Stale failure")));
    expect(screen.queryByText("Stale failure")).toBeNull();
    expect(Log.error).not.toHaveBeenCalled();
  });
});
