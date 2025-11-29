// src/auth/super-admin.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = req.user;

    if (!user || !user.userId) {
      throw new ForbiddenException('Not authenticated');
    }

    const assignment = await this.prisma.userAssignment.findFirst({
      where: {
        userId: user.userId,
        role: {
          code: 'SUPER_ADMIN',
        },
        companyId: null,
        branchId: null,
      },
      include: {
        role: true,
      },
    });

    if (!assignment) {
      throw new ForbiddenException('Super admin access required');
    }

    // সব ঠিক থাকলে allow
    return true;
  }
}
