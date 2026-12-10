import * as React from 'react';
import * as strings from 'WorkHubWebPartStrings';
import styles from './WorkHub.module.scss';
import type { IInvoice } from '../models/IWorkHubData';
import { amountInEur, invoiceTone, isApproved, pickInvoices } from '../utils/summarise';
import { fill, formatNumber } from '../utils/format';
import { Stat } from './Stat';
import { StatusTag } from './StatusTag';

export interface IInvoicesCardProps {
  invoices: IInvoice[];
}

function rowLabel(inv: IInvoice): string {
  const eur: number | undefined = amountInEur(inv);
  return eur === undefined
    ? fill(strings.InvoiceNoEur, inv.title)
    : fill(strings.InvoiceRow, inv.title, formatNumber(eur, 2, strings.DateLocale));
}

function tagLabel(inv: IInvoice): string {
  return inv.status.toLowerCase().indexOf('invalid vat') !== -1 ? strings.TagInvalidVat : inv.status;
}

export const InvoicesCard: React.FC<IInvoicesCardProps> = ({ invoices }) => (
  <section className={styles.card} aria-label={strings.InvoicesKicker}>
    <h2 className={styles.kicker}>{strings.InvoicesKicker}</h2>
    {invoices.length === 0 ? (
      <p className={styles.message}>{strings.InvoicesEmpty}</p>
    ) : (
      <>
        <div className={styles.stats}>
          <Stat value={invoices.length} label={strings.InvoicesReceived} />
          <Stat value={invoices.filter(isApproved).length} label={strings.InvoicesApproved} />
        </div>
        <ul className={styles.rows}>
          {pickInvoices(invoices, 3).map((inv) => (
            <li className={styles.row} key={inv.id}>
              <span>{rowLabel(inv)}</span>
              <StatusTag tone={invoiceTone(inv.status)} label={tagLabel(inv)} />
            </li>
          ))}
        </ul>
      </>
    )}
  </section>
);
