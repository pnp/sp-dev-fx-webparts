import * as React from "react";
import { Body1, Card, Title3 } from "@fluentui/react-components";
import { ErrorCircleRegular } from "@fluentui/react-icons";
import { useShowErrorStyles } from "../../styles/useShowErrorStyles";
import type { IShowErrorProps } from "../../models/Components";

export function ShowError({
  title,
  message,
}: IShowErrorProps): React.ReactElement {
  const styles = useShowErrorStyles();
  return (
    <Card className={styles.root} role="alert">
      <span className={styles.icon} aria-hidden="true">
        <ErrorCircleRegular />
      </span>
      <Title3 as="h3">{title}</Title3>
      <Body1 className={styles.message}>{message}</Body1>
    </Card>
  );
}
