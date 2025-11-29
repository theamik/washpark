// src/components/payroll/PayslipPrintLayout.tsx
import React from "react";
import { Card, CardContent } from "@/components/ui/card";

export type PayslipPrintLayoutProps = {
  company: {
    name: string;
    address?: string;
    phone?: string;
    email?: string;
    logoUrl?: string;
  };
  payslip: {
    id: number;
    status: string;
    month: number;
    year: number;
    gross: number;
    net: number;
  };
  run: {
    id: number;
    name: string | null;
    from: string;
    to: string;
    status: string;
  } | null;
  employee: {
    id: number | null | undefined;
    name: string | null | undefined;
    code: string | null | undefined;
    joinDate: string | null | undefined;
    department: string | null;
    designation: string | null;
  } | null;
  earnings: { code: string; label: string; amount: number }[];
  deductions: { code: string; label: string; amount: number }[];
  loanPayments: {
    amount: number;
    date: string;
    loanId: number;
    loanPrincipal: number;
    loanStatus: string;
  }[];
  options?: {
    showWatermark?: boolean;
    watermarkText?: string;
    showQr?: boolean;
    qrValue?: string;
    showBarcode?: boolean;
    barcodeValue?: string;
  };
};

export const PayslipPrintLayout: React.FC<PayslipPrintLayoutProps> = ({
  company,
  payslip,
  run,
  employee,
  earnings,
  deductions,
  loanPayments,
  options,
}) => {
  const statusColor =
    payslip.status === "draft"
      ? "bg-yellow-100 text-yellow-700"
      : payslip.status === "finalized"
      ? "bg-emerald-100 text-emerald-700"
      : "bg-red-100 text-red-700";

  const totalDeductions = deductions.reduce((sum, d) => sum + d.amount, 0);

  return (
    <div className="relative bg-white text-black p-6 rounded-md shadow-sm space-y-6">
      {/* Optional watermark */}
      {options?.showWatermark && options.watermarkText && (
        <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-5 text-6xl font-bold rotate-[-25deg]">
          {options.watermarkText}
        </div>
      )}

      {/* Company Header */}
      <header className="relative z-10 flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-3">
          {company.logoUrl && (
            <img
              src={company.logoUrl}
              alt={company.name}
              className="h-10 w-10 object-contain"
            />
          )}
          <div>
            <h1 className="text-xl font-semibold">{company.name}</h1>
            {company.address && (
              <p className="text-xs text-slate-600">{company.address}</p>
            )}
            {(company.phone || company.email) && (
              <p className="text-xs text-slate-600">
                {company.phone && <>📞 {company.phone}</>}
                {company.phone && company.email && " • "}
                {company.email && <>✉ {company.email}</>}
              </p>
            )}
          </div>
        </div>

        <div className="text-right">
          <span
            className={`inline-block px-4 py-1 rounded-full text-xs font-semibold ${statusColor}`}
          >
            {payslip.status.toUpperCase()}
          </span>
          <p className="text-[11px] text-slate-500 mt-1">
            Payslip #{payslip.id} • {payslip.month}/{payslip.year}
          </p>
        </div>
      </header>

      {/* Run / Period + QR / Barcode */}
      <section className="relative z-10">
        <Card className="shadow-none border print:border">
          <CardContent className="p-3 md:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">
                {run?.name || `Payroll Run #${run?.id ?? "-"}`}
              </h2>
              {run && (
                <p className="text-xs text-gray-600">
                  Period: {run.from?.slice(0, 10)} → {run.to?.slice(0, 10)} (
                  {run.status})
                </p>
              )}
            </div>

            <div className="flex gap-2">
              {options?.showQr && (
                <div className="h-12 w-12 border text-[8px] flex items-center justify-center text-slate-500">
                  QR
                </div>
              )}
              {options?.showBarcode && (
                <div className="h-12 w-24 border text-[8px] flex items-center justify-center text-slate-500">
                  BARCODE
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Employee + Salary Summary */}
      <section className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Employee info */}
        <Card className="shadow-none border print:border">
          <CardContent className="p-3 md:p-4 space-y-1 text-sm">
            <h2 className="font-semibold text-base mb-1">Employee Details</h2>
            <p>
              <span className="font-medium">Name:</span> {employee?.name ?? "-"}
            </p>
            <p>
              <span className="font-medium">Code:</span> {employee?.code ?? "-"}
            </p>
            <p>
              <span className="font-medium">Department:</span>{" "}
              {employee?.department ?? "-"}
            </p>
            <p>
              <span className="font-medium">Designation:</span>{" "}
              {employee?.designation ?? "-"}
            </p>
            <p>
              <span className="font-medium">Join Date:</span>{" "}
              {employee?.joinDate
                ? String(employee.joinDate).slice(0, 10)
                : "-"}
            </p>
          </CardContent>
        </Card>

        {/* Salary summary box */}
        <Card className="shadow-none border print:border">
          <CardContent className="p-3 md:p-4 space-y-1 text-sm">
            <h2 className="font-semibold text-base mb-1">Salary Summary</h2>
            <p className="flex justify-between">
              <span>Gross Salary</span>
              <span className="font-medium">{payslip.gross.toFixed(2)}</span>
            </p>
            <p className="flex justify-between">
              <span>Total Deductions</span>
              <span className="font-medium">{totalDeductions.toFixed(2)}</span>
            </p>
            <hr className="my-2" />
            <p className="flex justify-between text-base font-semibold">
              <span>Net Pay</span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                {payslip.net.toFixed(2)}
              </span>
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Earnings / Deductions */}
      <section className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Earnings */}
        <Card className="shadow-none border print:border">
          <CardContent className="p-3 md:p-4">
            <h2 className="font-semibold text-base mb-2">Earnings</h2>
            <table className="w-full text-xs md:text-sm">
              <tbody>
                {earnings.map((e, idx) => (
                  <tr key={idx} className="border-b last:border-b-0">
                    <td className="py-1">{e.label}</td>
                    <td className="py-1 text-right">{e.amount.toFixed(2)}</td>
                  </tr>
                ))}
                {!earnings.length && (
                  <tr>
                    <td className="py-1 text-slate-500 text-xs" colSpan={2}>
                      No earnings rows.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Deductions */}
        <Card className="shadow-none border print:border">
          <CardContent className="p-3 md:p-4">
            <h2 className="font-semibold text-base mb-2">Deductions</h2>
            <table className="w-full text-xs md:text-sm">
              <tbody>
                {deductions.map((d, idx) => (
                  <tr key={idx} className="border-b last:border-b-0">
                    <td className="py-1">{d.label}</td>
                    <td className="py-1 text-right">{d.amount.toFixed(2)}</td>
                  </tr>
                ))}
                {!deductions.length && (
                  <tr>
                    <td className="py-1 text-slate-500 text-xs" colSpan={2}>
                      No deductions rows.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>

      {/* Loan payments */}
      {loanPayments.length > 0 && (
        <section className="relative z-10">
          <Card className="shadow-none border print:border">
            <CardContent className="p-3 md:p-4">
              <h2 className="font-semibold text-base mb-2">
                Loan Payments (this run)
              </h2>
              <table className="w-full text-xs md:text-sm">
                <thead>
                  <tr className="border-b text-[11px] text-slate-500">
                    <th className="py-1 text-left">Date</th>
                    <th className="py-1 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {loanPayments.map((p, idx) => (
                    <tr key={idx} className="border-b last:border-b-0">
                      <td className="py-1">{String(p.date).slice(0, 10)}</td>
                      <td className="py-1 text-right">{p.amount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Signature fields */}
      <section className="relative z-10 pt-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs md:text-sm mt-6">
          <div className="text-center">
            <div className="border-t border-slate-400 pt-1">
              Employee Signature
            </div>
          </div>
          <div className="text-center">
            <div className="border-t border-slate-400 pt-1">HR Manager</div>
          </div>
          <div className="text-center">
            <div className="border-t border-slate-400 pt-1">
              Authorized Signatory
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
