// src/users/users.service.ts
import { Injectable, NotFoundException ,BadRequestException} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Prisma, RoleScope } from '@prisma/client';
type AdminSaveUserDto = {
  name?: string;
  email?: string;
  password?: string;          // optional on update
  isActive?: boolean;
  companyId?: number | null;  // null = global
  branchId?: number | null;   // null = company/global
  roleId?: number;            // required on create, optional on update
};

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // ----- for auth -----
  findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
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
  }

  findById(id: number) {
    return this.prisma.user.findUnique({
      where: { id },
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
  }

  // ----- admin: users -----

  async createUser(dto: CreateUserDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        password: passwordHash,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async getUsers() {
    return this.prisma.user.findMany({
      orderBy: { id: 'asc' },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        // চাইলে ছোট summary assignments যোগ করতে পারো
      },
    });
  }

  async getUserByIdSimple(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateUser(id: number, dto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) throw new NotFoundException('User not found');

    let passwordHash: string | undefined;
    if (dto.password) {
      passwordHash = await bcrypt.hash(dto.password, 10);
    }

    return this.prisma.user.update({
      where: { id },
      data: {
        name: dto.name ?? user.name,
        email: dto.email ?? user.email,
        isActive: dto.isActive ?? user.isActive,
        password: passwordHash ?? user.password,
      },
    });
  }

  async getUserWithAssignments(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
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
    return user;
  }

  // ----- roles list (for dropdown) -----

  async getRoles() {
    return this.prisma.role.findMany({
      orderBy: { id: 'asc' },
    });
  }


    // 🔹 helper: validate role + scope অনুযায়ী company / branch ঠিক আছে কিনা
  private async resolveAssignmentForRole(
    dto: AdminSaveUserDto,
  ): Promise<{ companyId: number | null; branchId: number | null; roleId: number }> {
    if (!dto.roleId) {
      throw new NotFoundException('Role is required');
    }

    const role = await this.prisma.role.findUnique({
      where: { id: dto.roleId },
    });
    if (!role) throw new NotFoundException('Role not found');

    let companyId: number | null = dto.companyId ?? null;
    let branchId: number | null = dto.branchId ?? null;

    if (role.scope === RoleScope.GLOBAL) {
      companyId = null;
      branchId = null;
    } else if (role.scope === RoleScope.COMPANY) {
      if (!companyId) {
        throw new NotFoundException('Company is required for company-level role');
      }
      branchId = null;
    } else if (role.scope === RoleScope.BRANCH) {
      if (!branchId) {
        throw new NotFoundException('Branch is required for branch-level role');
      }
      // branch থেকে company নিশ্চিত করি
      const branch = await this.prisma.branch.findUnique({
        where: { id: branchId },
      });
      if (!branch) throw new NotFoundException('Branch not found');
      companyId = branch.companyId;
    }

    return { companyId, branchId, roleId: role.id };
  }

  // 👉 Admin: create user + ১টা primary assignment
  async adminCreateUser(dto: AdminSaveUserDto) {
    if (!dto.name || !dto.email) {
      throw new NotFoundException('Name & email are required');
    }

    const rawPassword =
      dto.password && dto.password.trim()
        ? dto.password.trim()
        : process.env.DEFAULT_USER_PASSWORD || 'mariyam';

    const passwordHash = await bcrypt.hash(rawPassword, 10);

    const { companyId, branchId, roleId } = await this.resolveAssignmentForRole(
      dto,
    );

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        password: passwordHash,
        isActive: dto.isActive ?? true,
        assignments: {
          create: {
            roleId,
            companyId,
            branchId,
          },
        },
      },
      include: {
        assignments: {
          include: { role: true, company: true, branch: true },
        },
      },
    });

    return user;
  }

  // 👉 Admin: update user basic info + তার primary assignment
  async adminUpdateUserFull(userId: number, dto: AdminSaveUserDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { assignments: true },
    });

    if (!user) throw new NotFoundException('User not found');

    let passwordHash: string | undefined;
    if (dto.password && dto.password.trim()) {
      passwordHash = await bcrypt.hash(dto.password.trim(), 10);
    }

    // ১) user table update
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name ?? user.name,
        email: dto.email ?? user.email,
        isActive: dto.isActive ?? user.isActive,
        password: passwordHash ?? user.password,
      },
      include: { assignments: true },
    });

    // ২) assignment update করব কি না?
    const shouldUpdateAssignment =
      dto.roleId !== undefined ||
      dto.companyId !== undefined ||
      dto.branchId !== undefined;

    if (!shouldUpdateAssignment) {
      // শুধু status toggle / basic edit হলে এখানেই শেষ
      return updatedUser;
    }

    const { companyId, branchId, roleId } = await this.resolveAssignmentForRole(
      dto,
    );

    // primary assignment = প্রথমটা
    const primary = updatedUser.assignments[0];

    if (primary) {
      await this.prisma.userAssignment.update({
        where: { id: primary.id },
        data: { companyId, branchId, roleId },
      });
    } else {
      await this.prisma.userAssignment.create({
        data: {
          userId: userId,
          companyId,
          branchId,
          roleId,
        },
      });
    }

    return this.getUserWithAssignments(userId);
  }

  // ---------- তুমি আগের যেগুলো add করেছো সেগুলো নিচে রাখো ----------

  async adminListUsers(params?: {
    companyId?: number;
    branchId?: number;
    status?: 'all' | 'active' | 'inactive';
  }) {
    const { companyId, branchId, status = 'all' } = params || {};

    const where: Prisma.UserWhereInput = {};

    if (status === 'active') where.isActive = true;
    if (status === 'inactive') where.isActive = false;

    if (companyId) {
      where.assignments = {
        some: {
          companyId,
        },
      };
    }

    if (branchId) {
      where.assignments = {
        some: {
          branchId,
        },
      };
    }

    const users = await this.prisma.user.findMany({
      where,
      orderBy: { id: 'asc' },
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

    return users.map((u) => {
      const primary =
        u.assignments.find((a) => a.branchId != null) ||
        u.assignments.find((a) => a.companyId != null) ||
        u.assignments[0];

      const roles = u.assignments.map((a) => a.role.code);

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        isActive: u.isActive,
        roles,
        companyId: primary?.companyId ?? null,
        companyName: primary?.company?.name ?? null,
        branchId: primary?.branchId ?? null,
        branchName: primary?.branch?.name ?? null,
      };
    });
  }

  // এইটা এখন full update handle করবে
  async adminUpdateUser(
    userId: number,
    dto: AdminSaveUserDto,
  ) {
    return this.adminUpdateUserFull(userId, dto);
  }

  async adminResetPassword(userId: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const defaultPassword =
      process.env.DEFAULT_USER_PASSWORD || 'mariyam';

    const hashed = await bcrypt.hash(defaultPassword, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashed },
    });

    return {
      success: true,
      message: 'Password reset to default.',
    };
  }
    async adminListUserAssignments(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        assignments: {
          include: { role: true, company: true, branch: true },
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!user) throw new NotFoundException('User not found');

    return user.assignments.map((a) => ({
      id: a.id,
      role: {
        id: a.role.id,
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
    }));
  }

  // 2) নতুন assignment add
  async adminAddUserAssignment(
    userId: number,
    dto: { companyId?: number | null; branchId?: number | null; roleId: number },
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { assignments: true },
    });
    if (!user) throw new NotFoundException('User not found');

    // role.scope অনুযায়ী company / branch ঠিক আছে কিনা resolve করি
    const { companyId, branchId, roleId } = await this.resolveAssignmentForRole(
      dto,
    );

    // duplicate assignment check
    const existing = await this.prisma.userAssignment.findFirst({
      where: {
        userId,
        roleId,
        companyId,
        branchId,
      },
    });
    if (existing) {
      throw new BadRequestException('This assignment already exists for user.');
    }

    const assignment = await this.prisma.userAssignment.create({
      data: {
        userId,
        roleId,
        companyId,
        branchId,
      },
      include: { role: true, company: true, branch: true },
    });

    return {
      id: assignment.id,
      role: {
        id: assignment.role.id,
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

  // 3) assignment delete
  async adminDeleteUserAssignment(userId: number, assignmentId: number) {
    const assignment = await this.prisma.userAssignment.findUnique({
      where: { id: assignmentId },
    });

    if (!assignment || assignment.userId !== userId) {
      throw new NotFoundException('Assignment not found for this user.');
    }

    // চাইলে এখানে extra guard দিতে পারো:
    // super-admin এর শেষ SUPER_ADMIN assignment delete করা যাবে না ইত্যাদি।

    await this.prisma.userAssignment.delete({
      where: { id: assignmentId },
    });

    return { success: true };
  }
}
