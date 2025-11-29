// src/pages/platform/CompanySubscriptionsPage.tsx
import { useEffect, useMemo, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import api from "@/api/client";
import { Company } from "@/types/company";
import {
  SubscriptionPlan,
  CompanyLedgerResponse,
  SubscriptionInvoice,
  PaymentMethod,
} from "@/types/subscription";
import Logo from "@/images/logo/file.svg";
import { useReactToPrint } from "react-to-print";

type StartSubForm = {
  planId: number | "";
  startDate: string; // yyyy-mm-dd
};

type PaymentForm = {
  invoiceId: number | null;
  amount: number | "";
  method: PaymentMethod;
  reference: string;
};

// বিস্তারিত invoice type (backend: GET /admin/subscriptions/invoices/:id)
type InvoiceDetail = SubscriptionInvoice & {
  company: Company;
  payments: {
    id: number;
    amount: number;
    method: PaymentMethod;
    reference?: string | null;
    paidAt: string;
    createdBy?: { id: number; name: string | null } | null;
  }[];
};

export default function CompanySubscriptionsPage() {
  const params = useParams();
  const companyId = Number(params.companyId);

  const [company, setCompany] = useState<Company | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [ledger, setLedger] = useState<CompanyLedgerResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [startModalOpen, setStartModalOpen] = useState(false);
  const [startForm, setStartForm] = useState<StartSubForm>(() => ({
    planId: "",
    startDate: new Date().toISOString().slice(0, 10),
  }));
  const [savingStart, setSavingStart] = useState(false);

  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payForm, setPayForm] = useState<PaymentForm>({
    invoiceId: null,
    amount: "",
    method: "CASH",
    reference: "",
  });
  const [savingPayment, setSavingPayment] = useState(false);

  // 👉 Invoice modal state
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const invoicePrintRef = useRef<HTMLDivElement | null>(null);

  const handlePrintInvoice = useReactToPrint({
    documentTitle: `Subscription-Invoice-${invoice?.id || "Unknown"}`,
    contentRef: invoicePrintRef, // modern API
  });

  // ---------- load ----------

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [cRes, pRes, lRes] = await Promise.all([
        api.get<Company>(`/admin/companies/${companyId}`),
        api.get<SubscriptionPlan[]>(`/admin/subscriptions/plans`),
        api.get<CompanyLedgerResponse>(
          `/admin/subscriptions/companies/${companyId}/ledger`
        ),
      ]);

      setCompany(cRes.data);
      setPlans(pRes.data);
      setLedger(lRes.data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Could not load subscription data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (companyId) loadAll();
  }, [companyId]);

  const latestInvoice: SubscriptionInvoice | null = useMemo(() => {
    if (!ledger?.invoices?.length) return null;
    return [...ledger.invoices].sort(
      (a, b) =>
        new Date(b.periodStart).getTime() - new Date(a.periodStart).getTime()
    )[0];
  }, [ledger]);

  const currentPlanName =
    latestInvoice?.subscription?.plan?.name ?? "No active plan";
  const currentPeriod =
    latestInvoice &&
    `${latestInvoice.periodStart.slice(
      0,
      10
    )} → ${latestInvoice.periodEnd.slice(0, 10)}`;

  // totals – backend key flexible ভাবে ধরছি
  const rawTotals: any = ledger?.totals ?? {};
  const totals = {
    totalAmount: rawTotals.totalAmount ?? rawTotals.totalBilled ?? 0,
    totalPaid: rawTotals.totalPaid ?? 0,
    totalDue: rawTotals.totalDue ?? rawTotals.totalOutstanding ?? 0,
  };

  // ---------- start subscription ----------
  function openStartModal() {
    setStartForm({
      planId: "",
      startDate: new Date().toISOString().slice(0, 10),
    });
    setStartModalOpen(true);
  }

  async function submitStart(e: React.FormEvent) {
    e.preventDefault();
    if (!startForm.planId) {
      alert("Select a plan first.");
      return;
    }
    setSavingStart(true);
    try {
      await api.post(`/admin/subscriptions/companies/${companyId}/start`, {
        planId: Number(startForm.planId),
        startDate: startForm.startDate,
      });
      await loadAll();
      setStartModalOpen(false);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not start subscription.");
    } finally {
      setSavingStart(false);
    }
  }

  async function cancelInvoice(id: number) {
    if (!confirm("Cancel this invoice?")) return;
    try {
      await api.patch(`/admin/subscriptions/invoices/${id}/cancel`);
      await loadAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not cancel invoice.");
    }
  }

  // ---------- payment ----------
  function openPaymentModal(inv: SubscriptionInvoice) {
    const due = inv.amount - inv.paid;
    setPayForm({
      invoiceId: inv.id,
      amount: due > 0 ? due : "",
      method: "CASH",
      reference: "",
    });
    setPayModalOpen(true);
  }

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payForm.invoiceId || !payForm.amount || payForm.amount <= 0) {
      alert("Enter valid amount.");
      return;
    }
    setSavingPayment(true);
    try {
      await api.post(
        `/admin/subscriptions/companies/${companyId}/invoices/${payForm.invoiceId}/payments`,
        {
          amount: Number(payForm.amount),
          method: payForm.method,
          reference: payForm.reference || undefined,
        }
      );
      await loadAll();
      setPayModalOpen(false);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not save payment.");
    } finally {
      setSavingPayment(false);
    }
  }

  // ---------- invoice view / print ----------
  async function openInvoice(invoiceId: number) {
    setInvoiceModalOpen(true);
    setInvoice(null);
    setInvoiceError(null);
    setInvoiceLoading(true);
    try {
      const res = await api.get<InvoiceDetail>(
        `/admin/subscriptions/invoices/${invoiceId}`
      );
      setInvoice(res.data);
    } catch (err: any) {
      setInvoiceError(
        err?.response?.data?.message || "Could not load invoice details."
      );
    } finally {
      setInvoiceLoading(false);
    }
  }

  function printPage() {
    window.print();
  }

  if (!companyId) {
    return <div className="p-4 text-sm text-red-600">Invalid company id.</div>;
  }

  return (
    <div className="space-y-4">
      {/* Header / breadcrumb */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/platform/companies" className="hover:underline">
              Companies
            </Link>
            <span>/</span>
            <span>Subscription</span>
          </div>
          <h1 className="text-xl font-semibold">
            {company ? company.name : "Company"} – Subscription
          </h1>
          <p className="text-sm text-slate-500">
            Current plan, invoices and payments.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Ledger print button */}
          <button
            onClick={printPage}
            className="h-9 rounded-lg border border-slate-300 px-4 text-sm"
          >
            Print Ledger
          </button>

          {company?.subscriptionStatus && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                company.subscriptionStatus === "ACTIVE"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              Status: {company.subscriptionStatus}
            </span>
          )}
          <button
            onClick={openStartModal}
            className="h-9 rounded-lg bg-slate-900 px-4 text-sm text-white"
          >
            Start / Renew Plan
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-6 text-center text-sm text-slate-400">
          Loading...
        </div>
      )}

      {!loading && ledger && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs uppercase text-slate-500">Current plan</p>
              <p className="mt-1 text-sm font-semibold">{currentPlanName}</p>
              {currentPeriod && (
                <p className="mt-1 text-xs text-slate-500">
                  Period: {currentPeriod}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs uppercase text-slate-500">Total billed</p>
              <p className="mt-1 text-lg font-semibold">
                {totals.totalAmount.toLocaleString()}{" "}
                <span className="text-xs text-slate-500">BDT</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs uppercase text-slate-500">Total due</p>
              <p className="mt-1 text-lg font-semibold">
                {totals.totalDue.toLocaleString()}{" "}
                <span className="text-xs text-slate-500">BDT</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Paid: {totals.totalPaid.toLocaleString()} BDT
              </p>
            </div>
          </div>

          {/* Invoice table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2 text-left">Period</th>
                  <th className="px-3 py-2 text-left">Plan</th>
                  <th className="px-3 py-2 text-left">Amount</th>
                  <th className="px-3 py-2 text-left">Paid</th>
                  <th className="px-3 py-2 text-left">Due</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {ledger.invoices.map((inv) => {
                  const due = inv.amount - inv.paid;
                  const planName = inv.subscription?.plan?.name ?? "—";
                  return (
                    <tr key={inv.id} className="border-t">
                      <td className="px-3 py-2">
                        <div className="text-xs">
                          {inv.periodStart.slice(0, 10)} →{" "}
                          {inv.periodEnd.slice(0, 10)}
                        </div>
                      </td>
                      <td className="px-3 py-2">{planName}</td>
                      <td className="px-3 py-2">
                        {inv.amount.toLocaleString()}{" "}
                        <span className="text-[11px] text-slate-500">BDT</span>
                      </td>
                      <td className="px-3 py-2">
                        {inv.paid.toLocaleString()}{" "}
                        <span className="text-[11px] text-slate-500">BDT</span>
                      </td>
                      <td className="px-3 py-2">
                        {due.toLocaleString()}{" "}
                        <span className="text-[11px] text-slate-500">BDT</span>
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            inv.status === "PAID"
                              ? "bg-emerald-50 text-emerald-700"
                              : inv.status === "PARTIAL"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right space-x-2">
                        <button
                          onClick={() => openInvoice(inv.id)}
                          className="rounded-md border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50"
                        >
                          Invoice
                        </button>
                        {inv.paid === 0 && inv.status !== "CANCELLED" && (
                          <button
                            onClick={() => cancelInvoice(inv.id)}
                            className="rounded-md border px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                          >
                            Cancel
                          </button>
                        )}
                        {due > 0 && inv.status !== "CANCELLED" && (
                          <button
                            onClick={() => openPaymentModal(inv)}
                            className="rounded-md border px-2 py-1 text-xs hover:bg-slate-50"
                          >
                            Collect payment
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {!ledger.invoices.length && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-3 py-6 text-center text-slate-400"
                    >
                      No subscription invoices yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Start subscription modal */}
      {startModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Start / Renew Subscription
              </h2>
              <button
                onClick={() => setStartModalOpen(false)}
                className="text-slate-500"
              >
                ✕
              </button>
            </div>
            <form onSubmit={submitStart} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Plan *</label>
                <select
                  className="mt-1 w-full rounded-lg border px-2 py-2 text-sm"
                  value={startForm.planId}
                  onChange={(e) =>
                    setStartForm((f) => ({
                      ...f,
                      planId: e.target.value ? Number(e.target.value) : "",
                    }))
                  }
                  required
                >
                  <option value="">Select plan</option>
                  {plans
                    .filter((p) => p.isActive)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.durationDays} days – {p.pricePerPeriod}{" "}
                        BDT)
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Start date *</label>
                <input
                  type="date"
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                  value={startForm.startDate}
                  onChange={(e) =>
                    setStartForm((f) => ({ ...f, startDate: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStartModalOpen(false)}
                  className="rounded-lg border px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStart}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
                >
                  {savingStart ? "Saving..." : "Start"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment modal */}
      {payModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Collect payment</h2>
              <button
                onClick={() => setPayModalOpen(false)}
                className="text-slate-500"
              >
                ✕
              </button>
            </div>
            <form onSubmit={submitPayment} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium">Amount *</label>
                  <input
                    type="number"
                    min={1}
                    className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                    value={payForm.amount}
                    onChange={(e) =>
                      setPayForm((f) => ({
                        ...f,
                        amount: e.target.value ? Number(e.target.value) : "",
                      }))
                    }
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Method *</label>
                  <select
                    className="mt-1 w-full rounded-lg border px-2 py-2 text-sm"
                    value={payForm.method}
                    onChange={(e) =>
                      setPayForm((f) => ({
                        ...f,
                        method: e.target.value as PaymentMethod,
                      }))
                    }
                  >
                    <option value="CASH">Cash</option>
                    <option value="BANK">Bank</option>
                    <option value="MOBILE">Mobile</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Reference</label>
                <input
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                  placeholder="Voucher no / bank ref / note"
                  value={payForm.reference}
                  onChange={(e) =>
                    setPayForm((f) => ({ ...f, reference: e.target.value }))
                  }
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayModalOpen(false)}
                  className="rounded-lg border px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPayment}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
                >
                  {savingPayment ? "Saving..." : "Collect"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice modal (view + print) */}
      {invoiceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Invoice details</h2>
              <button
                onClick={() => setInvoiceModalOpen(false)}
                className="text-slate-500"
              >
                ✕
              </button>
            </div>

            {invoiceLoading && (
              <div className="py-6 text-center text-sm text-slate-400">
                Loading invoice...
              </div>
            )}

            {invoiceError && (
              <div className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {invoiceError}
              </div>
            )}

            {invoice && (
              <>
                {/* 👉 শুধু এই অংশটাই প্রিন্ট হবে */}
                <div
                  ref={invoicePrintRef}
                  className="bg-white border border-slate-200 rounded-xl px-8 py-6 space-y-6 text-slate-800"
                >
                  {/* Top brand + invoice meta */}
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="flex items-start gap-3">
                      <img
                        src={Logo}
                        alt="SoftMariyam"
                        className="h-24 w-auto"
                      />
                      <div className="text-xs leading-relaxed">
                        <p className="text-sm font-semibold text-slate-900">
                          SoftMariyam
                        </p>
                        <p>901 Surma Tower, Court Point, Sylhet.</p>
                        <p>Mobile: +8801675869808</p>
                        <p>Email: softmariyam@gmail.com</p>
                        <p>Website: www.softmariyam.com</p>
                      </div>
                    </div>

                    <div className="text-xs text-right text-slate-600 space-y-1">
                      <p className="text-sm font-semibold tracking-wide text-slate-900">
                        SUBSCRIPTION INVOICE
                      </p>
                      <p>Invoice ID: {invoice.id}</p>
                      <p>
                        Period: {invoice.periodStart.slice(0, 10)} →{" "}
                        {invoice.periodEnd.slice(0, 10)}
                      </p>
                      <p>Plan: {invoice.subscription?.plan?.name ?? "—"}</p>
                      <p>Status: {invoice.status}</p>
                    </div>
                  </div>

                  <hr className="border-dashed border-slate-200" />

                  {/* Bill to + extra info */}
                  <div className="grid gap-4 text-sm md:grid-cols-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-500">
                        Bill To
                      </p>
                      <p className="text-sm font-semibold text-slate-900">
                        {invoice.company?.name}
                      </p>
                      {invoice.company?.address && (
                        <p className="text-xs text-slate-600">
                          {invoice.company.address}
                        </p>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 md:text-right">
                      <p>Invoice Date: {invoice.periodStart.slice(0, 10)}</p>
                      <p>Currency: BDT</p>
                    </div>
                  </div>

                  {/* Amount summary */}
                  <div className="grid grid-cols-1 gap-4 pt-2 text-sm md:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] uppercase text-slate-500">
                        Amount
                      </p>
                      <p className="mt-1 text-base font-semibold text-slate-900">
                        {invoice.amount.toLocaleString()} BDT
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
                      <p className="text-[11px] uppercase text-emerald-700">
                        Paid
                      </p>
                      <p className="mt-1 text-base font-semibold text-emerald-800">
                        {invoice.paid.toLocaleString()} BDT
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] uppercase text-slate-500">
                        Due
                      </p>
                      <p className="mt-1 text-base font-semibold text-slate-900">
                        {(invoice.amount - invoice.paid).toLocaleString()} BDT
                      </p>
                    </div>
                  </div>

                  {/* Payments table */}
                  <div className="pt-2">
                    <p className="mb-2 text-[11px] font-semibold uppercase text-slate-500">
                      Payments
                    </p>
                    {invoice.payments.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No payments recorded.
                      </p>
                    ) : (
                      <table className="w-full text-xs">
                        <thead className="border-b text-[11px] uppercase text-slate-500">
                          <tr>
                            <th className="px-2 py-1 text-left">Date</th>
                            <th className="px-2 py-1 text-left">Method</th>
                            <th className="px-2 py-1 text-left">Reference</th>
                            <th className="px-2 py-1 text-right">Amount</th>
                            <th className="px-2 py-1 text-left">By</th>
                          </tr>
                        </thead>
                        <tbody>
                          {invoice.payments.map((p) => (
                            <tr key={p.id} className="border-b last:border-0">
                              <td className="px-2 py-1">
                                {p.paidAt?.slice(0, 10)}
                              </td>
                              <td className="px-2 py-1">{p.method}</td>
                              <td className="px-2 py-1">
                                {p.reference || "—"}
                              </td>
                              <td className="px-2 py-1 text-right">
                                {p.amount.toLocaleString()} BDT
                              </td>
                              <td className="px-2 py-1">
                                {p.createdBy?.name || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  <p className="pt-4 text-[11px] text-slate-500">
                    This is a system generated invoice from SoftMariyam.
                  </p>
                </div>

                {/* 👉 এই বাটনগুলো প্রিন্টে যাবে না (ref-এর বাইরে) */}
                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={handlePrintInvoice}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                  >
                    Print Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceModalOpen(false)}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
