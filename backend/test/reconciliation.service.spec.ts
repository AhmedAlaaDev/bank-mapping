import ExcelJS from "exceljs";
import { ReconciliationService } from "../src/reconciliation/reconciliation.service";
import { AUDIT_COLUMNS } from "../src/reconciliation/types";

async function workbookBuffer(headers: string[], row: unknown[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Sheet1");
  sheet.addRow(headers);
  sheet.addRow(row as ExcelJS.CellValue[]);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

describe("ReconciliationService", () => {
  const service = new ReconciliationService();
  const options = service.parseOptions({ audit: true });

  it("preserves IST columns, fills PAYMENTREFERENCE, and does not duplicate audit columns", async () => {
    const istHeaders = [
      "DESCRIPTION",
      "TRANSDATE",
      "DEBIT",
      "CREDIT",
      "Client Name",
      "Operation No",
      "DOCUMENT",
      "INVOICE",
      "PAYMENTREFERENCE",
    ];
    const bankHeaders = [
      "Transaction date",
      "bank Ref",
      "Description",
      "Deposit",
      "Withdraw",
      "Client Name",
      "Supplier Beneficiary",
      "cash flow",
      "Dyn_Map.Dyn code",
      "Currency",
    ];
    const ist = await workbookBuffer(istHeaders, [
      "Receipt FT-TEST-100",
      new Date("2026-01-05"),
      1000,
      0,
      "Nile Shipping",
      "OP-1",
      "",
      "",
      "",
    ]);
    const bank = await workbookBuffer(bankHeaders, [
      new Date("2026-01-05"),
      "FT-TEST-100",
      "Receipt from Nile Shipping",
      1000,
      0,
      "Nile Shipping",
      "",
      "customer collection",
      "CIB-EG-CA",
      "EGP",
    ]);

    const firstOutput = await service.reconcile(ist, bank, options);
    const secondOutput = await service.reconcile(firstOutput, bank, options);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(
      secondOutput as unknown as Parameters<typeof workbook.xlsx.load>[0],
    );
    const sheet = workbook.getWorksheet("Sheet1")!;
    const outputHeaders = (sheet.getRow(1).values as ExcelJS.CellValue[])
      .slice(1)
      .map(String);

    expect(outputHeaders.slice(0, istHeaders.length)).toEqual(istHeaders);
    expect(outputHeaders.slice(istHeaders.length)).toEqual(["notes", ...AUDIT_COLUMNS]);
    expect(sheet.getRow(2).getCell(9).value).toBe("FT-TEST-100");
    expect(String(sheet.getRow(2).getCell(10).value)).toContain(
      "Rule: Preserve valid existing reference",
    );
    expect(String(sheet.getRow(2).getCell(10).value)).toContain(
      "Bank reference: FT-TEST-100",
    );
    expect(sheet.getRow(2).getCell(11).value).toBe("Matched");
  });

  it("fills missing-account IST rows only with a real bank reference when amount and text support it", async () => {
    const ist = await workbookBuffer(
      [
        "DESCRIPTION",
        "TRANSDATE",
        "DEBIT",
        "CREDIT",
        "CURRENCYCODE",
        "Client Name",
        "Operation No",
        "DOCUMENT",
        "INVOICE",
        "PAYMENTREFERENCE",
      ],
      [
        "ALEXHO EG-100",
        new Date("2026-01-05"),
        500,
        0,
        "EGP",
        "Internal Client",
        "OP-100",
        "DOC-100",
        "",
        "",
      ],
    );
    const bank = await workbookBuffer(
      [
        "Transaction date",
        "bank Ref",
        "Description",
        "Deposit",
        "Withdraw",
        "Client Name",
        "Supplier Beneficiary",
        "cash flow",
        "Dyn_Map.Dyn code",
        "Currency",
      ],
      [
        new Date("2026-01-05"),
        "BANK-REF-1",
        "Internal Client OP-100 transfer",
        500,
        0,
        "Internal Client",
        "",
        "",
        "CIB-EG-CA",
        "EGP",
      ],
    );

    const output = await service.reconcileWithReport(
      ist,
      bank,
      service.parseOptions({ forceAll: true }),
    );
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(
      output.workbook as unknown as Parameters<typeof workbook.xlsx.load>[0],
    );
    const sheet = workbook.getWorksheet("Sheet1")!;

    expect(sheet.getRow(2).getCell(10).value).toBe("BANK-REF-1");
    expect(String(sheet.getRow(2).getCell(11).value)).toContain(
      "Bank reference: BANK-REF-1",
    );
    expect(String(sheet.getRow(2).getCell(11).value)).not.toContain("Generated");
    expect(output.report.summary.remainingBlankPaymentReferences).toBe(0);
    expect(workbook.getWorksheet("Matching Rules")).toBeDefined();
  });

  it("leaves PAYMENTREFERENCE blank when no real bank transaction is safe", async () => {
    const ist = await workbookBuffer(
      [
        "DESCRIPTION",
        "TRANSDATE",
        "DEBIT",
        "CREDIT",
        "CURRENCYCODE",
        "Client Name",
        "Operation No",
        "DOCUMENT",
        "INVOICE",
        "PAYMENTREFERENCE",
      ],
      [
        "ALEXHO EG-100",
        new Date("2026-01-05"),
        500,
        0,
        "EGP",
        "Internal Client",
        "OP-100",
        "DOC-100",
        "",
        "",
      ],
    );
    const bank = await workbookBuffer(
      [
        "Transaction date",
        "bank Ref",
        "Description",
        "Deposit",
        "Withdraw",
        "Client Name",
        "Supplier Beneficiary",
        "cash flow",
        "Dyn_Map.Dyn code",
        "Currency",
      ],
      [
        new Date("2026-01-05"),
        "BANK-REF-1",
        "Unrelated transaction",
        900,
        0,
        "Other Client",
        "",
        "",
        "CIB-EG-CA",
        "EGP",
      ],
    );

    const output = await service.reconcileWithReport(
      ist,
      bank,
      service.parseOptions({ forceAll: true }),
    );
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(
      output.workbook as unknown as Parameters<typeof workbook.xlsx.load>[0],
    );
    const sheet = workbook.getWorksheet("Sheet1")!;

    expect(sheet.getRow(2).getCell(10).value).toBe("");
    expect(String(sheet.getRow(2).getCell(11).value)).toContain(
      "PAYMENTREFERENCE was left blank",
    );
    expect(String(sheet.getRow(2).getCell(11).value)).not.toContain("IST-ALEXHO");
    expect(output.report.summary.remainingBlankPaymentReferences).toBe(1);
  });

  it("matches optional IST shipment tokens such as HBL against bank descriptions", async () => {
    const istHeaders = [
      "DESCRIPTION",
      "VOUCHER",
      "TRANSDATE",
      "DEBIT",
      "CREDIT",
      "CURRENCYCODE",
      "Client Name",
      "Operation No",
      "DOCUMENT",
      "INVOICE",
      "HBL",
      "MBL",
      "Container No",
      "PAYMENTREFERENCE",
    ];
    const bankHeaders = [
      "Transaction date",
      "bank Ref",
      "Description",
      "Deposit",
      "Withdraw",
      "Client Name",
      "Supplier Beneficiary",
      "cash flow",
      "Dyn_Map.Dyn code",
      "Currency",
    ];
    const ist = await workbookBuffer(istHeaders, [
      "BankIn - NBE EG",
      "BankIn-000012345",
      new Date("2026-03-18"),
      7500,
      0,
      "EGP",
      "",
      "O26-EXP-2499",
      "",
      "",
      "SEAEXP0132-25",
      "",
      "",
      "",
    ]);
    const bank = await workbookBuffer(bankHeaders, [
      new Date("2026-03-18"),
      "REAL-BANK-REF-7",
      "Customer transfer SEAEXP0132 25",
      7500,
      0,
      "",
      "",
      "",
      "NBE-EG-CA",
      "EGP",
    ]);

    const output = await service.reconcileWithReport(
      ist,
      bank,
      service.parseOptions({ forceAll: true }),
    );
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(
      output.workbook as unknown as Parameters<typeof workbook.xlsx.load>[0],
    );
    const sheet = workbook.getWorksheet("Sheet1")!;

    expect(sheet.getRow(2).getCell(14).value).toBe("REAL-BANK-REF-7");
    expect(String(sheet.getRow(2).getCell(15).value)).toContain(
      "Bank reference: REAL-BANK-REF-7",
    );
    expect(String(sheet.getRow(2).getCell(15).value)).toContain(
      "Direct reference and shipment token",
    );
  });
});
