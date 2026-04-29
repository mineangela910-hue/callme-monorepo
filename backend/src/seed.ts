import bcrypt from 'bcryptjs';
import { prisma } from './shared/prisma';
import { logger } from './utils/logger';

async function seed() {
  logger.info('Seeding database...');

  const passwordHash = await bcrypt.hash('admin123456', 12);

  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-company' },
    update: {},
    create: {
      name: 'Demo Company',
      slug: 'demo-company',
      email: 'admin@demo.com',
      plan: 'PRO',
      maxAgents: 50,
    },
  });

  const admin = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: 'admin@demo.com' } },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'admin@demo.com',
      passwordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
    },
  });

  const supervisor = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: 'supervisor@demo.com' } },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'supervisor@demo.com',
      passwordHash,
      firstName: 'Sarah',
      lastName: 'Martin',
      role: 'SUPERVISOR',
      extension: '1001',
    },
  });

  const agents = [];
  const agentData = [
    { firstName: 'Marc', lastName: 'Dupont', extension: '2001' },
    { firstName: 'Sophie', lastName: 'Bernard', extension: '2002' },
    { firstName: 'Lucas', lastName: 'Petit', extension: '2003' },
    { firstName: 'Emma', lastName: 'Robert', extension: '2004' },
    { firstName: 'Thomas', lastName: 'Richard', extension: '2005' },
  ];

  for (const data of agentData) {
    const agent = await prisma.user.upsert({
      where: {
        tenantId_email: {
          tenantId: tenant.id,
          email: `${data.firstName.toLowerCase()}@demo.com`,
        },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        email: `${data.firstName.toLowerCase()}@demo.com`,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        role: 'AGENT',
        extension: data.extension,
      },
    });
    agents.push(agent);
  }

  const campaign = await prisma.campaign.upsert({
    where: { id: 'seed-campaign-1' },
    update: {},
    create: {
      id: 'seed-campaign-1',
      tenantId: tenant.id,
      name: 'Campagne Prospection Q2 2026',
      description: 'Campagne de prospection pour les nouveaux produits.',
      type: 'PROGRESSIVE',
      status: 'ACTIVE',
      maxConcurrent: 3,
      callsPerAgent: 2,
    },
  });

  const sampleLeads = [
    { firstName: 'Jean', lastName: 'Martin', phone: '+33612345678', email: 'jean.martin@example.com', company: 'Tech Corp' },
    { firstName: 'Marie', lastName: 'Durand', phone: '+33623456789', email: 'marie.durand@example.com', company: 'Innovation SA' },
    { firstName: 'Pierre', lastName: 'Leblanc', phone: '+33634567890', email: 'pierre.leblanc@example.com', company: 'Digital Solutions' },
    { firstName: 'Claire', lastName: 'Moreau', phone: '+33645678901', email: 'claire.moreau@example.com', company: 'Media Group' },
    { firstName: 'Antoine', lastName: 'Simon', phone: '+33656789012', email: 'antoine.simon@example.com', company: 'Finance Plus' },
    { firstName: 'Julie', lastName: 'Laurent', phone: '+33667890123', email: 'julie.laurent@example.com', company: 'Retail Express' },
    { firstName: 'Nicolas', lastName: 'Michel', phone: '+33678901234', email: 'nicolas.michel@example.com', company: 'Auto Services' },
    { firstName: 'Camille', lastName: 'Garcia', phone: '+33689012345', email: 'camille.garcia@example.com', company: 'Health Pro' },
  ];

  for (const leadData of sampleLeads) {
    await prisma.lead.upsert({
      where: {
        id: `seed-lead-${leadData.phone}`,
      },
      update: {},
      create: {
        id: `seed-lead-${leadData.phone}`,
        tenantId: tenant.id,
        ...leadData,
        source: 'CAMPAIGN',
        status: 'NEW',
        score: Math.floor(Math.random() * 80) + 20,
      },
    });
  }

  logger.info({
    tenant: tenant.name,
    admin: admin.email,
    supervisor: supervisor.email,
    agents: agents.length,
    campaign: campaign.name,
    leads: sampleLeads.length,
  }, 'Seed completed');
}

seed()
  .catch((err) => {
    logger.error(err, 'Seed failed');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
