import * as React from "react";
import { cx } from "@emotion/css";
import { Button } from "@fluentui/react-components";
import { useSummaryCardsStyles } from "../../styles/useSummaryCardsStyles";
import type { ISummaryCardsProps } from "../../models/Components";

const sameFilter = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

export function SummaryCards<TRow, TFilter>({
  label,
  cards,
  rows,
  filter,
  emptyFilter,
  onFilter,
  size = "medium",
  toggle = true,
}: ISummaryCardsProps<TRow, TFilter>): React.ReactElement {
  const styles = useSummaryCardsStyles(size);
  return (
    <div className={styles.root} role="group" aria-label={label}>
      {cards.map((card) => {
        const selected =
          !sameFilter(card.filter, emptyFilter) &&
          sameFilter(filter, card.filter);
        const count = card.count(rows);
        return (
          <Button
            key={card.key}
            className={cx(styles.card, selected && styles.selected)}
            aria-pressed={selected}
            aria-label={`${card.label}: ${count}`}
            onClick={() =>
              onFilter(selected && toggle ? emptyFilter : card.filter)
            }
            appearance="subtle"
          >
            <span
              className={styles.accent}
              style={{ backgroundColor: card.foreground }}
              aria-hidden="true"
            />
            <span
              className={styles.icon}
              style={{
                color: card.foreground,
                backgroundColor: card.background,
              }}
              aria-hidden="true"
            >
              {card.icon}
            </span>
            <span className={styles.body} aria-hidden="true">
              <span className={styles.value}>{count.toLocaleString()}</span>
              <span className={styles.label}>{card.label}</span>
            </span>
          </Button>
        );
      })}
    </div>
  );
}
