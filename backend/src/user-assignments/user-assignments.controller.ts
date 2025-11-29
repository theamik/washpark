// src/user-assignments/user-assignments.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserAssignmentsService } from './user-assignments.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SuperAdminGuard } from '../auth/super-admin.guard';
import { AssignUserRoleDto } from './dto/assign-user-role.dto';

@Controller('admin/user-assignments')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class UserAssignmentsController {
  constructor(private readonly service: UserAssignmentsService) {}

  // POST /admin/user-assignments
  @Post()
  async assign(@Body() dto: AssignUserRoleDto) {
    return this.service.assign(dto);
  }

  // GET /admin/user-assignments/user/:userId
  @Get('user/:userId')
  async getForUser(@Param('userId', ParseIntPipe) userId: number) {
    return this.service.getAssignmentsForUser(userId);
  }
}
