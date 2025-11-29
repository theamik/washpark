import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,              // 👈 add
  UseGuards,
} from '@nestjs/common';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateCompanyDto } from './dto/update-company.dto'; // 👈 add
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SuperAdminGuard } from '../auth/super-admin.guard';
import { UpdateBranchDto } from './dto/update-branch.dto';

@Controller('admin/companies')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Post()
  async createCompany(@Body() dto: CreateCompanyDto) {
    return this.companiesService.createCompany(dto);
  }

  @Get()
  async getCompanies() {
    return this.companiesService.getCompanies();
  }

    @Get(':id')
  getCompanyById(@Param('id', ParseIntPipe) id: number) {
    return this.companiesService.getCompanyById(id);
  }
  // 🔁 Update company (name/title/logo/isActive etc.)
  @Put(':companyId')
  async updateCompany(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Body() dto: UpdateCompanyDto,
  ) {
    return this.companiesService.updateCompany(companyId, dto);
  }

  @Post(':companyId/branches')
  async createBranch(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Body() dto: CreateBranchDto,
  ) {
    return this.companiesService.createBranch(companyId, dto);
  }

  @Get(':companyId/branches')
  async getBranches(
    @Param('companyId', ParseIntPipe) companyId: number,
  ) {
    return this.companiesService.getBranchesForCompany(companyId);
  }

    // 🔁 Branch update + cascade
  @Put(':companyId/branches/:branchId')
  async updateBranch(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Param('branchId', ParseIntPipe) branchId: number,
    @Body() dto: UpdateBranchDto,
  ) {
    return this.companiesService.updateBranch(companyId, branchId, dto);
  }
}
