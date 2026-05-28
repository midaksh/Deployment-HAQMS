const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorizeAdminOnlyLegacy } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// PHASE 1: Security Issues | Issue No - 6: Error Responses Leak Internal Details
// Route handlers below return generic error messages; internal details are logged with console.error only.
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

// GET /api/patients
// Get all patients with search, filtering, and INEFICIENT IN-MEMORY PAGINATION
router.get('/', authenticate, async (req, res) => {
  try {
    const { search, gender } = req.query;

    // PHASE 3: Database Optimization | Issue No - 1: In-memory filtering and pagination on patients
    // Push search/filter/pagination to SQL using Prisma where/skip/take so large datasets don't load fully into memory.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 5, 1);
    const offset = (page - 1) * limit;

    const where = {};

    if (search && search.trim()) {
      const query = search.trim();
      where.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { phoneNumber: { contains: query } },
        { email: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (gender && gender !== 'All') {
      where.gender = { equals: gender, mode: 'insensitive' };
    }

    const [paginatedResult, totalPatients] = await Promise.all([
      prisma.patient.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      prisma.patient.count({ where }),
    ]);

    const totalPages = Math.ceil(totalPatients / limit) || 1;

    // Inconsistent Response style
    res.json({
      success: true,
      patients: paginatedResult,
      pagination: {
        page,
        limit,
        totalPatients,
        totalPages,
      },
    });
  } catch (error) {
    console.error('Failed to fetch patients:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/patients/:id
// Get patient details by ID. Notice N+1 issue could be placed here or in appointments,
// but let's make it fetch the patient with their appointments and tokens.
router.get('/:id', authenticate, async (req, res) => {
  try {
    const patient = await prisma.patient.findUnique({
      where: { id: req.params.id },
      include: {
        appointments: true, // Fetching relation direct
      },
    });

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(patient);
  } catch (error) {
    console.error('Failed to fetch patient:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/patients (Register patient)
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, email, phoneNumber, age, gender, medicalHistory } = req.body;

    // INCONSISTENT VALIDATION:
    // Email is nullable in schema, but here we only check missing fields.
    // No regex to check telephone number formats, allowing random strings like "abc" to be stored!
    if (!name || !phoneNumber || !age || !gender) {
      return res.status(400).json({ error: 'Name, phoneNumber, age, and gender are required.' });
    }

    const patient = await prisma.patient.create({
      data: {
        name,
        email: email || null,
        phoneNumber,
        age: parseInt(age),
        gender,
        medicalHistory: medicalHistory || null, // Can be null, will crash UI without optional chaining
      },
    });

    res.status(201).json(patient);
  } catch (error) {
    console.error('Failed to register patient:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/patients/:id (admin only — enforced by authorizeAdminOnlyLegacy)
// The Patient model uses onDelete: Restrict on its Appointment and QueueToken relations,
// so a bare prisma.patient.delete() throws a foreign-key violation (P2003) for any patient
// who has history.  We must cascade-delete child records explicitly inside a transaction
// before removing the patient row.
router.delete('/:id', authenticate, authorizeAdminOnlyLegacy, async (req, res) => {
  try {
    const { id } = req.params;

    const patient = await prisma.patient.findUnique({ where: { id } });
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    await prisma.$transaction([
      prisma.queueToken.deleteMany({ where: { patientId: id } }),
      prisma.appointment.deleteMany({ where: { patientId: id } }),
      prisma.patient.delete({ where: { id } }),
    ]);

    res.json({ message: `Successfully deleted patient and ALL RECORDS with it! ${patient.name}` });
  } catch (error) {
    console.error('Failed to delete patient:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
