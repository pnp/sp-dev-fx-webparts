import * as React from "react";
import { Button, Tooltip } from "@fluentui/react-components";
import { Dismiss16Regular, Search16Regular } from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import type { ISearchControlProps } from "../../models/Ui";
import { useSearchControlStyles } from "../../styles/useSearchControlStyles";
import { InputField } from "../inputField";

export function SearchControl({
  label,
  value,
  onChange,
}: ISearchControlProps): React.ReactElement {
  const styles = useSearchControlStyles();
  const input = React.useRef<HTMLInputElement>(null);
  return (
    <InputField
      type="search"
      shape="circular"
      aria-label={label}
      placeholder={label}
      value={value}
      autoComplete="off"
      enterKeyHint="search"
      input={{ ref: input, className: styles.input }}
      onChange={onChange}
      onKeyDown={(event) => {
        if (event.key === "Escape" && value) {
          event.preventDefault();
          onChange("");
        }
      }}
      contentBefore={
        <span className={styles.icon} aria-hidden="true">
          <Search16Regular />
        </span>
      }
      contentAfter={
        <Tooltip content={strings.Ui.ClearSearch} relationship="label">
          <Button
            appearance="subtle"
            shape="circular"
            size="small"
            icon={<Dismiss16Regular />}
            aria-label={strings.Ui.ClearSearch}
            disabled={!value}
            onClick={() => {
              onChange("");
              input.current?.focus();
            }}
          />
        </Tooltip>
      }
    />
  );
}
