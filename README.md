# Bank ↔ IST Reconciliation

Full-stack tool for matching bank transactions to IST rows and filling the IST
`PAYMENTREFERENCE` column while preserving the original IST workbook schema.

## Requirements

- Node.js 20+
- pnpm 9+

## Install and run

```bash
pnpm install
pnpm dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3000
- Health check: http://localhost:3000/reconciliation/health

For a production build:

```bash
pnpm build
pnpm --filter ./backend start:prod
```

The frontend uses `/api` as a development proxy to the backend. For a separately
hosted frontend, set `VITE_API_BASE_URL` to the backend URL before building.

After processing, the page displays summary totals plus searchable
`Needs Review` and `Unmatched` records before the Excel file is downloaded.

## Matching behavior

1. Exact bank-reference text match.
2. Exact IST reference-token match using fields such as operation number,
   voucher, unique id, customer, quotation, MBL, container, HBL, voyage,
   document, invoice, and payment reference.
3. Bank account + currency + transaction direction + date + amount.
4. Grouped settlements whose IST-row total equals one bank transaction.
5. Weighted reference-token/text/client evidence for otherwise valid candidates.
6. Remaining rows receive the best unused real bank reference using exact
   amount, direction, date, account, client, description, and shipment-token evidence and are
   marked `Needs Review`.
7. Rows with missing account mapping can still match by exact amount plus date,
   direction, client, description, shipment-token, or grouped total evidence. If no real bank
   transaction is safe, `PAYMENTREFERENCE` stays blank for review.

By default a bank row can be assigned once. Audit columns can be appended to
the exported IST sheet from the upload form. Existing non-placeholder
`PAYMENTREFERENCE` values are preserved. With `Try every real bank match`
enabled, the tool searches harder but still writes only references from the
bank sheet. The workbook also includes a `Matching Rules` sheet documenting
the rule priority.

For a simple user explanation of the result tables, the `notes` column, and the
matching rules, see [docs/reconciliation-user-guide.md](docs/reconciliation-user-guide.md).
