// backend/src/app.module.ts
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { CompaniesModule } from './companies/companies.module';
import { UserAssignmentsModule } from './user-assignments/user-assignments.module';
import { FilesModule } from './files/files.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';

@Module({
  imports: [PrismaModule, UsersModule, AuthModule, CompaniesModule,    UserAssignmentsModule,FilesModule,SubscriptionsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
