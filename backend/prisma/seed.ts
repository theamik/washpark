// backend/prisma/seed.ts
import { PrismaClient, Role, RoleScope, SubscriptionPlan } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('⏳ Seeding roles, plans & super admin...');

  // 1️⃣ Base roles (system roles)
  const rolesToSeed: { code: string; name: string; scope: RoleScope }[] = [
    { code: 'SUPER_ADMIN',      name: 'Super Administrator',  scope: RoleScope.GLOBAL },
    { code: 'ADMIN',            name: 'Platform Admin',       scope: RoleScope.GLOBAL },
    { code: 'COMPANY_ADMIN',    name: 'Company Admin',        scope: RoleScope.COMPANY },
    { code: 'BRANCH_ADMIN',     name: 'Branch Admin',         scope: RoleScope.BRANCH },
    { code: 'BRANCH_ACCOUNTS',  name: 'Branch Accounts',      scope: RoleScope.BRANCH },
  ];

  const seededRoles: Role[] = [];

  for (const role of rolesToSeed) {
    const r = await prisma.role.upsert({
      where: { code: role.code },
      update: {
        name: role.name,
        scope: role.scope,
        isSystem: true,          // base roles = system
      },
      create: {
        code: role.code,
        name: role.name,
        scope: role.scope,
        isSystem: true,
      },
    });

    console.log(`✅ Role seeded: ${r.code}`);
    seededRoles.push(r);
  }

  const superAdminRole = seededRoles.find((r) => r.code === 'SUPER_ADMIN');
  if (!superAdminRole) {
    throw new Error('SUPER_ADMIN role not found after seeding!');
  }

  // 2️⃣ Subscription plans (generic SaaS packages)
  const plansToSeed: {
    code: string;
    name: string;
    durationDays: number;
    pricePerPeriod: number;
    description?: string;
  }[] = [
    {
      code: 'BASIC_MONTHLY',
      name: 'Basic Monthly',
      durationDays: 30,
      pricePerPeriod: 1000,
      description: 'Small company, up to X employees',
    },
    {
      code: 'STANDARD_MONTHLY',
      name: 'Standard Monthly',
      durationDays: 30,
      pricePerPeriod: 2500,
      description: 'Medium company',
    },
    {
      code: 'PREMIUM_YEARLY',
      name: 'Premium Yearly',
      durationDays: 365,
      pricePerPeriod: 20000,
      description: 'Large company, yearly billing',
    },
  ];

  const seededPlans: SubscriptionPlan[] = [];

  for (const plan of plansToSeed) {
    const p = await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: {
        name: plan.name,
        durationDays: plan.durationDays,
        pricePerPeriod: plan.pricePerPeriod,
        description: plan.description,
        isActive: true,
      },
      create: {
        code: plan.code,
        name: plan.name,
        durationDays: plan.durationDays,
        pricePerPeriod: plan.pricePerPeriod,
        description: plan.description,
        isActive: true,
      },
    });

    console.log(`✅ Plan seeded: ${p.code}`);
    seededPlans.push(p);
  }

  // 3️⃣ Super admin user
  const email = 'admin@saas.local';
  const plainPassword = 'Admin123!'; // পরে change করবে

  const passwordHash = await bcrypt.hash(plainPassword, 10);

  const superAdminUser = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: 'System Super Admin',
      email,
      password: passwordHash,
      isActive: true,
    },
  });

  console.log('✅ Super admin user:', superAdminUser.email);

  // 4️⃣ SUPER_ADMIN assignment (GLOBAL)
  const existingAssignment = await prisma.userAssignment.findFirst({
    where: {
      userId: superAdminUser.id,
      roleId: superAdminRole.id,
      companyId: null,
      branchId: null,
    },
  });

  if (!existingAssignment) {
    await prisma.userAssignment.create({
      data: {
        userId: superAdminUser.id,
        roleId: superAdminRole.id,
        companyId: null,
        branchId: null,
      },
    });
    console.log('✅ Super admin assignment created');
  } else {
    console.log('ℹ️ Super admin assignment already exists');
  }

  console.log('🎉 Seeding completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
