// src/users/admin-users.controller.ts
import {
  Controller,
  Get,
  Query,
  UseGuards,
  Put,
  Param,
  ParseIntPipe,
  Body,
  Post,
    Delete, 
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SuperAdminGuard } from '../auth/super-admin.guard';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class AdminUsersController {
  constructor(private readonly usersService: UsersService) {}

  // list
  @Get()
  async listUsers(
    @Query('companyId') companyId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: 'all' | 'active' | 'inactive',
  ) {
    const cId = companyId ? Number(companyId) : undefined;
    const bId = branchId ? Number(branchId) : undefined;

    return this.usersService.adminListUsers({
      companyId: cId,
      branchId: bId,
      status: status ?? 'all',
    });
  }

  // 👉 single user detail (edit form এর জন্য)
  @Get(':id')
  async getOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getUserWithAssignments(id);
  }

  // 👉 create user + assignment
  @Post()
  async createUser(
    @Body()
    body: {
      name: string;
      email: string;
      password?: string;
      isActive?: boolean;
      companyId?: number | null;
      branchId?: number | null;
      roleId: number;
    },
  ) {
    return this.usersService.adminCreateUser(body);
  }

  // 👉 full update (name/email/isActive/password + assignment)
  @Put(':id')
  async updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      name?: string;
      email?: string;
      password?: string;
      isActive?: boolean;
      companyId?: number | null;
      branchId?: number | null;
      roleId?: number;
    },
  ) {
    return this.usersService.adminUpdateUser(id, body);
  }
 @Get(':id/assignments')
  async listAssignments(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.adminListUserAssignments(id);
  }

  // ➕ নতুন assignment add
  @Post(':id/assignments')
  async addAssignment(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      companyId?: number | null;
      branchId?: number | null;
      roleId: number;
    },
  ) {
    return this.usersService.adminAddUserAssignment(id, body);
  }

  // 🗑 নির্দিষ্ট assignment delete
  @Delete(':id/assignments/:assignmentId')
  async deleteAssignment(
    @Param('id', ParseIntPipe) id: number,
    @Param('assignmentId', ParseIntPipe) assignmentId: number,
  ) {
    return this.usersService.adminDeleteUserAssignment(id, assignmentId);
  }
  // reset password একই থাকবে
  @Post(':id/reset-password')
  async resetPassword(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.adminResetPassword(id);
  }
}
