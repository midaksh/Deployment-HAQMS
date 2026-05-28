const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const crypto = require('crypto');

const router = express.Router();
const prisma = new PrismaClient();

function advisoryLockKeyForDoctorDay(doctorId, dayStartIso) {
  const input = `${doctorId}:${dayStartIso}`;
  const digest = crypto.createHash('sha1').update(input).digest();
  // Use first 8 bytes as signed 64-bit integer (BigInt) for pg_advisory_xact_lock
  return digest.readBigInt64BE(0);
}

// GET /api/queue/public
// Public live monitor board — no auth required (lobby display)
router.get('/public', async (req, res) => {
  try {
    const tokens = await prisma.queueToken.findMany({
      where: {
        status: { in: ['WAITING', 'CALLING'] },
      },
      include: {
        patient: true,
        doctor: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    res.json(tokens);
  } catch (error) {
    console.error('Failed to retrieve public queue:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/queue
// List all active queue tokens
router.get('/', authenticate, async (req, res) => {
  try {
    const { doctorId, status } = req.query;

    const where = {};
    if (doctorId) where.doctorId = doctorId;
    if (status) where.status = status;

    const tokens = await prisma.queueToken.findMany({
      where,
      include: {
        patient: true,
        doctor: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    res.json(tokens);
  } catch (error) {
    // PHASE 1: Security Issues | Issue No - 6: Error Responses Leak Internal Details
    // Keep server-side logs, but return a consistent generic client error.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    console.error('Failed to retrieve queue:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/queue/checkin
// Generate a new queue token for a patient.
//
// Two check-in paths:
//   1. Pre-booked patient arrives  → caller passes appointmentId  → token is linked to that existing appointment.
//   2. Walk-in (no prior booking)  → no appointmentId passed      → we create a same-day Appointment record
//      automatically so the visit is tracked in patient history AND appears in the doctor's daily worklist.
//
// Either way the QueueToken always has an appointmentId, so the auto-complete transaction on PATCH
// can always sync the appointment status when the doctor marks the consultation done.
router.post('/checkin', authenticate, async (req, res) => {
  try {
    const { patientId, doctorId, appointmentId } = req.body;

    if (!patientId || !doctorId) {
      return res.status(400).json({ error: 'Patient and Doctor ID are required for check-in.' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // PHASE 2: Backend Performance & Concurrency | Issue No - 4: Check-in token race condition
    // Use a per-doctor/day DB advisory lock inside a transaction so concurrent check-ins cannot allocate the same token.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const lockKey = advisoryLockKeyForDoctorDay(doctorId, today.toISOString());

    const newToken = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;

      // Resolve the appointment to link this token to.
      //
      // Priority order:
      //   1. If the caller explicitly passed an appointmentId (doctor clicked "Add to Queue"
      //      on a specific pre-booked entry) → use it directly.
      //   2. If no appointmentId (walk-in from directory or quick check-in form) → look for
      //      an existing PENDING appointment for this patient-doctor pair today.
      //      Linking to it means marking the queue token done will also close that
      //      pre-booked entry automatically, preventing the "ghost buttons" bug.
      //   3. Only if no prior appointment exists → create a fresh walk-in record.
      let resolvedAppointmentId = appointmentId || null;
      if (!resolvedAppointmentId) {
        const existingToday = await tx.appointment.findFirst({
          where: {
            patientId,
            doctorId,
            status: 'PENDING',
            appointmentDate: {
              gte: today,
              lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
            },
          },
          orderBy: { appointmentDate: 'asc' },
        });

        if (existingToday) {
          // Reuse the pre-booked appointment so closing the token closes this entry too
          resolvedAppointmentId = existingToday.id;
        } else {
          const walkinAppointment = await tx.appointment.create({
            data: {
              patientId,
              doctorId,
              appointmentDate: new Date(),
              reason: 'Walk-in visit',
              status: 'PENDING',
            },
          });
          resolvedAppointmentId = walkinAppointment.id;
        }
      }

      const maxTokenResult = await tx.queueToken.aggregate({
        where: {
          doctorId,
          createdAt: { gte: today },
        },
        _max: { tokenNumber: true },
      });

      const nextTokenNumber = (maxTokenResult._max.tokenNumber || 0) + 1;

      return tx.queueToken.create({
        data: {
          tokenNumber: nextTokenNumber,
          patientId,
          doctorId,
          appointmentId: resolvedAppointmentId,
          status: 'WAITING',
        },
        include: {
          patient: true,
          doctor: true,
        },
      });
    });

    res.status(201).json({
      message: 'Checked in successfully. Token generated.',
      token: newToken,
    });
  } catch (error) {
    console.error('Queue check-in error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/queue/:id
// Update token status (WAITING -> CALLING -> COMPLETED / SKIPPED)
// When a token is marked COMPLETED or SKIPPED and it has a linked appointment,
// the appointment is automatically moved to COMPLETED so the doctor worklist stays in sync.
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const updatedToken = await prisma.$transaction(async (tx) => {
      const token = await tx.queueToken.update({
        where: { id: req.params.id },
        data: { status },
        include: {
          patient: true,
          doctor: true,
        },
      });

      // Auto-complete the linked appointment when consultation ends
      if ((status === 'COMPLETED' || status === 'SKIPPED') && token.appointmentId) {
        await tx.appointment.update({
          where: { id: token.appointmentId },
          data: { status: status === 'COMPLETED' ? 'COMPLETED' : 'CANCELLED' },
        });
      }

      return token;
    });

    res.json(updatedToken);
  } catch (error) {
    console.error('Failed to update queue token:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
