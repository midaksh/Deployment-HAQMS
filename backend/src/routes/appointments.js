const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// PHASE 1: Security Issues | Issue No - 6: Error Responses Leak Internal Details
// Route handlers below return generic error messages; internal details are logged with console.error only.
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - 

// GET /api/appointments
// List all appointments
// PERFORMANCE BUG: Classic N+1 Query Issue!
// Instead of using Prisma's include, it loops through each appointment and executes
// individual select statements for Patient and Doctor details.

router.get('/', authenticate, async (req, res) => {
  try {
    const { doctorId, status, date } = req.query;

    const where = {};
    if (doctorId) where.doctorId = doctorId;
    if (status) where.status = status;

    // Optional date filter: ?date=YYYY-MM-DD — used by the doctor worklist to show only today's appointments.
    if (date) {
      const d = new Date(date);
      if (!Number.isNaN(d.getTime())) {
        const dayStart = new Date(d);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(d);
        dayEnd.setHours(23, 59, 59, 999);
        where.appointmentDate = { gte: dayStart, lte: dayEnd };
      }
    }

    // PHASE 2: Backend Performance & Concurrency | Issue No - 1: N+1 queries in /appointments
    // Use Prisma include so patient/doctor data is fetched in one query instead of 2 extra queries per row.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: { appointmentDate: 'asc' },
      include: {
        patient: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
            age: true,
            medicalHistory: true,
          },
        },
        doctor: {
          select: {
            id: true,
            name: true,
            specialization: true,
          },
        },
      },
    });

    res.json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    console.error('Failed to retrieve appointments:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/appointments
// Book an appointment
// DESIGN BUG: Duplicate-prone schema. No unique index blocks duplicate appointment bookings.
// In this API, we have a half-hearted verification that is easily bypassed or logically flawed,
// allowing multiple bookings for the exact same date and doctor.
router.post('/', authenticate, async (req, res) => {
  try {
    const { patientId, doctorId, appointmentDate, reason } = req.body;

    if (!patientId || !doctorId || !appointmentDate) {
      return res.status(400).json({ error: 'Patient, Doctor, and Appointment Date are required.' });
    }

    const appDate = new Date(appointmentDate);
    if (Number.isNaN(appDate.getTime())) {
      return res.status(400).json({ error: 'Invalid appointmentDate format.' });
    }

    // PHASE 3: Database Optimization | Issue No - 2: Weak duplicate booking check
    // Normalize to the minute and block any non-cancelled booking in that minute slot for the same doctor.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const slotStart = new Date(appDate);
    slotStart.setSeconds(0, 0);
    const slotEnd = new Date(slotStart);
    slotEnd.setMinutes(slotEnd.getMinutes() + 1);

    const existingBooking = await prisma.appointment.findFirst({
      where: {
        doctorId,
        appointmentDate: {
          gte: slotStart,
          lt: slotEnd,
        },
        status: { not: 'CANCELLED' },
      },
    });

    if (existingBooking) {
      return res.status(400).json({
        error: 'Double booking blocked. Doctor already has an appointment in this time slot.',
      });
    }

    const appointment = await prisma.appointment.create({
      data: {
        patientId,
        doctorId,
        appointmentDate: appDate,
        reason: reason || '',
        status: 'PENDING',
      },
    });

    res.status(201).json({
      message: 'Appointment booked successfully',
      appointment,
    });
  } catch (error) {
    console.error('Failed to book appointment:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/appointments/:id
// Update appointment status (COMPLETED, CANCELLED, etc.)
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const updated = await prisma.appointment.update({
      where: { id: req.params.id },
      data: { status },
    });

    res.json(updated);
  } catch (error) {
    console.error('Failed to update appointment:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
