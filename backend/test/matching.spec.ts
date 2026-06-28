import { BankTransaction, IstTransaction, ReconciliationOptions } from "../src/reconciliation/types";
import {
  decideScoredMatch,
  ReferenceMatcher,
  scoreCandidate,
} from "../src/reconciliation/utils/matching";

const options: ReconciliationOptions = {
  toleranceDays: 3,
  amountTolerance: 0.01,
  confidenceThreshold: 0.75,
  audit: true,
  allowManyToOne: false,
  forceAll: true,
};

function bank(overrides: Partial<BankTransaction> = {}): BankTransaction {
  return {
    index: 0,
    excelRowNumber: 2,
    bankRef: "FT26001HH4LM",
    normalizedRef: "ft26001hh4lm",
    compactRef: "ft26001hh4lm",
    description: "Payment from Nile Shipping",
    clientName: "Nile Shipping",
    supplierBeneficiary: "",
    cashFlow: "customer collection",
    customerReference: "",
    transactionDate: new Date("2026-01-05T00:00:00.000Z"),
    valueDate: new Date("2026-01-05T00:00:00.000Z"),
    epochDay: 20458,
    valueEpochDay: 20458,
    amount: 1000,
    direction: "deposit",
    dynCode: "CIB-EG-CA",
    normalizedDynCode: "CIB-EG-CA",
    currency: "EGP",
    searchText: "Payment from Nile Shipping customer collection",
    partyText: "Nile Shipping",
    ...overrides,
  };
}

function ist(overrides: Partial<IstTransaction> = {}): IstTransaction {
  return {
    excelRowNumber: 2,
    description: "Nile Shipping payment",
    voucher: "",
    uniqueId: "",
    journalName: "",
    clientName: "Nile Shipping",
    customer: "",
    operationNo: "OP-1",
    document: "",
    invoice: "",
    paymentReference: "",
    quotationNo: "",
    mbl: "",
    containerNo: "",
    hbl: "",
    voyageNo: "",
    vesselName: "",
    locations: "",
    safeType: "",
    transactionDate: new Date("2026-01-05T00:00:00.000Z"),
    epochDay: 20458,
    amount: 1000,
    direction: "deposit",
    accountCode: "CIB-EG-CA",
    currency: "EGP",
    hasValidPaymentReference: false,
    directSearchTexts: ["Nile Shipping payment"],
    searchText: "Nile Shipping payment OP-1",
    partyText: "Nile Shipping",
    hintText: "OP-1",
    referenceTokens: ["OP-1"],
    ...overrides,
  };
}

describe("matching", () => {
  it("finds exact bank references inside punctuation-bearing IST text", () => {
    const candidate = bank();
    const matcher = new ReferenceMatcher([candidate]);
    expect(matcher.find(["Paid: FT-26001-HH4LM"])).toEqual([candidate]);
  });

  it("accepts a strong date, amount, and text match", () => {
    const candidate = scoreCandidate(ist(), bank(), options);
    const result = decideScoredMatch([candidate], options);
    expect(result.status).toBe("Matched");
    expect(result.bank?.bankRef).toBe("FT26001HH4LM");
  });

  it("rejects close-scoring ambiguous candidates", () => {
    const first = scoreCandidate(ist(), bank(), options);
    const second = scoreCandidate(ist(), bank({ index: 1, bankRef: "OTHER", compactRef: "other" }), options);
    const result = decideScoredMatch([first, second], options);
    expect(result.status).toBe("Needs Review");
    expect(result.matchCase).toBe("Incorrect or Ambiguous Link");
  });

  it("scores IST shipment and voucher tokens found in bank text", () => {
    const candidate = scoreCandidate(
      ist({ voucher: "CashIn-000057353", referenceTokens: ["CashIn-000057353"] }),
      bank({ description: "Bank deposit for CashIn 000057353", searchText: "Bank deposit for CashIn 000057353" }),
      options,
    );

    expect(candidate.referenceScore).toBe(1);
  });
});
