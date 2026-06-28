# Bank and IST Reconciliation User Guide

This guide explains what the reconciliation tool changed, what the result tables mean, and which rules are used to match the bank file with the IST file.

## What the Tool Produces

After you upload the IST report and the bank report, the tool creates a corrected Excel workbook.

The important outputs are:

- `PAYMENTREFERENCE`: the final reference selected for the IST row.
- `notes`: a simple explanation of how that row was matched.
- Audit columns, when enabled: extra technical details such as match status, confidence, bank row, and bank reference.
- `Matching Rules` sheet: a summary of the matching rules.
- `Unmatched Bank Transactions` sheet: bank rows that were not used for any IST row.

## How to Read the Result Page

### Download Excel

This is the main output. Open this file first.

For every IST row, check:

- `PAYMENTREFERENCE`: the reference filled or preserved.
- `notes`: the rule and criteria used to decide the match.
- `MATCH_STATUS`: whether the row was matched, needs review, or is unmatched.

### IST Review Records

This table shows IST rows that need attention.

- `Needs Review` means the tool found a suggested reference, but the evidence is not strong enough to treat it as fully confirmed.
- `Unmatched` means no safe bank transaction was found.
- `Suggested bank ref` is the bank reference the tool recommends, if one exists.
- `Reason` explains why the row needs checking.

Use this tab to review risky or uncertain IST rows.

### Unmatched Bank Rows

This table is not the corrected IST table.

It is a control list of bank transactions that were not assigned to any IST row.

These rows may be:

- Bank charges
- Interest
- Internal transfers
- Duplicate bank rows
- Bank transactions missing from the IST report

Use this tab to check whether anything from the bank statement still needs to be added to IST.

## Matching Rules in Simple Order

### 1. Preserve Existing References

If an IST row already has a valid `PAYMENTREFERENCE`, the tool keeps it.

The `notes` column will say that the existing reference was preserved. If the reference was also found in the bank file, the note will include the bank row and bank reference.

### 2. Direct Reference Match

The tool searches IST fields such as description, document, invoice, operation number, voucher, unique id, customer, quotation number, MBL, container number, HBL, voyage number, and payment reference.

If it finds the exact bank reference or an IST reference token in the opposite file, it uses the real bank reference from the bank row.

### 3. Verified Bank Transaction Match

If there is no direct reference, the tool compares transaction details.

It checks:

- Amount
- Date
- Account code
- Currency
- Deposit or withdraw direction
- Client or party text
- Description text
- Shipment/reference tokens such as voucher, MBL, container number, HBL, quotation number, and voyage number

If the evidence is strong enough, the row is marked as matched.

### 4. Grouped Settlement Match

Sometimes several IST rows belong to one bank transaction.

The tool groups IST rows when they share account, date, direction, and client. If the total amount equals one bank transaction, the same bank reference is used for the group.

### 5. Best Real Bank Fallback

When `Try every real bank match` is enabled, the tool tries harder to find a real bank transaction before leaving the IST row blank.

For remaining IST rows, it chooses only from unused bank transactions in the bank sheet. It checks exact amount, direction, date, account, currency, client, description, and shipment-token evidence.

These rows are marked `Needs Review` because they are fallback suggestions and should be checked.

### 6. Amount and Description Fallback

If the IST account does not exist in the bank report, the tool still tries to match using the real bank transactions.

It can use:

- Exact amount
- Deposit or withdraw direction
- Transaction date
- Client name
- Description text
- Shipment/reference tokens
- Group total amount when several IST rows equal one bank transaction

If no real bank transaction has enough evidence, the tool leaves `PAYMENTREFERENCE` blank. It does not create a reference by itself.

## What the Notes Column Means

Every row in the exported Excel now has a `notes` column.

The note includes:

- Rule name
- Match case
- Status
- Confidence score
- Bank row and bank reference, when a bank row was used
- Criteria used by the rule
- Final decision reason

Example:

```text
Rule: Direct reference | Case: Direct Reference Match | Status: Matched | Confidence: 1.0000 | Bank row: 25 | Bank reference: FT123 | Criteria: Find an exact bank reference inside IST description, document, invoice, operation number, or payment reference. | Decision: An IST reference-bearing field contains the exact bank reference.
```

## Recommended Review Process

1. Open the downloaded Excel file.
2. Filter `MATCH_STATUS` to `Needs Review`.
3. Read the `notes` column for each row.
4. Confirm or correct the suggested `PAYMENTREFERENCE`.
5. Check the `Unmatched Bank Transactions` sheet for bank rows that may need to be added to IST.
6. Keep the `Matching Rules` sheet with the file so another user can understand the matching logic later.

## Important Notes

- `Matched` means the tool found strong evidence.
- `Needs Review` means the tool filled or suggested something, but a person should confirm it.
- `Unmatched` means the tool did not find a safe bank match.
- `Unmatched Bank Rows` are bank rows left unused after reconciliation.
- The `notes` column is the easiest place to understand why a row received its final reference.
