jest.mock("@microsoft/sp-core-library", () => ({ Log: { error: jest.fn() } }));
jest.mock("@spteck/spfx-react-controls/spfx", () => ({
  useSPFxTheme: jest.fn(() => undefined),
}));

import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  FluentProvider,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import { InputField } from "@spfx-permission-audit/audit-ui";
import type { IInputFieldProps } from "@spfx-permission-audit/audit-ui";

function field(props: IInputFieldProps = {}): React.ReactElement {
  return (
    <FluentProvider theme={webLightTheme}>
      <InputField label="Value" {...props} />
    </FluentProvider>
  );
}

it.each(["text", "password", "search", "number", "date"] as const)(
  "preserves the native %s input type and an accessible label",
  (type) => {
    render(field({ type }));
    expect(screen.getByLabelText("Value").getAttribute("type")).toBe(type);
  },
);

it("tracks uncontrolled edits and reports raw values without numeric conversion", () => {
  const onChange = jest.fn();
  render(field({ type: "number", defaultValue: "4", onChange }));
  const input = screen.getByLabelText("Value");
  fireEvent.change(input, { target: { value: "0" } });
  expect(input.getAttribute("value")).toBe("0");
  expect(onChange).toHaveBeenLastCalledWith("0");
  fireEvent.change(input, { target: { value: "" } });
  expect(onChange).toHaveBeenLastCalledWith("");
});

it("reflects controlled updates and resets without sending redundant changes", () => {
  const onChange = jest.fn();
  const { rerender } = render(field({ value: "initial", onChange }));
  rerender(field({ value: "updated", onChange }));
  expect(screen.getByDisplayValue("updated")).not.toBeNull();
  rerender(field({ value: "", onChange }));
  expect(screen.getByLabelText("Value").getAttribute("value")).toBe("");
  expect(onChange).not.toHaveBeenCalled();
});

it("shows validation without leaving the parent with a stale last-valid draft", () => {
  const onChange = jest.fn();
  render(
    field({
      validate: (value) => (value ? "" : "Enter a value"),
      defaultValue: "valid",
      onChange,
    }),
  );
  const input = screen.getByLabelText("Value");
  fireEvent.change(input, { target: { value: "" } });
  expect(onChange).toHaveBeenLastCalledWith("");
  expect(screen.getByText("Enter a value")).not.toBeNull();
  expect(input.getAttribute("aria-invalid")).toBe("true");
  fireEvent.change(input, { target: { value: "recovered" } });
  expect(screen.queryByText("Enter a value")).toBeNull();
});

it("preserves read-only, disabled, numeric zero and error-message states", () => {
  const { rerender } = render(field({ value: 0, readOnly: true }));
  expect(screen.getByDisplayValue("0").hasAttribute("readonly")).toBe(true);
  expect(screen.getByDisplayValue("0").hasAttribute("disabled")).toBe(false);
  rerender(
    field({
      value: 0,
      disabled: true,
      message: "Failed",
      messageType: "error",
    }),
  );
  expect(screen.getByDisplayValue("0").hasAttribute("disabled")).toBe(true);
  expect(screen.getByDisplayValue("0").getAttribute("aria-invalid")).toBe(
    "true",
  );
  expect(screen.getByText("Failed")).not.toBeNull();
});

it("revalidates a controlled value after an external correction", () => {
  const validate = (value: string): string => (value ? "" : "Enter a value");
  const { rerender } = render(field({ value: "", validate }));
  fireEvent.blur(screen.getByLabelText("Value"));
  expect(screen.getByText("Enter a value")).not.toBeNull();
  rerender(field({ value: "corrected", validate }));
  expect(screen.queryByText("Enter a value")).toBeNull();
});

it.each(["normal", "circular"] as const)(
  "keeps disabled %s values readable without enabling or focusing the input",
  (shape) => {
    render(field({ value: "Readable value", disabled: true, shape }));
    const input = screen.getByLabelText("Value");
    const style = getComputedStyle(input);
    expect(style.color).toBe(tokens.colorNeutralForeground1);
    expect(style.opacity).toBe("1");
    expect(input).toHaveProperty("disabled", true);
    input.focus();
    expect(document.activeElement).not.toBe(input);
  },
);
