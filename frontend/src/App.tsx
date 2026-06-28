import ReconciliationForm from "./components/ReconciliationForm";

export default function App() {
  return (
    <main className="page-shell">
      <section className="hero">
        <div className="eyebrow">Finance operations</div>
        <h1>Bank ↔ IST reconciliation</h1>
        <p>
          Match bank transactions to the IST report, fill <code>PAYMENTREFERENCE</code>,
          and download a review-ready Excel workbook.
        </p>
      </section>
      <ReconciliationForm />
      <p className="privacy-note">Files are processed by your reconciliation server and are not retained.</p>
    </main>
  );
}

