// src/subscriptions/subscriptions.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionStatus, SubscriptionInvoiceStatus,  } from '@prisma/client';

@Injectable()
export class SubscriptionsService {
  constructor(private prisma: PrismaService) {}

  // ---------- Plans ----------
  listPlans() {
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { id: 'asc' },
    });
  }

  createPlan(dto: {
    code: string;
    name: string;
    description?: string;
    durationDays: number;
    pricePerPeriod: number;
  }) {
    return this.prisma.subscriptionPlan.create({ data: dto });
  }
 async updatePlan(
    id: number,
    dto: {
      name?: string;
      description?: string;
      durationDays?: number;
      pricePerPeriod?: number;
      isActive?: boolean;
    },
  ) {
    return this.prisma.subscriptionPlan.update({
      where: { id },
      data: dto,
    });
  }

  async deletePlan(id: number) {
    // hard delete না, soft delete: isActive=false
    return this.prisma.subscriptionPlan.update({
      where: { id },
      data: { isActive: false },
    });
  }
  // ---------- Company subscription ----------
  async startCompanySubscription(params: {
    companyId: number;
    planId: number;
    startDate?: Date;
    createdByUserId?: number;
  }) {
    const { companyId, planId, startDate, createdByUserId } = params;

    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { id: planId },
    });
    if (!plan) throw new NotFoundException('Plan not found');

    const start = startDate ?? new Date();
    const end = new Date(start);
    end.setDate(end.getDate() + plan.durationDays);

    // 1) subscription row
    const subscription = await this.prisma.companySubscription.create({
      data: {
        companyId,
        planId,
        startDate: start,
        endDate: end,
        status: SubscriptionStatus.ACTIVE,
        createdByUserId,
      },
    });

    // 2) invoice row (একটা period = এক invoice)
    const invoice = await this.prisma.subscriptionInvoice.create({
      data: {
        companyId,
        subscriptionId: subscription.id,
        periodStart: start,
        periodEnd: end,
        amount: plan.pricePerPeriod,
        // paid default 0, status DUE
      },
    });

    // 3) company status update
    await this.prisma.company.update({
      where: { id: companyId },
      data: { subscriptionStatus: SubscriptionStatus.ACTIVE },
    });

    return { subscription, invoice };
  }
async getExpiringList(daysBefore = 7) {
    const now = new Date();
    const soon = new Date();
    soon.setDate(soon.getDate() + daysBefore);

    return this.prisma.companySubscription.findMany({
      where: {
        status: SubscriptionStatus.ACTIVE,
        endDate: {
          gte: now,
          lte: soon,
        },
      },
      include: {
        company: true,
        plan: true,
      },
      orderBy: { endDate: 'asc' },
    });
  }
  // ---------- Take payment ----------
  async addPayment(params: {
    companyId: number;
    invoiceId: number;
    amount: number;
    method: 'CASH' | 'BANK' | 'MOBILE' | 'OTHER';
    reference?: string;
    createdByUserId?: number;
  }) {
    const { companyId, invoiceId, amount, method, reference, createdByUserId } =
      params;

    if (amount <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    const invoice = await this.prisma.subscriptionInvoice.findUnique({
      where: { id: invoiceId },
    });
    if (!invoice || invoice.companyId !== companyId) {
      throw new NotFoundException('Invoice not found');
    }

    const newPaid = invoice.paid + amount;
    let status: SubscriptionInvoiceStatus = 'PARTIAL';
    if (newPaid <= 0) status = 'DUE';
    else if (newPaid >= invoice.amount) status = 'PAID';

    // 1) payment row
    const payment = await this.prisma.subscriptionPayment.create({
      data: {
        companyId,
        invoiceId,
        amount,
        method,
        reference,
        createdByUserId,
      },
    });

    // 2) invoice update
    await this.prisma.subscriptionInvoice.update({
      where: { id: invoiceId },
      data: {
        paid: newPaid,
        status,
      },
    });

    return { payment, newPaid, status };
  }

  // ---------- Ledger summary ----------
  
 async getCompanyLedger(companyId: number) {
    const invoices = await this.prisma.subscriptionInvoice.findMany({
      where: { companyId },
      orderBy: { periodStart: 'desc' },
      include: {
        subscription: {
          include: { plan: true },      // 🔹 এখানে plan আসবে
        },
        payments: {
          orderBy: { paidAt: 'asc' },   // চাইলে সাজিয়ে রাখতে পারো
        },
      },
    });

    const totals = invoices.reduce(
      (acc, inv) => {
        acc.totalAmount += inv.amount;
        acc.totalPaid += inv.paid;
        acc.totalDue += inv.amount - inv.paid;
        return acc;
      },
      { totalAmount: 0, totalPaid: 0, totalDue: 0 },
    );

    return {
      companyId,
      totals,
      invoices, // 🔹 এখানে আর map করছি না, direct full invoice পাঠাচ্ছি
    };
  }
  // ---------- Expiry check (notifications) ----------
  async checkExpiringSubscriptions(daysBefore = 7) {
    const now = new Date();
    const soon = new Date();
    soon.setDate(soon.getDate() + daysBefore);

    // expire soon
    const expiring = await this.prisma.companySubscription.findMany({
      where: {
        status: SubscriptionStatus.ACTIVE,
        endDate: {
          gte: now,
          lte: soon,
        },
      },
      include: { company: true, plan: true },
    });

    for (const sub of expiring) {
      await this.prisma.notification.create({
        data: {
          companyId: sub.companyId,
          type: 'SUBSCRIPTION_EXPIRE_SOON',
          title: 'Subscription expiring soon',
          message: `Plan ${sub.plan.code} will expire on ${sub.endDate.toDateString()}`,
        },
      });
    }

    // already expired -> mark + notification
    const expired = await this.prisma.companySubscription.findMany({
      where: {
        status: SubscriptionStatus.ACTIVE,
        endDate: { lt: now },
      },
    });

    for (const sub of expired) {
      await this.prisma.$transaction([
        this.prisma.companySubscription.update({
          where: { id: sub.id },
          data: { status: SubscriptionStatus.EXPIRED },
        }),
        this.prisma.company.update({
          where: { id: sub.companyId },
          data: { subscriptionStatus: SubscriptionStatus.EXPIRED },
        }),
        this.prisma.notification.create({
          data: {
            companyId: sub.companyId,
            type: 'SUBSCRIPTION_EXPIRED',
            title: 'Subscription expired',
            message: 'Your subscription has expired. Please renew.',
          },
        }),
      ]);
    }

    return { expiringCount: expiring.length, expiredCount: expired.length };
  }
  async getInvoiceById(id: number) {
  return this.prisma.subscriptionInvoice.findUnique({
    where: { id },
    include: {
      company: true,
      subscription: {
        include: { plan: true },
      },
      payments: {
        include: {
          createdBy: true,
        },
        orderBy: { paidAt: 'asc' },
      },
    },
  });
}
async cancelInvoice(id: number) {
  const invoice = await this.prisma.subscriptionInvoice.findUnique({
    where: { id },
  });
  if (!invoice) throw new NotFoundException('Invoice not found');

  // Already paid হলে cancel করা যাবে না
  if (invoice.paid > 0) {
    throw new BadRequestException('Cannot cancel invoice with payments');
  }

  // Cancel
  return this.prisma.subscriptionInvoice.update({
    where: { id },
    data: { status: 'CANCELLED' },
  });
}
  // ---------- Super Admin Dashboard Summary ----------
  // ---------- Super Admin Dashboard Summary ----------
async getSuperAdminDashboardSummary(daysBefore = 7) {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const soon = new Date();
  soon.setDate(soon.getDate() + daysBefore);

  const [
    totalCompanies,
    activeCompanies,
    totalBranches,
    totalUsers,
    companySubStatus,
    activeSubs,
    expiringSoonCount,
    invoicesThisMonthAgg,
    outstandingAgg,
    planAgg,
    plans,
    recentPayments,
    outstandingByCompany,
    companiesForDue,
    statusDistributionFromInvoice,
    revenueByMonthRaw,
  ] = await this.prisma.$transaction([
    this.prisma.company.count(),
    this.prisma.company.count({ where: { isActive: true } }),
    this.prisma.branch.count(),
    this.prisma.user.count(),

    this.prisma.company.groupBy({
      by: ['subscriptionStatus'],
      _count: { _all: true },
      orderBy: { subscriptionStatus: 'asc' },
    }),

    this.prisma.companySubscription.count({
      where: { status: SubscriptionStatus.ACTIVE },
    }),

    this.prisma.companySubscription.count({
      where: {
        status: SubscriptionStatus.ACTIVE,
        endDate: {
          gte: now,
          lte: soon,
        },
      },
    }),

    this.prisma.subscriptionInvoice.aggregate({
      where: {
        createdAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
    }),

    this.prisma.subscriptionInvoice.aggregate({
      where: {
        status: {
          in: [SubscriptionInvoiceStatus.DUE, SubscriptionInvoiceStatus.PARTIAL],
        },
      },
      _sum: {
        amount: true,
        paid: true,
      },
    }),

    this.prisma.companySubscription.groupBy({
      by: ['planId'],
      where: {
        status: SubscriptionStatus.ACTIVE,
      },
      _count: { _all: true },
      orderBy: { planId: 'asc' },
    }),

    this.prisma.subscriptionPlan.findMany(),

    this.prisma.subscriptionPayment.findMany({
      orderBy: { paidAt: 'desc' },
      take: 10,
      include: {
        company: true,
        createdBy: true,
      },
    }),

    this.prisma.subscriptionInvoice.groupBy({
      by: ['companyId'],
      _sum: {
        amount: true,
        paid: true,
      },
      orderBy: { companyId: 'asc' },
    }),

    this.prisma.company.findMany(),

    this.prisma.subscriptionInvoice.groupBy({
      by: ['status'],
      _count: { _all: true },
      orderBy: { status: 'asc' },
    }),

    this.prisma.subscriptionPayment.groupBy({
      by: ['paidAt'],
      _sum: { amount: true },
      orderBy: { paidAt: 'asc' },
    }),
  ]);

  const totalBilledThisMonth = invoicesThisMonthAgg._sum?.amount ?? 0;
  const totalOutstandingAmount =
    (outstandingAgg._sum?.amount ?? 0) -
    (outstandingAgg._sum?.paid ?? 0);

  const subscriptionStatusDistribution = companySubStatus.map((row) => {
    const count = (row._count as any)?._all ?? 0;
    return {
      status: row.subscriptionStatus,
      count,
    };
  });

  const planDistribution = planAgg.map((row) => {
    const plan = plans.find((p) => p.id === row.planId);
    const count = (row._count as any)?._all ?? 0;
    return {
      planId: row.planId,
      planName: plan?.name ?? 'Unknown plan',
      count,
    };
  });

  const topOverdue = outstandingByCompany
    .map((row) => {
      const total = row._sum?.amount ?? 0;
      const paid = row._sum?.paid ?? 0;
      const due = total - paid;
      const company = companiesForDue.find((c) => c.id === row.companyId);
      return {
        companyId: row.companyId,
        companyName: company?.name ?? 'Unknown',
        companyCode: company?.code ?? '',
        subscriptionStatus: company?.subscriptionStatus ?? null,
        totalBilled: total,
        totalPaid: paid,
        totalDue: due,
      };
    })
    .filter((c) => c.totalDue > 0)
    .sort((a, b) => b.totalDue - a.totalDue)
    .slice(0, 5);

  const invoiceStatusDistribution = statusDistributionFromInvoice.map((row) => {
    const count = (row._count as any)?._all ?? 0;
    return {
      status: row.status,
      count,
    };
  });

  const revenueByMonthMap = new Map<string, number>();
  for (const row of revenueByMonthRaw) {
    const paidAt: Date = row.paidAt as any;
    const key = `${paidAt.getFullYear()}-${String(
      paidAt.getMonth() + 1,
    ).padStart(2, '0')}`;
    const prev = revenueByMonthMap.get(key) ?? 0;
    const sumAmount = row._sum?.amount ?? 0;
    revenueByMonthMap.set(key, prev + sumAmount);
  }

  const revenueByMonth = Array.from(revenueByMonthMap.entries())
    .map(([month, amount]) => ({ month, amount }))
    .sort((a, b) => (a.month < b.month ? -1 : 1))
    .slice(-6);

  return {
    kpis: {
      totalCompanies,
      activeCompanies,
      totalBranches,
      totalUsers,
      activeSubscriptions: activeSubs,
      expiringSoonCount,
      totalBilledThisMonth,
      totalOutstanding: totalOutstandingAmount,
    },
    subscriptionStatusDistribution,
    invoiceStatusDistribution,
    planDistribution,
    revenueByMonth,
    recentPayments: recentPayments.map((p) => ({
      id: p.id,
      companyName: p.company.name,
      amount: p.amount,
      method: p.method,
      paidAt: p.paidAt,
      createdByName: p.createdBy?.name ?? null,
    })),
    topOverdue,
  };
}

}
