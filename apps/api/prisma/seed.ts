import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function daysFromNow(days: number, hourUtc = 18): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
}

async function main() {
  const userPasswordHash = await bcrypt.hash('DemoUser123!', 10);
  const adminPasswordHash = await bcrypt.hash('DemoAdmin123!', 10);

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@tickii.local' },
    update: { name: 'Demo Attendee', passwordHash: userPasswordHash, role: 'USER' },
    create: {
      name: 'Demo Attendee',
      email: 'demo@tickii.local',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@tickii.local' },
    update: { name: 'Demo Admin', passwordHash: adminPasswordHash, role: 'ADMIN' },
    create: {
      name: 'Demo Admin',
      email: 'admin@tickii.local',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const sampleEvents = [
    {
      eventCode: 'JAZZ-2027',
      name: 'Midnight Jazz Collective',
      venue: 'Blue Note Pavilion',
      category: 'Music',
      startsAt: daysFromNow(5, 20),
      ticketPrice: new Prisma.Decimal('49.99'),
      totalSeats: 120,
      availableSeats: 42,
    },
    {
      eventCode: 'TSCONF-2027',
      name: 'TypeScript & Systems Summit',
      venue: 'Grand Metro Convention Hall',
      category: 'Conference',
      startsAt: daysFromNow(12, 9),
      ticketPrice: new Prisma.Decimal('149.00'),
      totalSeats: 300,
      availableSeats: 185,
    },
    {
      eventCode: 'TDD-LAB-01',
      name: 'Hands-On TDD Workshop',
      venue: 'Foundry Innovation Studio',
      category: 'Workshop',
      startsAt: daysFromNow(18, 14),
      ticketPrice: new Prisma.Decimal('29.50'),
      totalSeats: 40,
      availableSeats: 16,
    },
    {
      eventCode: 'SYMP-SOLD',
      name: 'Winter Philharmonic Gala',
      venue: 'Royal Opera Theater',
      category: 'Theater',
      startsAt: daysFromNow(22, 19),
      ticketPrice: new Prisma.Decimal('85.00'),
      totalSeats: 80,
      availableSeats: 0,
    },
  ];

  const createdEvents = [];
  for (const evt of sampleEvents) {
    const record = await prisma.event.upsert({
      where: { eventCode: evt.eventCode },
      update: { ...evt, deletedAt: null },
      create: evt,
    });
    createdEvents.push(record);
  }

  const existingBookings = await prisma.booking.count({ where: { userId: demoUser.id } });
  if (existingBookings === 0 && createdEvents[0] && createdEvents[2]) {
    await prisma.booking.createMany({
      data: [
        {
          userId: demoUser.id,
          eventId: createdEvents[0].id,
          ticketCount: 2,
          unitPrice: createdEvents[0].ticketPrice,
          totalPrice: createdEvents[0].ticketPrice.mul(2),
          status: 'CONFIRMED',
        },
        {
          userId: demoUser.id,
          eventId: createdEvents[2].id,
          ticketCount: 1,
          unitPrice: createdEvents[2].ticketPrice,
          totalPrice: createdEvents[2].ticketPrice,
          status: 'CANCELLED',
          cancelledAt: new Date(),
        },
      ],
    });
  }

  console.log('Seeded demo users (demo@tickii.local, admin@tickii.local) and 4 upcoming events.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
