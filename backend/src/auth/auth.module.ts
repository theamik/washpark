// src/auth/auth.module.ts
import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { JwtStrategy } from './jwt.strategy';
import { SuperAdminGuard } from './super-admin.guard';
import { PrismaModule } from '../prisma/prisma.module';

const jwtExpiresIn =
  process.env.JWT_EXPIRES_IN !== undefined
    ? Number(process.env.JWT_EXPIRES_IN)
    : 60 * 60 * 24 * 3;

@Module({
  imports: [
    forwardRef(() => UsersModule),   // 👈 এখানে
    PassportModule,
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev-please-change',
      signOptions: { expiresIn: jwtExpiresIn },
    }),
  ],
  providers: [AuthService, JwtStrategy, SuperAdminGuard],
  controllers: [AuthController],
  exports: [SuperAdminGuard, AuthService],
})
export class AuthModule {}
