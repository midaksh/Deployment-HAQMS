const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/reports/doctor-stats
// Highly inefficient nested loop aggregate reporting for admin/receptionists dashboard
// PERFORMANCE BUG: Performs multiple nested DB queries inside a loop for every doctor.
// Runs sequentially, blocking/scaling terrible with doctors count.
router.get('/doctor-stats', authenticate, async (req, res) => {
  try {
    const start = Date.now();

    // PHASE 2: Backend Performance & Concurrency | Issue No - 3: Slow nested-loop report endpoint
    // Replace per-doctor sequential queries (and artificial delays) with grouped aggregations and a single merge pass.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [doctors, appointmentStats, queueStats] = await Promise.all([
      prisma.doctor.findMany({
        select: {
          id: true,
          name: true,
          specialization: true,
          department: true,
          consultationFee: true,
        },
      }),
      prisma.appointment.groupBy({
        by: ['doctorId', 'status'],
        _count: { _all: true },
      }),
      prisma.queueToken.groupBy({
        by: ['doctorId'],
        where: { createdAt: { gte: today } },
        _count: { _all: true },
      }),
    ]);

    const queueCountByDoctorId = new Map(
      queueStats.map((row) => [row.doctorId, row._count._all])
    );

    const apptCountByDoctorId = new Map();
    const completedCountByDoctorId = new Map();
    const cancelledCountByDoctorId = new Map();

    for (const row of appointmentStats) {
      const prevTotal = apptCountByDoctorId.get(row.doctorId) || 0;
      apptCountByDoctorId.set(row.doctorId, prevTotal + row._count._all);

      if (row.status === 'COMPLETED') {
        completedCountByDoctorId.set(row.doctorId, row._count._all);
      }
      if (row.status === 'CANCELLED') {
        cancelledCountByDoctorId.set(row.doctorId, row._count._all);
      }
    }

    const reportData = doctors.map((doc) => {
      const totalAppointments = apptCountByDoctorId.get(doc.id) || 0;
      const completedAppointments = completedCountByDoctorId.get(doc.id) || 0;
      const cancelledAppointments = cancelledCountByDoctorId.get(doc.id) || 0;
      const todayQueueSize = queueCountByDoctorId.get(doc.id) || 0;
      const revenue = completedAppointments * (doc.consultationFee || 0);

      return {
        id: doc.id,
        name: doc.name,
        specialization: doc.specialization,
        department: doc.department,
        totalAppointments,
        completedAppointments,
        cancelledAppointments,
        todayQueueSize,
        revenue,
      };
    });

    const durationMs = Date.now() - start;

    res.json({
      success: true,
      timeTakenMs: durationMs,
      data: reportData,
    });
  } catch (error) {
    // PHASE 1: Security Issues | Issue No - 6: Error Responses Leak Internal Details
    // Keep server-side logs, but return a consistent generic client error.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    console.error('Failed to generate report:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
