// app/page.tsx
// NY FIL: Midlertidig forside for MeatDeal.

export default function Forside() {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: 24 }}>
      <h1>MeatDeal</h1>
      <p>Få tilbud fra lokale slagtere i Trekantområdet.</p>
      <a href="/forespoergsel">Opret en forespørgsel</a>
    </main>
  );
}
