// src/components/payroll/PayslipDocument.tsx
import React, { forwardRef } from "react";

export type PayslipDetails = {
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
};

export type CompanyInfo = {
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  logoUrl?: string;
};

type PayslipDocumentProps = {
  data: PayslipDetails;
  company?: CompanyInfo;
  options?: {
    showSignatures?: boolean;
    showWatermark?: boolean;
    showQr?: boolean;
  };
};

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const PayslipDocument = forwardRef<HTMLDivElement, PayslipDocumentProps>(
  ({ data, company, options }, ref) => {
    const { payslip, employee, run, earnings, deductions } = data;

    const c: CompanyInfo = company ?? {
      name: "SoftMariyam HR-Suite / Olive Tech Solutions",
      address: "Shop #15, Surma Market, Bandar Bazar, Sylhet",
      phone: "+8801719-948515",
      email: "info@olivetech.com",
    };

    const monthLabel = `${monthNames[payslip.month - 1] ?? ""} ${payslip.year}`;
    const showSignatures = options?.showSignatures !== false;
    const showWatermark = options?.showWatermark === true;
    const showQr = options?.showQr === true;

    return (
      <div
        ref={ref}
        className="payslip-doc max-w-4xl mx-auto bg-white text-black text-[13px] leading-snug"
      >
        {/* Optional Watermark */}
        {showWatermark && (
          <div
            style={{
              position: "fixed",
              top: "40%",
              left: "50%",
              transform: "translate(-50%, -50%) rotate(-25deg)",
              fontSize: "64px",
              color: "rgba(148,163,184,0.15)",
              fontWeight: 700,
              pointerEvents: "none",
              zIndex: 0,
              whiteSpace: "nowrap",
            }}
          >
            SoftMariyam HR-Suite
          </div>
        )}

        <div style={{ position: "relative", zIndex: 1 }}>
          {/* Company Header */}
          <header className="flex items-start justify-between mb-4">
            <div>
              {c.logoUrl && (
                <img
                  src={c.logoUrl}
                  alt={c.name}
                  style={{ height: 32, marginBottom: 4 }}
                />
              )}
              {!c.logoUrl && (
                <div className="text-[11px] text-slate-500">SoftMariyam HR</div>
              )}
              <h1 className="text-xl font-semibold">{c.name}</h1>
              <div className="text-[11px] text-slate-600">
                {c.address && <div>{c.address}</div>}
                {(c.phone || c.email) && (
                  <div>
                    {c.phone && <span>📞 {c.phone}</span>}{" "}
                    {c.email && (
                      <span>
                        • ✉ <span>{c.email}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="text-right text-[11px] text-slate-700">
              <div className="mb-1 text-[10px] uppercase tracking-wide text-slate-500">
                Payslip #{payslip.id} • {payslip.month}/{payslip.year}
              </div>
              <div className="text-[11px] font-semibold uppercase">
                {payslip.status}
              </div>
            </div>
          </header>

          <hr className="border-slate-200 mb-3" />

          {/* Period / Month */}
          <section className="mb-3 text-[11px]">
            <div className="font-semibold text-[11px]">{monthLabel}</div>
            {run && (
              <div className="text-slate-600">
                Period: {run.from.slice(0, 10)} → {run.to.slice(0, 10)} (
                {run.status})
              </div>
            )}
          </section>

          {/* Employee + Salary Summary */}
          <section className="grid grid-cols-[2fr,1.4fr] gap-6 mb-4">
            {/* Employee Details */}
            <div className="card border border-slate-200 rounded-md p-3">
              <h2 className="font-semibold text-[12px] mb-2">
                Employee Details
              </h2>
              <table className="w-full text-[11px]">
                <tbody>
                  <tr>
                    <td className="pr-2 align-top font-semibold">Name:</td>
                    <td>{employee?.name ?? "-"}</td>
                  </tr>
                  <tr>
                    <td className="pr-2 align-top font-semibold">Code:</td>
                    <td>{employee?.code ?? "-"}</td>
                  </tr>
                  <tr>
                    <td className="pr-2 align-top font-semibold">
                      Department:
                    </td>
                    <td>{employee?.department ?? "-"}</td>
                  </tr>
                  <tr>
                    <td className="pr-2 align-top font-semibold">
                      Designation:
                    </td>
                    <td>{employee?.designation ?? "-"}</td>
                  </tr>
                  <tr>
                    <td className="pr-2 align-top font-semibold">Join Date:</td>
                    <td>{employee?.joinDate?.slice(0, 10) ?? "-"}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Salary Summary Box */}
            <div className="card border border-slate-200 rounded-md p-3">
              <h2 className="font-semibold text-[12px] mb-2">Salary Summary</h2>
              <table className="w-full text-[11px]">
                <tbody>
                  <tr>
                    <td>Gross Salary</td>
                    <td className="text-right">{payslip.gross.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td>Total Deductions</td>
                    <td className="text-right">
                      {(payslip.gross - payslip.net).toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={2}>
                      <hr className="border-slate-200 my-1" />
                    </td>
                  </tr>
                  <tr>
                    <td className="font-semibold">Net Pay</td>
                    <td className="text-right font-semibold text-[13px]">
                      {payslip.net.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Earnings & Deductions */}
          <section className="grid grid-cols-[1.2fr,1.2fr] gap-6 mb-8">
            {/* Earnings */}
            <div className="card border border-slate-200 rounded-md p-3">
              <h2 className="font-semibold text-[12px] mb-2">Earnings</h2>
              <table className="w-full text-[11px]">
                <tbody>
                  {earnings.map((e, idx) => (
                    <tr key={idx}>
                      <td className="py-0.5">{e.label}</td>
                      <td className="py-0.5 text-right">
                        {e.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {!earnings.length && (
                    <tr>
                      <td
                        colSpan={2}
                        className="py-0.5 text-slate-500 text-[11px]"
                      >
                        No earnings rows.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Deductions */}
            <div className="card border border-slate-200 rounded-md p-3">
              <h2 className="font-semibold text-[12px] mb-2">Deductions</h2>
              <table className="w-full text-[11px]">
                <tbody>
                  {deductions.map((d, idx) => (
                    <tr key={idx}>
                      <td className="py-0.5">{d.label}</td>
                      <td className="py-0.5 text-right">
                        {d.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {!deductions.length && (
                    <tr>
                      <td
                        colSpan={2}
                        className="py-0.5 text-slate-500 text-[11px]"
                      >
                        No deductions rows.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Signature Row */}
          {showSignatures && (
            <section className="payslip-signature-row mt-12 flex gap-10">
              <div className="sig-box flex-1 text-center text-[11px]">
                <div className="sig-line border-b border-slate-300 mb-1 h-10" />
                <div>Employee Signature</div>
              </div>
              <div className="sig-box flex-1 text-center text-[11px]">
                <div className="sig-line border-b border-slate-300 mb-1 h-10" />
                <div>HR Manager</div>
              </div>
              <div className="sig-box flex-1 text-center text-[11px]">
                <div className="sig-line border-b border-slate-300 mb-1 h-10" />
                <div>Authorized Signatory</div>
              </div>
            </section>
          )}

          {/* Optional QR placeholder */}
          {showQr && (
            <div className="mt-6 flex justify-end">
              <div
                style={{
                  width: 80,
                  height: 80,
                  border: "1px solid #e5e7eb",
                  fontSize: 9,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#6b7280",
                }}
              >
                QR CODE
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);

PayslipDocument.displayName = "PayslipDocument";

export default PayslipDocument;
