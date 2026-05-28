require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@haqms.com' },
    update: { name: 'System Admin', role: 'ADMIN', password: passwordHash },
    create: {
      email: 'admin@haqms.com',
      password: passwordHash,
      name: 'System Admin',
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'reception1@haqms.com' },
    update: { name: 'Reception One', role: 'RECEPTIONIST', password: passwordHash },
    create: {
      email: 'reception1@haqms.com',
      password: passwordHash,
      name: 'Reception One',
      role: 'RECEPTIONIST',
    },
  });

  const doctorUser = await prisma.user.upsert({
    where: { email: 'doctor1@haqms.com' },
    update: { name: 'Dr. House', role: 'DOCTOR', password: passwordHash },
    create: {
      email: 'doctor1@haqms.com',
      password: passwordHash,
      name: 'Dr. House',
      role: 'DOCTOR',
    },
  });

  const doctor = await prisma.doctor.upsert({
    where: { userId: doctorUser.id },
    update: {
      name: 'Dr. Gregory House',
      specialization: 'Diagnostics',
      department: 'Surgery',
      experience: 15,
      consultationFee: 150,
    },
    create: {
      userId: doctorUser.id,
      name: 'Dr. Gregory House',
      specialization: 'Diagnostics',
      department: 'Surgery',
      experience: 15,
      consultationFee: 150,
    },
  });

  const patientsData = [
    {
      name: 'Bruce Wayne',
      email: 'bruce@wayne.com',
      phoneNumber: '555-0101',
      age: 35,
      gender: 'Male',
      medicalHistory: null,
    },
    {
      name: 'Clark Kent',
      email: 'clark@dailyplanet.com',
      phoneNumber: '555-0102',
      age: 33,
      gender: 'Male',
      medicalHistory: null,
    },
    {
      name: 'Diana Prince',
      email: 'diana@themyscira.com',
      phoneNumber: '555-0103',
      age: 32,
      gender: 'Female',
      medicalHistory: 'Mild asthma, annual review required',
    },
  ];

  const patients = [];
  for (const patient of patientsData) {
    const existing = await prisma.patient.findFirst({
      where: { phoneNumber: patient.phoneNumber },
    });
    if (existing) {
      const updated = await prisma.patient.update({
        where: { id: existing.id },
        data: patient,
      });
      patients.push(updated);
    } else {
      const created = await prisma.patient.create({ data: patient });
      patients.push(created);
    }
  }

  const now = new Date();
  const plus30 = new Date(now.getTime() + 30 * 60 * 1000);
  const plus60 = new Date(now.getTime() + 60 * 60 * 1000);

  for (const [idx, patient] of patients.entries()) {
    await prisma.appointment.create({
      data: {
        patientId: patient.id,
        doctorId: doctor.id,
        appointmentDate: idx === 0 ? now : idx === 1 ? plus30 : plus60,
        reason: 'General consultation',
        status: 'PENDING',
      },
    });
  }

  await prisma.queueToken.deleteMany({
    where: { doctorId: doctor.id },
  });

  await prisma.queueToken.create({
    data: {
      tokenNumber: 1,
      patientId: patients[0].id,
      doctorId: doctor.id,
      status: 'CALLING',
    },
  });

  await prisma.queueToken.create({
    data: {
      tokenNumber: 2,
      patientId: patients[1].id,
      doctorId: doctor.id,
      status: 'WAITING',
    },
  });

  console.log('Seed complete');
  console.log('Admin:', adminUser.email);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
