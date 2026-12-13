import EmiCalculator from './components/EmiCalculator/EmiCalculator.jsx';

export default function App() {
  return (
    <main className="page">
      <header className="page__header">
        <h1>Loan EMI Calculator</h1>
        <p>Enter the loan amount, interest rate and tenure to see your monthly EMI and total interest.</p>
      </header>
      <EmiCalculator />
    </main>
  );
}
