import type {
  DropdownProps,
  FieldProps,
  InputProps,
} from "@fluentui/react-components";
import type { ReactNode } from "react";

export interface IOption {
  value: string;
  text: string;
  disabled?: boolean;
  icon?: ReactNode;
}

export interface IInputFieldProps
  extends Omit<InputProps, "value" | "defaultValue" | "onChange"> {
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (value: string) => void;
  validate?: (value: string) => string;
  label?: FieldProps["label"];
  hint?: FieldProps["hint"];
  message?: string;
  messageType?: "error" | "info" | "warning" | "success";
  shape?: "normal" | "circular";
}

export interface IDropdownFieldProps
  extends Pick<
    DropdownProps,
    | "placeholder"
    | "disabled"
    | "size"
    | "open"
    | "onOpenChange"
    | "className"
    | "style"
  > {
  options: readonly IOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  renderItem?: (option: IOption) => ReactNode;
  validate?: (value: string) => string;
  label?: FieldProps["label"];
  hint?: FieldProps["hint"];
  required?: boolean;
  message?: string;
  messageType?: "error" | "info" | "warning" | "success";
  showSelectedIcon?: boolean;
  listMaxHeight?: number;
}
