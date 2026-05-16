import { useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_API_BASE || "http://localhost:8080/api";

const initialBookForm = {
  title: "",
  author: "",
  category: "",
  isbn: "",
  published_year: new Date().getFullYear(),
  available_copies: 1,
};

const initialLoanForm = {
  user_id: 1,
  book_id: 1,
  due_date: "",
};

function StatCard({ label, value, hint, accent }) {
  return (
    <div className="panel overflow-hidden">
      <div className={`h-1 ${accent}`} />
      <div className="p-5">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-black text-slate-900">{value}</p>
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      </div>
    </div>
  );
}

function EmptyState({ title, text }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
      <p className="text-base font-semibold text-slate-700">{title}</p>
      <p className="mt-2 text-sm text-slate-500">{text}</p>
    </div>
  );
}

function RecommendationCard({ item, index }) {
  const score = Math.max(96 - index * 6, 74);
  return (
    <div className="rounded-3xl border border-slate-200 bg-gradient-to-r from-white to-brand-50 p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="badge bg-brand-100 text-brand-700">Suggestion #{index + 1}</span>
            <span className="badge bg-slate-100 text-slate-700">{item.category}</span>
          </div>
          <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
          <p className="mt-1 text-sm text-slate-500">{item.author}</p>
          <div className="mt-3 grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
            <div className="rounded-2xl bg-white px-3 py-2 ring-1 ring-slate-200">ISBN : <span className="font-semibold text-slate-700">{item.isbn}</span></div>
            <div className="rounded-2xl bg-white px-3 py-2 ring-1 ring-slate-200">Disponibles : <span className="font-semibold text-slate-700">{item.available_copies}</span></div>
          </div>
        </div>
        <div className="min-w-[92px] rounded-2xl bg-white p-3 text-center ring-1 ring-slate-200">
          <p className="text-[11px] uppercase tracking-wide text-slate-400">Match</p>
          <p className="mt-1 text-2xl font-black text-brand-700">{score}%</p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [books, setBooks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loans, setLoans] = useState([]);
  const [recs, setRecs] = useState([]);
  const [selectedUser, setSelectedUser] = useState(1);
  const [bookForm, setBookForm] = useState(initialBookForm);
  const [loanForm, setLoanForm] = useState(initialLoanForm);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [training, setTraining] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [recommendationError, setRecommendationError] = useState("");

  const categories = useMemo(() => {
    const values = new Set(books.map((b) => b.category).filter(Boolean));
    return ["all", ...Array.from(values)];
  }, [books]);

  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      const haystack = [book.title, book.author, book.category, book.isbn].join(" ").toLowerCase();
      const matchesSearch = haystack.includes(search.toLowerCase());
      const matchesCategory = categoryFilter === "all" || book.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [books, search, categoryFilter]);

  const featuredBooks = useMemo(() => books.slice(0, 3), [books]);

  const stats = useMemo(() => {
    const totalBooks = books.length;
    const totalCopies = books.reduce((sum, b) => sum + Number(b.available_copies || 0), 0);
    const activeLoans = loans.filter((l) => !l.return_date).length;
    const overdueLoans = loans.filter((l) => l.status === "late" || (!l.return_date && new Date(l.due_date) < new Date())).length;
    return { totalBooks, totalCopies, activeLoans, overdueLoans };
  }, [books, loans]);

  const activeUser = users.find((u) => u.id === selectedUser);
  const userLoans = loans.filter((loan) => loan.user_id === selectedUser);

  function notify(type, text) {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 3500);
  }

  async function parseResponse(res) {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Une erreur est survenue");
    return data;
  }

  async function loadAll() {
    setLoading(true);
    try {
      const [bookData, userData, loanData] = await Promise.all([
        fetch(`${API}/books`).then(parseResponse),
        fetch(`${API}/users`).then(parseResponse),
        fetch(`${API}/loans`).then(parseResponse),
      ]);

      setBooks(bookData);
      setUsers(userData);
      setLoans(loanData);

      const defaultUserId = userData?.[0]?.id || 1;
      const defaultBookId = bookData?.[0]?.id || 1;
      const validSelectedUser = userData.some((u) => u.id === selectedUser) ? selectedUser : defaultUserId;

      setSelectedUser(validSelectedUser);
      setLoanForm((prev) => ({
        ...prev,
        user_id: validSelectedUser,
        book_id: bookData.some((b) => b.id === prev.book_id) ? prev.book_id : defaultBookId,
      }));
    } catch (error) {
      notify("error", error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadRecommendations(userId) {
    if (!userId) return;
    setRecommendationLoading(true);
    setRecommendationError("");
    try {
      const data = await fetch(`${API}/recommendations/${userId}`).then(parseResponse);
      setRecs(Array.isArray(data.recommendations) ? data.recommendations : []);
    } catch (error) {
      setRecs([]);
      setRecommendationError(error.message || "Le moteur de recommandation est indisponible pour le moment.");
    } finally {
      setRecommendationLoading(false);
    }
  }

  async function trainModel() {
    setTraining(true);
    try {
      await fetch(`${API}/train`, { method: "POST" }).then(parseResponse);
      await loadRecommendations(selectedUser);
      notify("success", "Modèle de recommandation réentraîné avec succès.");
    } catch (error) {
      notify("error", error.message);
    } finally {
      setTraining(false);
    }
  }

  async function addBook(e) {
    e.preventDefault();
    try {
      await fetch(`${API}/books`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookForm),
      }).then(parseResponse);
      setBookForm(initialBookForm);
      await loadAll();
      notify("success", "Livre ajouté au catalogue.");
    } catch (error) {
      notify("error", error.message);
    }
  }

  async function createLoan(e) {
    e.preventDefault();
    try {
      await fetch(`${API}/loans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loanForm),
      }).then(parseResponse);
      await loadAll();
      await loadRecommendations(loanForm.user_id);
      notify("success", "Emprunt créé avec succès.");
    } catch (error) {
      notify("error", error.message);
    }
  }

  async function returnLoan(id) {
    try {
      await fetch(`${API}/loans/${id}/return`, { method: "POST" }).then(parseResponse);
      await loadAll();
      await loadRecommendations(selectedUser);
      notify("success", "Retour enregistré.");
    } catch (error) {
      notify("error", error.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (users.length > 0 && selectedUser) {
      loadRecommendations(selectedUser);
    }
  }, [selectedUser, users.length]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,_rgba(53,103,255,0.12),_transparent_28%),linear-gradient(180deg,_#f8fafc,_#eef4ff_120%)]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 overflow-hidden rounded-[32px] border border-slate-200 bg-white shadow-soft">
          <div className="grid gap-8 p-6 lg:grid-cols-[1.4fr_0.9fr] lg:p-8">
            <div>
              <span className="badge bg-brand-100 text-brand-700">Microservices • Recommandation • DIT</span>
              <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-900 md:text-5xl">Bibliothèque Numérique nouvelle génération</h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-500">
                Une interface plus moderne pour gérer le catalogue, suivre les prêts et proposer des recommandations personnalisées de manière fluide.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <span className="badge bg-slate-100 text-slate-700">Catalogue intelligent</span>
                <span className="badge bg-slate-100 text-slate-700">Suivi des emprunts</span>
                <span className="badge bg-slate-100 text-slate-700">Suggestions automatiques</span>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {featuredBooks.length === 0 ? (
                <div className="col-span-full rounded-3xl bg-slate-50 p-5 text-sm text-slate-500">Ajoute des livres pour alimenter les suggestions visuelles du tableau de bord.</div>
              ) : (
                featuredBooks.map((book) => (
                  <div key={book.id} className="rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-4 text-white">
                    <p className="text-xs uppercase tracking-wide text-brand-100">Livre en avant</p>
                    <h3 className="mt-3 line-clamp-2 text-lg font-bold">{book.title}</h3>
                    <p className="mt-1 text-sm text-brand-100">{book.author}</p>
                    <p className="mt-4 text-xs text-brand-100">{book.category}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Livres" value={stats.totalBooks} hint="Titres dans le catalogue" accent="bg-brand-500" />
          <StatCard label="Copies" value={stats.totalCopies} hint="Exemplaires disponibles" accent="bg-sky-500" />
          <StatCard label="Emprunts actifs" value={stats.activeLoans} hint="Prêts actuellement en cours" accent="bg-emerald-500" />
          <StatCard label="Retards" value={stats.overdueLoans} hint="Emprunts à traiter" accent="bg-rose-500" />
        </div>

        {message.text && (
          <div className={`mb-6 rounded-2xl border px-4 py-3 text-sm font-medium ${message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
            {message.text}
          </div>
        )}

        <div className="grid gap-6 2xl:grid-cols-[1.05fr_1.05fr_1.3fr]">
          <div className="panel p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Ajouter un livre</h2>
                <p className="mt-1 text-sm text-slate-500">Ajout rapide avec une présentation plus claire.</p>
              </div>
              <div className="rounded-2xl bg-brand-50 px-3 py-2 text-brand-700">➕</div>
            </div>
            <form onSubmit={addBook} className="space-y-3">
              <input className="input" placeholder="Titre" value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} required />
              <input className="input" placeholder="Auteur" value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} required />
              <input className="input" placeholder="Catégorie" value={bookForm.category} onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })} required />
              <input className="input" placeholder="ISBN" value={bookForm.isbn} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} required />
              <div className="grid grid-cols-2 gap-3">
                <input className="input" type="number" placeholder="Année" value={bookForm.published_year} onChange={(e) => setBookForm({ ...bookForm, published_year: Number(e.target.value) })} required />
                <input className="input" type="number" min="1" placeholder="Copies" value={bookForm.available_copies} onChange={(e) => setBookForm({ ...bookForm, available_copies: Number(e.target.value) })} required />
              </div>
              <button className="btn-primary w-full" type="submit">Ajouter au catalogue</button>
            </form>
          </div>

          <div className="panel p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Créer un emprunt</h2>
                <p className="mt-1 text-sm text-slate-500">Sélection simple de l’utilisateur et du livre.</p>
              </div>
              <div className="rounded-2xl bg-emerald-50 px-3 py-2 text-emerald-700">🔁</div>
            </div>
            <form onSubmit={createLoan} className="space-y-3">
              <select className="input" value={loanForm.user_id} onChange={(e) => setLoanForm({ ...loanForm, user_id: Number(e.target.value) })}>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.fullname} • {u.role}</option>
                ))}
              </select>
              <select className="input" value={loanForm.book_id} onChange={(e) => setLoanForm({ ...loanForm, book_id: Number(e.target.value) })}>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>{b.title} • {b.available_copies} copie(s)</option>
                ))}
              </select>
              <input className="input" type="date" value={loanForm.due_date} onChange={(e) => setLoanForm({ ...loanForm, due_date: e.target.value })} required />
              <button className="btn-primary w-full" type="submit">Enregistrer l’emprunt</button>
            </form>
          </div>

          <div className="panel p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Recommandations intelligentes</h2>
                <p className="mt-1 text-sm text-slate-500">Suggestions fiables avec retour d’état clair en cas d’indisponibilité du service.</p>
              </div>
              <button className="btn-secondary shrink-0" onClick={trainModel} disabled={training}>
                {training ? "Réentraînement..." : "Réentraîner"}
              </button>
            </div>

            <div className="rounded-3xl bg-slate-50 p-4">
              <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-600">Utilisateur ciblé</label>
                  <select className="input bg-white" value={selectedUser} onChange={(e) => {
                    const userId = Number(e.target.value);
                    setSelectedUser(userId);
                    setLoanForm((prev) => ({ ...prev, user_id: userId }));
                  }}>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.fullname} • {u.role}</option>
                    ))}
                  </select>
                </div>
                <div className="rounded-3xl bg-white p-4 ring-1 ring-slate-200">
                  <p className="text-xs uppercase tracking-wide text-slate-400">Profil courant</p>
                  <p className="mt-2 font-bold text-slate-900">{activeUser?.fullname || "—"}</p>
                  <p className="text-sm text-slate-500">{activeUser?.email || "—"}</p>
                  <div className="mt-4 flex gap-2">
                    <span className="badge bg-brand-100 text-brand-700">{activeUser?.role || "—"}</span>
                    <span className="badge bg-slate-100 text-slate-700">{userLoans.length} emprunt(s)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {recommendationLoading ? (
                Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-3xl bg-slate-100" />)
              ) : recommendationError ? (
                <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  <p className="font-semibold">Moteur temporairement indisponible</p>
                  <p className="mt-1">{recommendationError}</p>
                </div>
              ) : recs.length === 0 ? (
                <EmptyState title="Pas encore de recommandations" text="Crée plus d’emprunts puis relance le moteur pour obtenir des suggestions personnalisées." />
              ) : (
                recs.map((item, index) => <RecommendationCard key={item.id} item={item} index={index} />)
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-[1.35fr_0.95fr]">
          <div className="panel p-6">
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Catalogue</h2>
                <p className="mt-1 text-sm text-slate-500">Recherche instantanée et filtrage par catégorie.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input className="input min-w-[220px]" placeholder="Titre, auteur, catégorie, ISBN..." value={search} onChange={(e) => setSearch(e.target.value)} />
                <select className="input min-w-[180px]" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c} value={c}>{c === "all" ? "Toutes les catégories" : c}</option>
                  ))}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="grid gap-3">
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-100" />)}
              </div>
            ) : filteredBooks.length === 0 ? (
              <EmptyState title="Aucun livre trouvé" text="Essaie un autre filtre ou ajoute un nouveau livre." />
            ) : (
              <div className="overflow-hidden rounded-3xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-left text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-medium">ID</th>
                        <th className="px-4 py-3 font-medium">Titre</th>
                        <th className="px-4 py-3 font-medium">Auteur</th>
                        <th className="px-4 py-3 font-medium">Catégorie</th>
                        <th className="px-4 py-3 font-medium">ISBN</th>
                        <th className="px-4 py-3 font-medium">Copies</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {filteredBooks.map((b) => (
                        <tr key={b.id} className="transition hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-500">#{b.id}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">{b.title}</td>
                          <td className="px-4 py-3 text-slate-600">{b.author}</td>
                          <td className="px-4 py-3"><span className="badge bg-slate-100 text-slate-700">{b.category}</span></td>
                          <td className="px-4 py-3 text-slate-500">{b.isbn}</td>
                          <td className="px-4 py-3">
                            <span className={`badge ${Number(b.available_copies) > 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                              {b.available_copies} copie(s)
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className="panel p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Emprunts</h2>
                <p className="mt-1 text-sm text-slate-500">Visualisation moderne du suivi des prêts.</p>
              </div>
              <span className="badge bg-amber-100 text-amber-700">{stats.activeLoans} actif(s)</span>
            </div>

            <div className="space-y-3">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-3xl bg-slate-100" />)
              ) : loans.length === 0 ? (
                <EmptyState title="Aucun emprunt" text="Crée un emprunt pour commencer le suivi." />
              ) : (
                loans.map((loan) => {
                  const isReturned = Boolean(loan.return_date);
                  const isLate = !isReturned && new Date(loan.due_date) < new Date();
                  const tone = isReturned ? "bg-slate-100 text-slate-700" : isLate ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700";
                  const label = isReturned ? "Retourné" : isLate ? "En retard" : "En cours";
                  return (
                    <div key={loan.id} className="rounded-3xl border border-slate-200 bg-white p-4 transition hover:border-brand-200 hover:shadow-soft">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-slate-900">{loan.title}</h3>
                            <span className={`badge ${tone}`}>{label}</span>
                          </div>
                          <p className="mt-1 text-sm text-slate-500">Emprunteur : {loan.fullname}</p>
                          <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-slate-500">
                            <div className="rounded-2xl bg-slate-50 p-3">Date emprunt<br /><span className="font-semibold text-slate-700">{loan.loan_date}</span></div>
                            <div className="rounded-2xl bg-slate-50 p-3">Date limite<br /><span className="font-semibold text-slate-700">{loan.due_date}</span></div>
                          </div>
                        </div>
                        {!isReturned && (
                          <button className="btn-primary" onClick={() => returnLoan(loan.id)}>
                            Retour
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
