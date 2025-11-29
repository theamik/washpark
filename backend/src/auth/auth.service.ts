// src/auth/auth.service.ts
import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  
  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new BadRequestException('User is inactive');
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return user;
  }

  async login(dto: LoginDto) {
    const user = await this.validateUser(dto.email, dto.password);

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    // রেসপন্স একটু সুন্দর ফরম্যাটে পাঠাই
    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isActive: user.isActive,
      },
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

  async getMe(userId: number) {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException();
    }

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isActive: user.isActive,
      },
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
