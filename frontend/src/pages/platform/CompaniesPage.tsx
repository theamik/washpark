// src/pages/platform/CompaniesPage.tsx
import { useEffect, useMemo, useState } from "react";
import api from "@/api/client";
import PhotoUploader from "@/components/PhotoUploader";
import { Company } from "@/types/company";
import { resolveImageUrl } from "@/utils/urls";
import { useNavigate } from "react-router-dom";

type FormState = {
  name: string;
  code: string;
  title: string;
  logoUrl: string | null;
  address: string;
  mobile: string;
  phone: string;
  email: string;
  website: string;
  isActive: boolean;
};

const emptyForm: FormState = {
  name: "",
  code: "",
  title: "",
  logoUrl: null,
  address: "",
  mobile: "",
  phone: "",
  email: "",
  website: "",
  isActive: true, // নতুন কোম্পানি default active
};

export default function CompaniesPage() {
  const [items, setItems] = useState<Company[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // status toggle এর সময় কোন row কাজ করছে সেটা track
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const navigate = useNavigate();

  // ------------ Load list ------------
  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<Company[]>("/admin/companies");
      setItems(res.data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Could not load companies. Check login?"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // ------------ Status toggle (badge click) ------------
  async function toggleStatus(company: Company) {
    const newStatus = !company.isActive;
    setTogglingId(company.id);
    setError(null);

    try {
      const res = await api.put<Company>(`/admin/companies/${company.id}`, {
        isActive: newStatus,
      });

      setItems((prev) => prev.map((c) => (c.id === company.id ? res.data : c)));
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Could not toggle company status. Please try again."
      );
    } finally {
      setTogglingId(null);
    }
  }

  // ------------ Filtered rows ------------
  const filtered = useMemo(() => {
    return items.filter((c) => {
      if (filterStatus === "active" && !c.isActive) return false;
      if (filterStatus === "inactive" && c.isActive) return false;

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, filterStatus]);

  // ------------ Open create/edit ------------
  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(row: Company) {
    setEditingId(row.id);
    setForm({
      name: row.name || "",
      code: row.code || "",
      title: row.title || "",
      logoUrl: row.logoUrl || null,
      address: row.address || "",
      mobile: row.mobile || "",
      phone: row.phone || "",
      email: row.email || "",
      website: row.website || "",
      isActive: row.isActive,
    });
    setModalOpen(true);
  }

  // ------------ Save (create / update) ------------
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      if (editingId == null) {
        // create
        const res = await api.post<Company>("/admin/companies", {
          ...form,
          logoUrl: form.logoUrl,
        });
        setItems((prev) => [...prev, res.data]);
      } else {
        // update
        const res = await api.put<Company>(`/admin/companies/${editingId}`, {
          ...form,
          logoUrl: form.logoUrl,
        });

        setItems((prev) =>
          prev.map((c) => (c.id === editingId ? res.data : c))
        );
      }
      setModalOpen(false);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Could not save company. Please check required fields."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Companies</h1>
          <p className="text-sm text-slate-500">
            Manage tenant companies for your SaaS platform.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-brand/30"
            placeholder="Search by name / code / email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
            value={filterStatus}
            onChange={(e) =>
              setFilterStatus(e.target.value as "all" | "active" | "inactive")
            }
          >
            <option value="all">All</option>
            <option value="active">Active only</option>
            <option value="inactive">Inactive only</option>
          </select>

          <button
            onClick={openCreate}
            className="h-9 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
          >
            + New Company
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2">Logo</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Code</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Mobile</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-6 text-center text-slate-500"
                >
                  Loading...
                </td>
              </tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-6 text-center text-slate-400 text-sm"
                >
                  No companies found.
                </td>
              </tr>
            )}
            {!loading &&
              filtered.map((c) => (
                <tr key={c.id} className="border-t border-slate-100">
                  <td className="px-3 py-2">
                    {c.logoUrl ? (
                      <img
                        src={resolveImageUrl(c.logoUrl || "")}
                        alt={c.name}
                        className="h-8 w-auto rounded bg-slate-100 object-contain"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded bg-slate-100 grid place-items-center text-[10px] text-slate-400">
                        {c.name
                          ?.split(" ")
                          .map((p) => p[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 font-medium">{c.name}</td>
                  <td className="px-3 py-2 text-xs text-slate-500">{c.code}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => toggleStatus(c)}
                      disabled={togglingId === c.id}
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                        c.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 hover:bg-emerald-100"
                          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-200"
                      } ${
                        togglingId === c.id
                          ? "opacity-60 cursor-wait"
                          : "cursor-pointer"
                      }`}
                    >
                      {togglingId === c.id
                        ? "Updating..."
                        : c.isActive
                        ? "Active"
                        : "Inactive"}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-sm">{c.mobile}</td>
                  <td className="px-3 py-2 text-sm">{c.email}</td>
                  <td
                    onClick={() =>
                      navigate(`/platform/companies/${c.id}/subscriptions`)
                    }
                    className="px-3 py-2 text-sm text-blue-600 cursor-pointer hover:underline"
                  >
                    Subscription
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => openEdit(c)}
                      className="rounded-md border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* Simple modal (pure CSS) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">
                {editingId == null ? "New Company" : "Edit Company"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-500 hover:text-slate-800"
              >
                ✕
              </button>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Name *
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Code *
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                    value={form.code}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, code: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Title (for invoice/report)
                </label>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="company-active"
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, isActive: e.target.checked }))
                  }
                />
                <label
                  htmlFor="company-active"
                  className="text-sm text-slate-700"
                >
                  Company is active
                </label>
              </div>

              <PhotoUploader
                value={form.logoUrl}
                onChange={(url) => setForm((f) => ({ ...f, logoUrl: url }))}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Mobile
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                    value={form.mobile}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, mobile: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Email
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                    value={form.email}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Address
                </label>
                <textarea
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                  rows={2}
                  value={form.address}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, address: e.target.value }))
                  }
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm hover:bg-slate-50"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  disabled={saving}
                >
                  {saving
                    ? editingId == null
                      ? "Creating..."
                      : "Saving..."
                    : editingId == null
                    ? "Create"
                    : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
