#!/usr/bin/env node
// Creates the three lists Work Hub reads (Timesheet, Support requests, Invoices) with their columns and sample items.
// Uses CLI for Microsoft 365: npm i -g @pnp/cli-microsoft365, then `m365 login`.
//
// Usage: node scripts/provision-lists.mjs https://contoso.sharepoint.com/sites/work-hub
//
// Sample dates are relative to today, so the page shows "logged today" right after provisioning.
// The script stops if a list with the same title already exists; it never changes existing lists.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const webUrl = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https:\/\/[^/]+\.sharepoint\.com\//i.test(webUrl)) {
  console.error('Usage: node scripts/provision-lists.mjs <siteUrl>   e.g. https://contoso.sharepoint.com/sites/work-hub');
  process.exit(1);
}

function m365(args) {
  const all = [...args, '--output', 'json'];
  // On Windows m365 is a .cmd file, which needs a shell: quote every argument (none contains a double quote).
  const r = process.platform === 'win32'
    ? spawnSync('m365', all.map((a) => `"${a}"`), { encoding: 'utf8', shell: true })
    : spawnSync('m365', all, { encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error(`m365 ${args.slice(0, 3).join(' ')} failed:\n${r.stderr || r.stdout}`);
  }
  return r.stdout.trim() ? JSON.parse(r.stdout) : undefined;
}

const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  // Noon UTC keeps the same calendar day in every time zone from UTC-11 to UTC+11.
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T12:00:00Z`;
};
const choices = (values) => `<CHOICES>${values.map((v) => `<CHOICE>${v}</CHOICE>`).join('')}</CHOICES>`;

const lists = [
  {
    title: 'Timesheet',
    fields: [
      "<Field Type='DateTime' DisplayName='Work date' Name='WorkDate' StaticName='WorkDate' Format='DateOnly' />",
      "<Field Type='Text' DisplayName='Project' Name='ProjectName' StaticName='ProjectName' />",
      "<Field Type='Number' DisplayName='Hours' Name='Hours' StaticName='Hours' Decimals='2' Min='0' />",
      "<Field Type='Text' DisplayName='Entry source' Name='EntrySource' StaticName='EntrySource' />"
    ],
    items: [
      { Title: 'Alpha - sprint review', WorkDate: day(0), ProjectName: 'ALPHA', Hours: 1.5, EntrySource: 'Calendar' },
      { Title: 'Beta - Copilot workshop', WorkDate: day(0), ProjectName: 'BETA', Hours: 2, EntrySource: 'Calendar' },
      { Title: 'Team weekly sync', WorkDate: day(0), ProjectName: 'INTERNAL', Hours: 1, EntrySource: 'Calendar' },
      { Title: 'Typed in Teams', WorkDate: day(0), ProjectName: 'GAMMA', Hours: 2, EntrySource: 'Typed' },
      { Title: 'Typed in Teams', WorkDate: day(0), ProjectName: 'ALPHA', Hours: 1.5, EntrySource: 'Typed' },
      { Title: 'Gamma - data model', WorkDate: day(-1), ProjectName: 'GAMMA', Hours: 6, EntrySource: 'Typed' }
    ]
  },
  {
    title: 'Support requests',
    fields: [
      `<Field Type='Choice' DisplayName='Category' Name='RequestCategory' StaticName='RequestCategory'>${choices(['Access', 'Hardware', 'Software', 'Other'])}</Field>`,
      `<Field Type='Choice' DisplayName='Status' Name='RequestStatus' StaticName='RequestStatus'>${choices(['New', 'Auto-resolved', 'Assigned', 'Closed'])}</Field>`,
      "<Field Type='Text' DisplayName='Support owner' Name='SupportOwner' StaticName='SupportOwner' />",
      "<Field Type='DateTime' DisplayName='Due by' Name='DueBy' StaticName='DueBy' Format='DateOnly' />",
      "<Field Type='Text' DisplayName='Solution used' Name='SolutionUsed' StaticName='SolutionUsed' />"
    ],
    items: [
      { Title: 'Forgot my password after the holidays', RequestCategory: 'Access', RequestStatus: 'Auto-resolved', SolutionUsed: 'password' },
      { Title: 'Laptop screen flickering', RequestCategory: 'Hardware', RequestStatus: 'Assigned', SupportOwner: 'Workplace team', DueBy: day(1) },
      { Title: 'I forgot my password', RequestCategory: 'Access', RequestStatus: 'Auto-resolved', SolutionUsed: 'password' },
      { Title: 'Docking station stopped charging', RequestCategory: 'Hardware', RequestStatus: 'Assigned', SupportOwner: 'Workplace team', DueBy: day(2) }
    ]
  },
  {
    title: 'Invoices',
    fields: [
      "<Field Type='Number' DisplayName='Amount' Name='InvoiceAmount' StaticName='InvoiceAmount' Decimals='2' />",
      `<Field Type='Choice' DisplayName='Currency' Name='InvoiceCurrency' StaticName='InvoiceCurrency'>${choices(['EUR', 'USD', 'GBP', 'CHF', 'SEK', 'PLN'])}</Field>`,
      "<Field Type='Number' DisplayName='Amount (EUR)' Name='AmountEUR' StaticName='AmountEUR' Decimals='2' />",
      "<Field Type='Text' DisplayName='VAT check' Name='VatCheck' StaticName='VatCheck' />",
      `<Field Type='Choice' DisplayName='Status' Name='InvoiceStatus' StaticName='InvoiceStatus'>${choices([
        'New', 'Pending approval', 'Approved', 'Rejected', 'Rejected - invalid VAT', 'Duplicate', 'VAT check unavailable', 'Error'
      ])}</Field>`
    ],
    items: [
      { Title: 'INV-1001', InvoiceAmount: 1250, InvoiceCurrency: 'EUR', AmountEUR: 1250, VatCheck: 'VALID', InvoiceStatus: 'Approved' },
      { Title: 'INV-1002', InvoiceAmount: 4300, InvoiceCurrency: 'USD', AmountEUR: 3981.11, VatCheck: 'VALID', InvoiceStatus: 'Rejected' },
      { Title: 'INV-1003', InvoiceAmount: 980, InvoiceCurrency: 'GBP', AmountEUR: 1174.88, VatCheck: 'INVALID', InvoiceStatus: 'Rejected - invalid VAT' },
      { Title: 'INV-1001', InvoiceAmount: 1250, InvoiceCurrency: 'EUR', AmountEUR: 1250, VatCheck: 'VALID', InvoiceStatus: 'Duplicate' },
      { Title: 'INV-1005', InvoiceAmount: 300, InvoiceCurrency: 'EUR', AmountEUR: 300, VatCheck: 'INVALID_INPUT', InvoiceStatus: 'Rejected - invalid VAT' },
      { Title: 'INV-1006', InvoiceAmount: 150, InvoiceCurrency: 'EUR', InvoiceStatus: 'Error' }
    ]
  }
];

const existing = new Set(m365(['spo', 'list', 'list', '--webUrl', webUrl, '--properties', 'Title']).map((l) => l.Title.toLowerCase()));
const clashes = lists.filter((l) => existing.has(l.title.toLowerCase())).map((l) => l.title);
if (clashes.length > 0) {
  console.error(`These lists already exist on ${webUrl}: ${clashes.join(', ')}. Nothing was changed.`);
  console.error('Use another site, or point the web part properties at your own lists.');
  process.exit(1);
}

const tempDir = mkdtempSync(join(tmpdir(), 'work-hub-'));
try {
  for (const list of lists) {
    console.log(`Creating list "${list.title}"...`);
    m365(['spo', 'list', 'add', '--webUrl', webUrl, '--title', list.title, '--baseTemplate', 'GenericList']);
    for (const xml of list.fields) {
      m365(['spo', 'field', 'add', '--webUrl', webUrl, '--listTitle', list.title, '--xml', xml, '--options', 'AddFieldInternalNameHint,AddFieldToDefaultView']);
    }
    // Items go through the REST API with ISO dates, so the site's regional settings do not matter.
    const api = `${webUrl}/_api/web/lists/getbytitle('${list.title}')/items`;
    for (const item of list.items) {
      const bodyFile = join(tempDir, 'item.json');
      writeFileSync(bodyFile, JSON.stringify(item));
      m365(['request', '--url', api, '--method', 'post', '--body', `@${bodyFile}`,
        '--accept', 'application/json;odata=nometadata', '--content-type', 'application/json;odata=nometadata']);
    }
    console.log(`  ${list.fields.length} columns, ${list.items.length} items.`);
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
console.log('Done. Add the Work Hub web part to a page on this site; the default list titles already match.');
