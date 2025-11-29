// src/pages/platform/SuperAdminDashboardPage.tsx
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "@/api/client";
import { SuperAdminDashboardSummary } from "@/types/subscription";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid,
} from "recharts";

// pie chart color set
const COLORS = ["#0f766e", "#2563eb", "#f97316", "#e11d48", "#4b5563"];

export default function SuperAdminDashboardPage() {
  const [data, setData] = useState<SuperAdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<SuperAdminDashboardSummary>(
          "/admin/subscriptions/dashboard-summary"
        );
        setData(res.data);
      } catch (err: any) {
        setError(
          err?.response?.data?.message || "Could not load dashboard summary."
        );
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading && !data) {
    return (
      <div className="p-6 text-sm text-slate-500">
        Loading super admin dashboard...
      </div>
    );
  }

  if (error && !data) {
    return <div className="p-6 text-sm text-red-600">{error}</div>;
  }

  if (!data) return null;

  const {
    kpis,
    planDistribution,
    revenueByMonth,
    invoiceStatusDistribution,
    topOverdue,
    recentPayments,
  } = data;

  // invoice status chart data
  const invoiceStatusChart = invoiceStatusDistribution.map((s) => ({
    status: s.status,
    count: s.count,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Super Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Global overview of companies, subscriptions and billing.
          </p>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-7">
        <KpiCard
          label="Total companies"
          value={kpis.totalCompanies}
          subtitle={`${kpis.activeCompanies} active`}
          onClick={() => navigate("/platform/companies")}
        />
        <KpiCard
          label="Branches"
          value={kpis.totalBranches}
          onClick={() => navigate("/platform/branches")}
        />
        <KpiCard
          label="Platform users"
          value={kpis.totalUsers}
          onClick={() => navigate("/platform/users")}
        />
        <KpiCard
          label="Active subscriptions"
          value={kpis.activeSubscriptions}
          subtitle={`${kpis.expiringSoonCount} expiring soon`}
          onClick={() => navigate("/platform/companies")}
        />
        <KpiCard
          label="Billed this month"
          value={kpis.totalBilledThisMonth}
          suffix="BDT"
        />
        <KpiCard
          label="Outstanding"
          value={kpis.totalOutstanding}
          suffix="BDT"
          highlight="danger"
        />
        <KpiCard label="Recent payments" value={recentPayments.length} />
      </div>

      {/* Charts row: revenue + plans */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Revenue bar chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Revenue (last 6 months)
            </h2>
            <span className="text-xs text-slate-400">
              Subscription payments
            </span>
          </div>
          {revenueByMonth.length === 0 ? (
            <p className="text-xs text-slate-400">No payment data yet.</p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByMonth}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11 }}
                    tickMargin={8}
                  />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: any) =>
                      `${Number(val).toLocaleString()} BDT`
                    }
                  />
                  <Bar dataKey="amount" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Plan distribution pie */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Active plan distribution
            </h2>
          </div>
          {planDistribution.length === 0 ? (
            <p className="text-xs text-slate-400">
              No active subscriptions yet.
            </p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    dataKey="count"
                    data={planDistribution}
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={3}
                    nameKey="planName"
                    label={({ name, percent }) =>
                      `${name ?? ""} ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {planDistribution.map((entry, index) => (
                      <Cell
                        key={entry.planId}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any, _name: any, item: any) => [
                      `${val} companies`,
                      item.payload.planName,
                    ]}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 11 }}
                    layout="horizontal"
                    verticalAlign="bottom"
                    align="center"
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Second charts row: invoice status + top overdue */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Invoice status small bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Invoice status
            </h2>
          </div>
          {invoiceStatusChart.length === 0 ? (
            <p className="text-xs text-slate-400">No invoice data.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={invoiceStatusChart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="status"
                    tick={{ fontSize: 11 }}
                    tickMargin={8}
                  />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Top overdue table */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Top overdue companies
            </h2>
            <span className="text-xs text-slate-400">
              Highest outstanding due
            </span>
          </div>
          {topOverdue.length === 0 ? (
            <p className="text-xs text-slate-400">
              No due found. Alhamdulillah! 😄
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="border-b bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-2 py-1 text-left">Company</th>
                    <th className="px-2 py-1 text-left">Code</th>
                    <th className="px-2 py-1 text-left">Sub status</th>
                    <th className="px-2 py-1 text-right">Billed</th>
                    <th className="px-2 py-1 text-right">Paid</th>
                    <th className="px-2 py-1 text-right">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {topOverdue.map((row) => (
                    <tr key={row.companyId} className="border-b last:border-0">
                      <td className="px-2 py-1 text-left">
                        <Link
                          to={`/platform/companies/${row.companyId}/subscriptions`}
                          className="text-slate-800 hover:underline"
                        >
                          {row.companyName}
                        </Link>
                      </td>
                      <td className="px-2 py-1 text-left">
                        {row.companyCode || "—"}
                      </td>
                      <td className="px-2 py-1 text-left">
                        {row.subscriptionStatus || "—"}
                      </td>
                      <td className="px-2 py-1 text-right">
                        {row.totalBilled.toLocaleString()}
                      </td>
                      <td className="px-2 py-1 text-right">
                        {row.totalPaid.toLocaleString()}
                      </td>
                      <td className="px-2 py-1 text-right font-semibold text-red-600">
                        {row.totalDue.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Recent payments table */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">
            Recent subscription payments
          </h2>
          <span className="text-xs text-slate-400">
            Last {recentPayments.length} entries
          </span>
        </div>
        {recentPayments.length === 0 ? (
          <p className="text-xs text-slate-400">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="border-b bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-2 py-1 text-left">Date</th>
                  <th className="px-2 py-1 text-left">Company</th>
                  <th className="px-2 py-1 text-left">Method</th>
                  <th className="px-2 py-1 text-right">Amount</th>
                  <th className="px-2 py-1 text-left">By</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((p) => (
                  <tr key={p.id} className="border-b last:border-0">
                    <td className="px-2 py-1 text-left">
                      {p.paidAt.slice(0, 10)}
                    </td>
                    <td className="px-2 py-1 text-left">{p.companyName}</td>
                    <td className="px-2 py-1 text-left">{p.method}</td>
                    <td className="px-2 py-1 text-right">
                      {p.amount.toLocaleString()} BDT
                    </td>
                    <td className="px-2 py-1 text-left">
                      {p.createdByName || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

type KpiCardProps = {
  label: string;
  value: number;
  subtitle?: string;
  suffix?: string;
  highlight?: "danger" | "normal";
  onClick?: () => void;
};

function KpiCard({
  label,
  value,
  subtitle,
  suffix,
  highlight,
  onClick,
}: KpiCardProps) {
  const danger = highlight === "danger";
  const clickable = !!onClick;

  return (
    <div
      onClick={onClick}
      className={`rounded-xl border bg-white p-4 transition-shadow ${
        danger ? "border-red-200 bg-red-50/40" : "border-slate-200"
      } ${clickable ? "cursor-pointer hover:shadow-md" : ""}`}
    >
      <p
        className={`text-xs uppercase ${
          danger ? "text-red-700" : "text-slate-500"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-1 text-xl font-semibold ${
          danger ? "text-red-700" : "text-slate-900"
        }`}
      >
        {value.toLocaleString()}{" "}
        {suffix && (
          <span className="text-xs font-normal text-slate-500">{suffix}</span>
        )}
      </p>
      {subtitle && (
        <p className="mt-1 text-[11px] text-slate-500">{subtitle}</p>
      )}
    </div>
  );
}
