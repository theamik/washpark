// src/user-assignments/user-assignments.service.ts
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AssignUserRoleDto } from './dto/assign-user-role.dto';
import { RoleScope } from '@prisma/client';

@Injectable()
export class UserAssignmentsService {
  constructor(private prisma: PrismaService) {}

  async assign(dto: AssignUserRoleDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
    });
    if (!user) throw new NotFoundException('User not found');

    const role = await this.prisma.role.findUnique({
      where: { code: dto.roleCode },
    });
    if (!role) throw new NotFoundException('Role not found');

    let companyId: number | null = dto.companyId ?? null;
    let branchId: number | null = dto.branchId ?? null;

    // Scope অনুযায়ী validation
    if (role.scope === RoleScope.GLOBAL) {
      // SUPER_ADMIN টাইপ role: company/branch null থাকতে হবে
      companyId = null;
      branchId = null;
    } else if (role.scope === RoleScope.COMPANY) {
      if (!companyId) {
        throw new BadRequestException('companyId is required for COMPANY scope roles');
      }
      // branch optional; branch দিলে অবশ্যই ওই company-রই হতে হবে
      if (branchId) {
        const branch = await this.prisma.branch.findFirst({
          where: { id: branchId, companyId },
        });
        if (!branch) {
          throw new BadRequestException('Branch does not belong to the given company');
        }
      }
    } else if (role.scope === RoleScope.BRANCH) {
      if (!companyId || !branchId) {
        throw new BadRequestException(
          'companyId and branchId are required for BRANCH scope roles',
        );
      }

      const branch = await this.prisma.branch.findFirst({
        where: { id: branchId, companyId },
      });
      if (!branch) {
        throw new BadRequestException('Branch does not belong to the given company');
      }
    }

    // if companyId is provided, ensure company exists
    if (companyId) {
      const company = await this.prisma.company.findUnique({
        where: { id: companyId },
      });
      if (!company) {
        throw new NotFoundException('Company not found');
      }
    }

    // Duplicate check (same user+role+company+branch)
    const existing = await this.prisma.userAssignment.findFirst({
      where: {
        userId: user.id,
        roleId: role.id,
        companyId: companyId ?? undefined,
        branchId: branchId ?? undefined,
      },
    });

    if (existing) {
      throw new BadRequestException('This assignment already exists');
    }

    const assignment = await this.prisma.userAssignment.create({
      data: {
        userId: user.id,
        roleId: role.id,
        companyId,
        branchId,
      },
      include: {
        role: true,
        company: true,
        branch: true,
      },
    });

    return {
      id: assignment.id,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      role: {
        code: assignment.role.code,
        name: assignment.role.name,
        scope: assignment.role.scope,
      },
      company: assignment.company
        ? {
            id: assignment.company.id,
            name: assignment.company.name,
            code: assignment.company.code,
          }
        : null,
      branch: assignment.branch
        ? {
            id: assignment.branch.id,
            name: assignment.branch.name,
            code: assignment.branch.code,
          }
        : null,
    };
  }

  async getAssignmentsForUser(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        assignments: {
          include: {
            role: true,
            company: true,
            branch: true,
          },
        },
      },
    });

    if (!user) throw new NotFoundException('User not found');

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      isActive: user.isActive,
      assignments: user.assignments.map((a) => ({
        id: a.id,
        role: {
          code: a.role.code,
          name: a.role.name,
          scope: a.role.scope,
        },
        company: a.company
          ? {
              id: a.company.id,
              name: a.company.name,
              code: a.company.code,
            }
          : null,
        branch: a.branch
          ? {
              id: a.branch.id,
              name: a.branch.name,
              code: a.branch.code,
            }
          : null,
      })),
    };
  }
}
