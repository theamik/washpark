// src/subscriptions/admin-subscriptions.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
  Patch
} from '@nestjs/common';
import { SubscriptionsService } from './subscriptions.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SuperAdminGuard } from '../auth/super-admin.guard';

@Controller('admin/subscriptions')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class AdminSubscriptionsController {
  constructor(private readonly service: SubscriptionsService) {}

  // ---- Plans ----
  @Get('plans')
  getPlans() {
    return this.service.listPlans();
  }

  @Post('plans')
  createPlan(
    @Body()
    body: {
      code: string;
      name: string;
      description?: string;
      durationDays: number;
      pricePerPeriod: number;
    },
  ) {
    return this.service.createPlan(body);
  }
 @Put('plans/:id')
  updatePlan(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      name?: string;
      description?: string;
      durationDays?: number;
      pricePerPeriod?: number;
      isActive?: boolean;
    },
  ) {
    return this.service.updatePlan(id, body);
  }

  @Delete('plans/:id')
  deletePlan(@Param('id', ParseIntPipe) id: number) {
    return this.service.deletePlan(id);
  }
  // ---- Start subscription for a company ----
  @Post('companies/:companyId/start')
  startCompanySubscription(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Body()
    body: {
      planId: number;
      startDate?: string;
    },
  ) {
    // later: current user id from request
    const startDate = body.startDate ? new Date(body.startDate) : undefined;
    return this.service.startCompanySubscription({
      companyId,
      planId: body.planId,
      startDate,
    });
  }

  // ---- Ledger ----
  @Get('companies/:companyId/ledger')
  getCompanyLedger(@Param('companyId', ParseIntPipe) companyId: number) {
    return this.service.getCompanyLedger(companyId);
  }

  // ---- Payment ----
  @Post('companies/:companyId/invoices/:invoiceId/payments')
  addPayment(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Param('invoiceId', ParseIntPipe) invoiceId: number,
    @Body()
    body: {
      amount: number;
      method: 'CASH' | 'BANK' | 'MOBILE' | 'OTHER';
      reference?: string;
    },
  ) {
    return this.service.addPayment({
      companyId,
      invoiceId,
      amount: body.amount,
      method: body.method,
      reference: body.reference,
    });
  }

  // ---- Manual check for expiry (cron থেকেও call করতে পারো) ----
  @Post('check-expiry')
  checkExpiry(@Query('daysBefore') daysBefore?: string) {
    const d = daysBefore ? Number(daysBefore) : 7;
    return this.service.checkExpiringSubscriptions(d);
  }
  @Get('expiring')
  getExpiring(@Query('days') days?: string) {
    const d = days ? Number(days) : 7;
    return this.service.getExpiringList(d);
  }
  @Get('invoices/:id')
getInvoice(@Param('id', ParseIntPipe) id: number) {
  return this.service.getInvoiceById(id);
}
@Patch('invoices/:id/cancel')
cancelInvoice(@Param('id', ParseIntPipe) id: number) {
  return this.service.cancelInvoice(id);
}

@Get('dashboard-summary')
getSuperAdminDashboard() {
  return this.service.getSuperAdminDashboardSummary();
}

}
