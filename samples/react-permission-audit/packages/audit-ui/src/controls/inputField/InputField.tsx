import * as React from "react";
import { cx } from "@emotion/css";
import { Field, Input } from "@fluentui/react-components";
import type { IInputFieldProps } from "../../models/Controls";
import { useFieldControlStyles } from "../../styles/useFieldControlStyles";

export function InputField({
  value,
  defaultValue = "",
  onChange,
  validate,
  label,
  hint,
  message,
  messageType,
  required,
  size,
  shape = "normal",
  className,
  onBlur,
  ...inputProps
}: IInputFieldProps): React.ReactElement {
  const styles = useFieldControlStyles();
  const [internalValue, setInternalValue] = React.useState(
    String(defaultValue),
  );
  const [touched, setTouched] = React.useState(false);
  const displayedValue = value === undefined ? internalValue : String(value);
  const error = touched ? (validate?.(displayedValue) ?? "") : "";
  return (
    <Field
      className={styles.field}
      label={label}
      hint={hint}
      required={required}
      size={size}
      validationMessage={error || message}
      validationState={
        error
          ? "error"
          : messageType === "info"
            ? "none"
            : (messageType ?? "none")
      }
    >
      <Input
        {...inputProps}
        required={required}
        size={size}
        value={displayedValue}
        className={cx(
          styles.control,
          styles.disabledInput,
          shape === "circular" && styles.circular,
          className,
        )}
        onChange={(_, data) => {
          if (value === undefined) setInternalValue(data.value);
          setTouched(true);
          onChange?.(data.value);
        }}
        onBlur={(event) => {
          setTouched(true);
          onBlur?.(event);
        }}
      />
    </Field>
  );
}
