jest.mock("@microsoft/sp-core-library", () => ({ Log: { error: jest.fn() } }));
jest.mock("@spteck/spfx-react-controls/spfx", () => ({
  useSPFxTheme: jest.fn(() => undefined),
}));

import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { FluentProvider, webLightTheme } from "@fluentui/react-components";
import { DropdownField } from "@spfx-permission-audit/audit-ui";
import type { IDropdownFieldProps } from "@spfx-permission-audit/audit-ui";

function field(props: Partial<IDropdownFieldProps> = {}): React.ReactElement {
  return (
    <FluentProvider theme={webLightTheme}>
      <DropdownField
        label="Status"
        options={[
          { value: "true", text: "Yes" },
          { value: "false", text: "No" },
        ]}
        {...props}
      />
    </FluentProvider>
  );
}

it("uses canonical option values while displaying the selected label", () => {
  const onChange = jest.fn();
  render(field({ value: "true", onChange }));
  const input = screen.getByRole("combobox", { name: "Status" });
  expect(input.textContent).toBe("Yes");
  fireEvent.click(input);
  fireEvent.click(screen.getByRole("option", { name: "No" }));
  expect(onChange).toHaveBeenCalledWith("false");
});

it("tracks uncontrolled selections", () => {
  render(field({ defaultValue: "true" }));
  const input = screen.getByRole("combobox", { name: "Status" });
  fireEvent.click(input);
  fireEvent.click(screen.getByRole("option", { name: "No" }));
  expect(input.textContent).toBe("No");
});

it("resolves externally updated labels and clears a controlled empty value", () => {
  const { rerender } = render(field({ value: "false" }));
  rerender(
    field({
      value: "false",
      options: [{ value: "false", text: "Updated label" }],
    }),
  );
  expect(screen.getByRole("combobox").textContent).toBe("Updated label");
  rerender(field({ value: "" }));
  expect(screen.getByRole("combobox").textContent).toBe("");
});

it("does not display stale text when the selected option is removed", () => {
  const { rerender } = render(field({ value: "true" }));
  rerender(field({ value: "true", options: [] }));
  expect(screen.getByRole("combobox").textContent).toBe("");
});

it("preserves a disabled field and explicit validation errors", () => {
  render(
    field({ disabled: true, message: "Unavailable", messageType: "error" }),
  );
  expect(screen.getByRole("combobox").hasAttribute("disabled")).toBe(true);
  expect(screen.getByRole("combobox").getAttribute("aria-invalid")).toBe(
    "true",
  );
  expect(screen.getByText("Unavailable")).not.toBeNull();
});
