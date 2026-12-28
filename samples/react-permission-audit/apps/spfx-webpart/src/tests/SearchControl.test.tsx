jest.mock("@microsoft/sp-core-library", () => ({ Log: { error: jest.fn() } }));
jest.mock("@spteck/spfx-react-controls/spfx", () => ({
  useSPFxTheme: jest.fn(() => undefined),
}));

import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { FluentProvider, webLightTheme } from "@fluentui/react-components";
import { SearchControl } from "@spfx-permission-audit/audit-ui";

describe("SearchControl", () => {
  it("renders a labelled search input and sends changes to the parent", () => {
    const onChange = jest.fn();
    render(
      <FluentProvider theme={webLightTheme}>
        <SearchControl label="Search in Teams" value="" onChange={onChange} />
      </FluentProvider>,
    );
    const input = screen.getByRole("searchbox", { name: "Search in Teams" });
    expect(input.getAttribute("placeholder")).toBe("Search in Teams");
    expect(
      screen
        .getByRole("button", { name: "Clear search" })
        .hasAttribute("disabled"),
    ).toBe(true);
    fireEvent.change(input, { target: { value: "Portugal" } });
    expect(onChange).toHaveBeenLastCalledWith("Portugal");
  });
  it("clears the controlled value and restores focus to the input", () => {
    const onChange = jest.fn();
    const { rerender } = render(
      <FluentProvider theme={webLightTheme}>
        <SearchControl
          label="Search in Teams"
          value="Portugal"
          onChange={onChange}
        />
      </FluentProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(onChange).toHaveBeenCalledWith("");
    expect(document.activeElement).toBe(screen.getByRole("searchbox"));
    rerender(
      <FluentProvider theme={webLightTheme}>
        <SearchControl label="Search in Teams" value="" onChange={onChange} />
      </FluentProvider>,
    );
    expect(screen.getByRole("searchbox").getAttribute("value")).toBe("");
    expect(
      screen
        .getByRole("button", { name: "Clear search" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });
  it("clears a nonempty search with Escape without sending redundant empty changes", () => {
    const onChange = jest.fn();
    const { rerender } = render(
      <FluentProvider theme={webLightTheme}>
        <SearchControl
          label="Search in Teams"
          value="Portugal"
          onChange={onChange}
        />
      </FluentProvider>,
    );
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("");
    rerender(
      <FluentProvider theme={webLightTheme}>
        <SearchControl label="Search in Teams" value="" onChange={onChange} />
      </FluentProvider>,
    );
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
