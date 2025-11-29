// src/users/users.module.ts
import { Module, forwardRef } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaModule } from '../prisma/prisma.module';
import { UsersController } from './users.controller';
import { AuthModule } from '../auth/auth.module';
import { AdminUsersController } from './admin-users.controller';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => AuthModule),   // 👈 এখানে
  ],
  providers: [UsersService],
  controllers: [UsersController,AdminUsersController],
  exports: [UsersService],
})
export class UsersModule {}
