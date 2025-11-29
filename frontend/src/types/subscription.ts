// src/types/subscription.ts
export type SubscriptionStatus = "ACTIVE" | "EXPIRED" | "CANCELLED";
export type SubscriptionInvoiceStatus = "DUE" | "PARTIAL" | "PAID" | "CANCELLED";
export type PaymentMethod = "CASH" | "BANK" | "MOBILE" | "OTHER";

export type SubscriptionPlan = {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  durationDays: number;
  pricePerPeriod: number;
  isActive: boolean;
};

export type SubscriptionPayment = {
  id: number;
  amount: number;
  method: PaymentMethod;
  reference?: string | null;
  paidAt: string;
};

export type SubscriptionInvoice = {
  id: number;
  companyId: number;
  subscriptionId: number | null;
  periodStart: string;
  periodEnd: string;
  amount: number;
  paid: number;
  status: SubscriptionInvoiceStatus;
  note?: string | null;
  createdAt: string;
  subscription?: {
    id: number;
    plan: SubscriptionPlan;
  } | null;
  payments: SubscriptionPayment[];
};

export type CompanyLedgerResponse = {
  companyId: number;
  totals: {
    totalAmount: number;
    totalPaid: number;
    totalDue: number;
  };
  invoices: SubscriptionInvoice[];
};

export type ExpiringSubscription = {
  id: number;
  companyId: number;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  company: {
    id: number;
    name: string;
    code: string;
  };
  plan: SubscriptionPlan;
};

export type SuperAdminDashboardSummary = {
  kpis: {
    totalCompanies: number;
    activeCompanies: number;
    totalBranches: number;
    totalUsers: number;
    activeSubscriptions: number;
    expiringSoonCount: number;
    totalBilledInPeriod: number;
    totalOutstanding: number;
  };
  subscriptionStatusDistribution: {
    status: SubscriptionStatus;
    count: number;
  }[];
  invoiceStatusDistribution: {
    status: SubscriptionInvoiceStatus;
    count: number;
  }[];
  planDistribution: {
    planId: number;
    planName: string;
    count: number;
  }[];
  revenueByMonth: {
    month: string;
    amount: number;
  }[];
  recentPayments: {
    id: number;
    companyName: string;
    amount: number;
    method: PaymentMethod;
    paidAt: string;
    createdByName: string | null;
  }[];
  topOverdue: {
    companyId: number;
    companyName: string;
    companyCode: string;
    subscriptionStatus: SubscriptionStatus | null;
    totalBilled: number;
    totalPaid: number;
    totalDue: number;
  }[];
};
