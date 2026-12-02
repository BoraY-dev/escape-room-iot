// DOČASNÉ: kostra routy, dokud ji vlastník nedodělá. Ukazuje úkoly a surová data z backendu.
// Po dokončení routy import i tento soubor smažte (poslední, kdo ho přestane používat).
export default function Placeholder({ owner, todo = [], data }) {
  return (
    <div className="placeholder">
      <p><strong>Rozpracováno</strong> – vlastník: {owner}. Návrh: <code>docs/03-application-model/frontend.md</code>.</p>
      <ul>{todo.map((t) => <li key={t}>{t}</li>)}</ul>
      {data !== undefined && (
        <details>
          <summary>Data z backendu (ladění)</summary>
          <pre>{JSON.stringify(data, null, 2)}</pre>
        </details>
      )}
    </div>
  );
}
