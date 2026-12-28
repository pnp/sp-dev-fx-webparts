import * as React from "react";
import { cx } from "@emotion/css";
import { Caption1, Text } from "@fluentui/react-components";
import { useDrawerStyles } from "../../styles/useDrawerStyles";
import type {
  IAttributeProps,
  IDrawerSectionProps,
} from "../../models/Components";

export function DrawerSection({
  title,
  count,
  children,
}: IDrawerSectionProps): React.ReactElement {
  const styles = useDrawerStyles();
  const id = React.useId();
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.sectionHeader}>
        <Text id={id} as="h3" weight="semibold" className={styles.sectionTitle}>
          {title}
        </Text>
        {count !== undefined && <Caption1>{count.toLocaleString()}</Caption1>}
      </div>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

export function Attribute({
  label,
  children,
  wide,
}: IAttributeProps): React.ReactElement {
  const styles = useDrawerStyles();
  return (
    <div className={cx(styles.attribute, wide && styles.wide)}>
      <dt className={styles.attributeLabel}>{label}</dt>
      <dd className={styles.attributeValue}>{children}</dd>
    </div>
  );
}
