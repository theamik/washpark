// src/user-assignments/user-assignments.module.ts
import { Module } from '@nestjs/common';
import { UserAssignmentsService } from './user-assignments.service';
import { UserAssignmentsController } from './user-assignments.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [UserAssignmentsService],
  controllers: [UserAssignmentsController],
})
export class UserAssignmentsModule {}
