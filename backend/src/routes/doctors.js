const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/doctors
// Retrieve list of doctors with search and specialization filtering
router.get('/', authenticate, async (req, res) => {
  try {
    const { search, specialization } = req.query;

    // PHASE 1: Security Issues | Issue No - 1: SQL Injection
    // Replaced raw string-built SQL with Prisma's parameterized findMany so user input cannot alter the query.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const where = {};

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    if (specialization && specialization !== 'All') {
      where.specialization = specialization;
    }

    const doctors = await prisma.doctor.findMany({ where });

    res.json(doctors);
  } catch (error) {
    // PHASE 1: Security Issues | Issue No - 6: Error Responses Leak Internal Details
    // Return a generic message to the client; log the real error on the server for debugging.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    console.error('Failed to fetch doctors:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/doctors/stats
// Returns aggregation details about available doctors
// PERFORMANCE BUG: Sequential async calls instead of Promise.all()
router.get('/stats', authenticate, async (req, res) => {
  try {
    const start = Date.now();

    // PHASE 2: Backend Performance & Concurrency | Issue No - 2: Sequential awaits in /doctors/stats
    // These DB calls are independent, so we run them in parallel to reduce total response time.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const [totalDoctors, surgeonsCount, averageFee, highestExperience] = await Promise.all([
      prisma.doctor.count(),
      prisma.doctor.count({ where: { department: 'Surgery' } }),
      prisma.doctor.aggregate({ _avg: { consultationFee: true } }),
      prisma.doctor.aggregate({ _max: { experience: true } }),
    ]);

    const durationMs = Date.now() - start;

    res.json({
      success: true,
      data: {
        total: totalDoctors,
        surgeons: surgeonsCount,
        averageFee: Math.round(averageFee._avg.consultationFee || 0),
        maxExperience: highestExperience._max.experience || 0,
      },
      debugInfo: {
        executionTimeMs: durationMs,
        notes: 'Loaded sequentially for safety. Optimization needed.'
      }
    });
  } catch (error) {
    console.error('Failed to fetch doctor stats:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/doctors/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const doctor = await prisma.doctor.findUnique({
      where: { id: req.params.id },
    });

    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    res.json(doctor);
  } catch (error) {
    console.error('Failed to fetch doctor:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
