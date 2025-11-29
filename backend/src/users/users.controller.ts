// src/users/users.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SuperAdminGuard } from '../auth/super-admin.guard';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, SuperAdminGuard) // সব route super admin only
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // GET /admin/roles
  @Get('roles')
  async getRoles() {
    return this.usersService.getRoles();
  }
}
