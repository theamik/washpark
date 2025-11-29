// src/pages/platform/BranchesPage.tsx
import { useEffect, useMemo, useState } from "react";
import api from "@/api/client";
import PhotoUploader from "@/components/PhotoUploader";
import { Company, Branch } from "@/types/company";
import { resolveImageUrl } from "@/utils/urls";

type BranchForm = {
  companyId: number | null;
  name: string;
  code: string;
  logoUrl: string | null;
  address: string;
  mobile: string;
  phone: string;
  email: string;
  isActive: boolean;
};

const emptyForm: BranchForm = {
  companyId: null,
  name: "",
  code: "",
  logoUrl: null,
  address: "",
  mobile: "",
  phone: "",
  email: "",
  isActive: true,
};

export default function BranchesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(
    null
  );

  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "active" | "inactive"
  >("all");

  // 🔍 company dropdown searchable করার জন্য state
  const [companySearch, setCompanySearch] = useState("");

  const [form, setForm] = useState<BranchForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // status toggle করার সময় কোন branch এ কাজ হচ্ছে
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // ---------- load companies ----------
  async function loadCompanies() {
    try {
      const res = await api.get<Company[]>("/admin/companies");
      setCompanies(res.data);
      if (res.data.length > 0 && selectedCompanyId == null) {
        setSelectedCompanyId(res.data[0].id);
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Could not load companies list."
      );
    }
  }

  // ---------- load branches for selected company ----------
  async function loadBranches(companyId: number | null) {
    if (!companyId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<Branch[]>(
        `/admin/companies/${companyId}/branches`
      );
      setBranches(res.data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Could not load branches for company."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCompanies();
  }, []);

  useEffect(() => {
    if (selectedCompanyId != null) {
      loadBranches(selectedCompanyId);
    }
  }, [selectedCompanyId]);

  // ---------- company dropdown filter ----------

  const filteredCompanies = useMemo(() => {
    if (!companySearch.trim()) return companies;
    const q = companySearch.toLowerCase();
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q)
    );
  }, [companies, companySearch]);

  useEffect(() => {
    if (!companySearch.trim()) return; // search খালি হলে কিছু করবে না

    if (filteredCompanies.length > 0) {
      const existsInFiltered = filteredCompanies.some(
        (c) => c.id === selectedCompanyId
      );

      if (!existsInFiltered) {
        setSelectedCompanyId(filteredCompanies[0].id);
      }
    }
  }, [companySearch, filteredCompanies, selectedCompanyId]);
  // ---------- branch filtered rows ----------
  const filteredBranches = useMemo(() => {
    return branches.filter((b) => {
      if (filterStatus === "active" && !b.isActive) return false;
      if (filterStatus === "inactive" && b.isActive) return false;

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        (b.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [branches, search, filterStatus]);

  // ---------- toggle branch status ----------
  async function toggleStatus(branch: Branch) {
    if (!selectedCompanyId) return;
    const newStatus = !branch.isActive;
    setTogglingId(branch.id);
    setError(null);

    try {
      const res = await api.put<Branch>(
        `/admin/companies/${selectedCompanyId}/branches/${branch.id}`,
        {
          isActive: newStatus,
        }
      );

      setBranches((prev) =>
        prev.map((b) => (b.id === branch.id ? res.data : b))
      );
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Could not toggle branch status. Please try again."
      );
    } finally {
      setTogglingId(null);
    }
  }

  // ---------- open create / edit ----------
  function openCreate() {
    if (!selectedCompanyId) return;
    setEditingId(null);
    setForm({
      ...emptyForm,
      companyId: selectedCompanyId,
    });
    setModalOpen(true);
  }

  function openEdit(row: Branch) {
    setEditingId(row.id);
    setForm({
      companyId: row.companyId,
      name: row.name || "",
      code: row.code || "",
      logoUrl: row.logoUrl || null,
      address: row.address || "",
      mobile: row.mobile || "",
      phone: row.phone || "",
      email: row.email || "",
      isActive: row.isActive,
    });
    setModalOpen(true);
  }

  // ---------- save ----------
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.companyId) return;

    setSaving(true);
    setError(null);

    try {
      if (editingId == null) {
        // create new branch
        const payload: any = {
          name: form.name,
          code: form.code,
          address: form.address || null,
          mobile: form.mobile || null,
          phone: form.phone || null,
          email: form.email || null,
          logoUrl: form.logoUrl,
        };

        const res = await api.post<Branch>(
          `/admin/companies/${form.companyId}/branches`,
          payload
        );

        setBranches((prev) => [...prev, res.data]);
      } else {
        // update existing branch
        const res = await api.put<Branch>(
          `/admin/companies/${form.companyId}/branches/${editingId}`,
          {
            name: form.name,
            code: form.code,
            address: form.address || null,
            mobile: form.mobile || null,
            phone: form.phone || null,
            email: form.email || null,
            logoUrl: form.logoUrl,
            isActive: form.isActive,
          }
        );

        setBranches((prev) =>
          prev.map((b) => (b.id === editingId ? res.data : b))
        );
      }

      setModalOpen(false);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Could not save branch. Please check required fields."
      );
    } finally {
      setSaving(false);
    }
  }

  // ---------- render ----------
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Branches</h1>
          <p className="text-sm text-slate-500">
            Manage branches for each company.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Company search + dropdown */}
          <input
            className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            placeholder="Search company (name / code / email)"
            value={companySearch}
            onChange={(e) => setCompanySearch(e.target.value)}
          />
          <div className="flex flex-col gap-1">
            <select
              className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
              value={selectedCompanyId ?? ""}
              onChange={(e) =>
                setSelectedCompanyId(
                  e.target.value ? Number(e.target.value) : null
                )
              }
            >
              {filteredCompanies.length === 0 && (
                <option value="">No company found</option>
              )}
              {filteredCompanies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <input
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-brand/30"
            placeholder="Search branch by name / code / email"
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
            className="h-9 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            disabled={!selectedCompanyId}
          >
            + New Branch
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
            {!loading && filteredBranches.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-6 text-center text-slate-400 text-sm"
                >
                  No branches found.
                </td>
              </tr>
            )}
            {!loading &&
              filteredBranches.map((b) => (
                <tr key={b.id} className="border-t border-slate-100">
                  <td className="px-3 py-2">
                    {b.logoUrl ? (
                      <img
                        src={resolveImageUrl(b.logoUrl)}
                        alt={b.name}
                        className="h-8 w-auto rounded bg-slate-100 object-contain"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded bg-slate-100 grid place-items-center text-[10px] text-slate-400">
                        {b.name
                          ?.split(" ")
                          .map((p) => p[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 font-medium">{b.name}</td>
                  <td className="px-3 py-2 text-xs text-slate-500">{b.code}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => toggleStatus(b)}
                      disabled={togglingId === b.id}
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                        b.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 hover:bg-emerald-100"
                          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-200"
                      } ${
                        togglingId === b.id
                          ? "opacity-60 cursor-wait"
                          : "cursor-pointer"
                      }`}
                    >
                      {togglingId === b.id
                        ? "Updating..."
                        : b.isActive
                        ? "Active"
                        : "Inactive"}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-sm">{b.mobile}</td>
                  <td className="px-3 py-2 text-sm">{b.email}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => openEdit(b)}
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

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">
                {editingId == null ? "New Branch" : "Edit Branch"}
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

              {editingId != null && (
                <div className="flex items-center gap-2">
                  <input
                    id="branch-active"
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isActive: e.target.checked }))
                    }
                  />
                  <label
                    htmlFor="branch-active"
                    className="text-sm text-slate-700"
                  >
                    Branch is active
                  </label>
                </div>
              )}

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
