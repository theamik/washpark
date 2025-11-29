// src/subscriptions/subscriptions.module.ts
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { SubscriptionsService } from './subscriptions.service';
import { AdminSubscriptionsController } from './admin-subscriptions.controller';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [AdminSubscriptionsController],
  providers: [SubscriptionsService],
})
export class SubscriptionsModule {}
