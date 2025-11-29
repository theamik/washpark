// src/companies/companies.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';
import * as fs from 'fs';
import { join } from 'path';

@Injectable()
export class CompaniesService {
  constructor(private prisma: PrismaService) {}

  // ---------- Company ----------

  async createCompany(dto: CreateCompanyDto) {
    return this.prisma.company.create({
      data: {
        name: dto.name,
        code: dto.code,
        title: dto.title,
        logoUrl: dto.logoUrl,
        address: dto.address,
        mobile: dto.mobile,
        phone: dto.phone,
        email: dto.email,
        website: dto.website,
      },
    });
  }

  async getCompanies() {
    return this.prisma.company.findMany({
      orderBy: { id: 'asc' },
    });
  }

  async getCompanyById(companyId: number) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    return company;
  }

 async updateCompany(companyId: number, dto: UpdateCompanyDto) {
  const company = await this.prisma.company.findUnique({
    where: { id: companyId },
  });

  if (!company) {
    throw new NotFoundException('Company not found');
  }

  const wantsActive   = dto.isActive ?? company.isActive;
  const willDeactivate = company.isActive && wantsActive === false;
  const willActivate   = !company.isActive && wantsActive === true;

  return this.prisma.$transaction(async (tx) => {
    // 1️⃣ যদি নতুন logo আসে → পুরানো file delete
    if (dto.logoUrl && company.logoUrl && dto.logoUrl !== company.logoUrl) {
      const oldPath = join(
        process.cwd(),
        'uploads',
        company.logoUrl.replace('/uploads/', ''),
      );
      try {
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
          console.log('🗑 Deleted old logo:', oldPath);
        }
      } catch (err) {
        console.error('⚠️ Failed to delete old logo:', err);
      }
    }

    // 2️⃣ Company নিজে আপডেট
    const updated = await tx.company.update({
      where: { id: companyId },
      data: {
        name: dto.name ?? company.name,
        code: dto.code ?? company.code,
        title: dto.title ?? company.title,
        logoUrl: dto.logoUrl ?? company.logoUrl,
        address: dto.address ?? company.address,
        mobile: dto.mobile ?? company.mobile,
        phone: dto.phone ?? company.phone,
        email: dto.email ?? company.email,
        website: dto.website ?? company.website,
        isActive: wantsActive,
      },
    });

    // 3️⃣ Cascade: কোম্পানি inactive/active হলে branches + users handle
    if (willDeactivate || willActivate) {
      const newActive = !willDeactivate; // false হলে deactivate, true হলে activate

      // সব branch update
      await tx.branch.updateMany({
        where: { companyId },
        data: { isActive: newActive },
      });

      // এই company বা এর branch-এ যারা assigned, সেই user id গুলা বের করি
      const userIdsRaw = await tx.userAssignment.findMany({
        where: {
          OR: [
            { companyId },
            { branch: { companyId } },
          ],
        },
        select: { userId: true },
        distinct: ['userId'],
      });

      const userIds = userIdsRaw.map((u) => u.userId);
      if (userIds.length > 0) {
        await tx.user.updateMany({
          where: { id: { in: userIds } },
          data: { isActive: newActive },
        });
      }
    }

    return updated;
  });
}
  // ---------- Branch ----------

  async createBranch(companyId: number, dto: CreateBranchDto) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const useCompany = dto.sameAsCompany === true;

    const address = useCompany ? company.address : dto.address;
    const mobile = useCompany ? company.mobile : dto.mobile;
    const phone = useCompany ? company.phone : dto.phone;
    const email = useCompany ? company.email : dto.email;
    const logoUrl = useCompany ? company.logoUrl : dto.logoUrl;

    return this.prisma.branch.create({
      data: {
        name: dto.name,
        code: dto.code,
        companyId: companyId,
        address,
        mobile,
        phone,
        email,
        logoUrl,
      },
    });
  }

  async getBranchesForCompany(companyId: number) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    return this.prisma.branch.findMany({
      where: { companyId },
      orderBy: { id: 'asc' },
    });
  }

  async getBranchById(companyId: number, branchId: number) {
    const branch = await this.prisma.branch.findFirst({
      where: { id: branchId, companyId },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return branch;
  }

  async updateBranch(
  companyId: number,
  branchId: number,
  dto: UpdateBranchDto,
) {
  const branch = await this.prisma.branch.findFirst({
    where: { id: branchId, companyId },
  });

  if (!branch) {
    throw new NotFoundException('Branch not found');
  }

  const wantsActive = dto.isActive ?? branch.isActive;
  const willDeactivate = branch.isActive && wantsActive === false;
  const willActivate = !branch.isActive && wantsActive === true;

  return this.prisma.$transaction(async (tx) => {
    // চাইলে এখানে branch logo change করলে পুরনো ফাইল delete করতে পারো
    if (dto.logoUrl && branch.logoUrl && dto.logoUrl !== branch.logoUrl) {
      const oldPath = join(
        process.cwd(),
        'uploads',
        branch.logoUrl.replace('/uploads/', ''),
      );
      try {
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
          console.log('🗑 Deleted old branch logo:', oldPath);
        }
      } catch (err) {
        console.error('⚠️ Failed to delete old branch logo:', err);
      }
    }

    // 1️⃣ Branch নিজে আপডেট
    const updated = await tx.branch.update({
      where: { id: branch.id },
      data: {
        name: dto.name ?? branch.name,
        code: dto.code ?? branch.code,
        address: dto.address ?? branch.address,
        mobile: dto.mobile ?? branch.mobile,
        phone: dto.phone ?? branch.phone,
        email: dto.email ?? branch.email,
        logoUrl: dto.logoUrl ?? branch.logoUrl,
        isActive: wantsActive,
      },
    });

    // 2️⃣ Cascade: branch inactive/active ⇒ এই branch-এর users inactive/active
    if (willDeactivate || willActivate) {
      const newActive = !willDeactivate;

      const userIdsRaw = await tx.userAssignment.findMany({
        where: { branchId: branch.id },
        select: { userId: true },
        distinct: ['userId'],
      });

      const userIds = userIdsRaw.map((u) => u.userId);
      if (userIds.length > 0) {
        await tx.user.updateMany({
          where: { id: { in: userIds } },
          data: { isActive: newActive },
        });
      }
    }

    return updated;
  });
}
}
