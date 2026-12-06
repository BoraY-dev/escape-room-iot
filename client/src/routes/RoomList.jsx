// Routa RoomList (/) – přehled místností provozovny (frontend.md → RoomList).
// room/list à 10 s, stránka z ?page; Nová místnost (room/create) jen Operators.
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import usePolling from "../hooks/usePolling.js";
import useAction from "../hooks/useAction.js";
import AppLayout from "../components/AppLayout.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import RoomTile from "../components/RoomTile.jsx";
import RoomForm from "../components/RoomForm.jsx";

const PAGE_SIZE = 20;

export default function RoomList() {
  const { isOperator } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const page = Math.max(0, Number.parseInt(params.get("page"), 10) || 0);

  const rooms = usePolling(() => api.get("room/list", { pageInfo: { pageIndex: page, pageSize: PAGE_SIZE } }), 10_000, [page]);
  const create = useAction((dtoIn) => api.post("room/create", dtoIn));
  const [formOpen, setFormOpen] = useState(false);

  async function handleCreate(dtoIn) {
    const room = await create.run(dtoIn);
    if (room) navigate(`/rooms/${room.id}`); // další krok provozovatele: založit gateway
  }

  function closeForm() {
    setFormOpen(false);
    create.clear();
  }

  const itemList = rooms.data?.itemList ?? [];
  const total = rooms.data?.pageInfo.total ?? 0;
  const pageCount = Math.ceil(total / PAGE_SIZE);

  return (
    <AppLayout
      title="Místnosti"
      actions={isOperator && <button className="primary" onClick={() => setFormOpen(true)}>Nová místnost</button>}
    >
      <ErrorMessage error={rooms.error} />

      {rooms.loading && <p className="muted">Načítám místnosti…</p>}

      {rooms.data && total === 0 && (
        <div className="card empty">
          <p><strong>Zatím žádná místnost.</strong></p>
          <p className="muted">
            {isOperator
              ? "Založte první místnost tlačítkem Nová místnost, pak k ní připojte gateway."
              : "Místnosti zakládá provozovatel."}
          </p>
        </div>
      )}

      {/* stránka za koncem seznamu (např. po smazání místností) */}
      {rooms.data && total > 0 && itemList.length === 0 && (
        <p>Tato stránka je prázdná. <Link to="/">Zpět na první stránku</Link></p>
      )}

      {itemList.length > 0 && (
        <div className="grid">
          {itemList.map((room) => <RoomTile key={room.id} room={room} />)}
        </div>
      )}

      {pageCount > 1 && (
        <nav className="pagination" aria-label="Stránkování">
          {page > 0 ? <Link to={`/?page=${page - 1}`}>‹ Předchozí</Link> : <span />}
          <span className="muted">Stránka {page + 1} z {pageCount}</span>
          {page < pageCount - 1 ? <Link to={`/?page=${page + 1}`}>Další ›</Link> : <span />}
        </nav>
      )}

      <RoomForm open={formOpen} saving={create.running} error={create.error} onSave={handleCreate} onCancel={closeForm} />
    </AppLayout>
  );
}
