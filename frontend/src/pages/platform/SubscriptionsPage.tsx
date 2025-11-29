// src/pages/platform/SubscriptionPlansPage.tsx
import { useEffect, useMemo, useState } from "react";
import api from "@/api/client";
import { SubscriptionPlan } from "@/types/subscription";

type PlanFormState = {
  id: number | null;
  code: string;
  name: string;
  description: string;
  durationDays: number | "";
  pricePerPeriod: number | "";
  isActive: boolean;
};

const emptyPlan: PlanFormState = {
  id: null,
  code: "",
  name: "",
  description: "",
  durationDays: "",
  pricePerPeriod: "",
  isActive: true,
};

export default function SubscriptionPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<PlanFormState>(emptyPlan);

  // ---------- load ----------
  async function loadPlans() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<SubscriptionPlan[]>(
        "/admin/subscriptions/plans"
      );
      setPlans(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not load plans.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlans();
  }, []);

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return plans;
    return plans.filter(
      (p) =>
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q)
    );
  }, [plans, search]);

  // ---------- open create / edit ----------
  function openCreate() {
    setForm(emptyPlan);
    setModalOpen(true);
  }

  function openEdit(p: SubscriptionPlan) {
    setForm({
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description || "",
      durationDays: p.durationDays,
      pricePerPeriod: p.pricePerPeriod,
      isActive: p.isActive,
    });
    setModalOpen(true);
  }

  // ---------- save ----------
  async function savePlan(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        durationDays: Number(form.durationDays),
        pricePerPeriod: Number(form.pricePerPeriod),
        isActive: form.isActive,
      };

      if (!form.id) {
        // create
        await api.post("/admin/subscriptions/plans", payload);
      } else {
        // update
        await api.put(`/admin/subscriptions/plans/${form.id}`, payload);
      }

      await loadPlans();
      setModalOpen(false);
      setForm(emptyPlan);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not save plan.");
    } finally {
      setSaving(false);
    }
  }

  // ---------- delete (soft) ----------
  async function deletePlan(p: SubscriptionPlan) {
    const ok = window.confirm(
      `Delete plan "${p.name}"? (It will be deactivated)`
    );
    if (!ok) return;

    try {
      await api.delete(`/admin/subscriptions/plans/${p.id}`);
      await loadPlans();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not delete plan.");
    }
  }

  // ---------- JSX ----------
  return (
    <div className="space-y-4">
      {/* Header + search + button */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Subscription Plans</h1>
          <p className="text-sm text-slate-500">
            Manage subscription packages (duration, price, status).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            className="h-9 rounded-lg border border-slate-300 px-3 text-sm"
            placeholder="Search plan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            onClick={openCreate}
            className="h-9 rounded-lg bg-slate-900 px-4 text-sm text-white"
          >
            + New Plan
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2 text-left">Code</th>
              <th className="px-3 py-2 text-left">Name</th>
              <th className="px-3 py-2 text-left">Duration</th>
              <th className="px-3 py-2 text-left">Price/Period</th>
              <th className="px-3 py-2 text-left">Status</th>
              <th className="px-3 py-2 text-left">Description</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-6 text-center text-slate-400"
                >
                  Loading...
                </td>
              </tr>
            )}

            {!loading &&
              filteredPlans.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="px-3 py-2 font-mono text-xs">{p.code}</td>
                  <td className="px-3 py-2 font-medium">{p.name}</td>
                  <td className="px-3 py-2">
                    {p.durationDays}{" "}
                    <span className="text-xs text-slate-500">days</span>
                  </td>
                  <td className="px-3 py-2">
                    {p.pricePerPeriod.toLocaleString()}{" "}
                    <span className="text-xs text-slate-500">BDT</span>
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        p.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {p.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-500">
                    {p.description || "—"}
                  </td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <button
                      onClick={() => openEdit(p)}
                      className="rounded-md border px-2 py-1 text-xs hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deletePlan(p)}
                      className="rounded-md border px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}

            {!loading && !filteredPlans.length && (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-6 text-center text-slate-400"
                >
                  No plans found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {form.id ? "Edit Plan" : "New Plan"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-500"
              >
                ✕
              </button>
            </div>

            <form onSubmit={savePlan} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Code *</label>
                  <input
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    value={form.code}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, code: e.target.value }))
                    }
                    required
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Example: BASIC_MONTHLY, PRO_YEARLY
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Name *</label>
                  <input
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">
                    Duration (days) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    value={form.durationDays}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        durationDays: e.target.value
                          ? Number(e.target.value)
                          : "",
                      }))
                    }
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Price / period *
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    value={form.pricePerPeriod}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        pricePerPeriod: e.target.value
                          ? Number(e.target.value)
                          : "",
                      }))
                    }
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Description</label>
                <textarea
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isActive: e.target.checked }))
                    }
                  />
                  Active
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : form.id ? "Save" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
