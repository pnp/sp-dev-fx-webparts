import * as React from "react";
import { cx } from "@emotion/css";
import { Dropdown, Field, Option } from "@fluentui/react-components";
import type { IDropdownFieldProps } from "../../models/Controls";
import { useFieldControlStyles } from "../../styles/useFieldControlStyles";

export function DropdownField({
  options,
  value,
  defaultValue = "",
  onChange,
  renderItem,
  validate,
  label,
  hint,
  required,
  message,
  messageType,
  size,
  className,
  showSelectedIcon,
  listMaxHeight,
  ...dropdownProps
}: IDropdownFieldProps): React.ReactElement {
  const styles = useFieldControlStyles();
  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const [touched, setTouched] = React.useState(false);
  const selectedValue = value ?? internalValue;
  const selected = options.find((option) => option.value === selectedValue);
  const error = touched ? (validate?.(selectedValue) ?? "") : "";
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
      <Dropdown
        {...dropdownProps}
        size={size}
        value={selected?.text ?? ""}
        selectedOptions={selected ? [selected.value] : []}
        className={cx(styles.control, styles.circular, className)}
        listbox={{
          className: styles.listbox,
          style:
            listMaxHeight === undefined
              ? undefined
              : { maxHeight: listMaxHeight },
        }}
        button={
          showSelectedIcon && selected?.icon
            ? {
                children: (
                  <>
                    {selected.icon}
                    {selected.text}
                  </>
                ),
              }
            : undefined
        }
        onOptionSelect={(_, data) => {
          const nextValue = data.optionValue ?? "";
          if (value === undefined) setInternalValue(nextValue);
          setTouched(true);
          onChange?.(nextValue);
        }}
      >
        {options.map((option) => (
          <Option
            key={option.value}
            value={option.value}
            text={option.text}
            disabled={option.disabled}
          >
            {renderItem ? (
              renderItem(option)
            ) : (
              <>
                {option.icon}
                {option.text}
              </>
            )}
          </Option>
        ))}
      </Dropdown>
    </Field>
  );
}
