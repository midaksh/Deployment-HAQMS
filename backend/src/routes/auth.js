const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { authenticate, getJwtSecret } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    // PHASE 1: Security Issues | Issue No - 4: Plaintext Passwords in Logs
    // Removed debug logging of request bodies; passwords must never be written to console or log files.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const { email, password, name, role } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: role || 'RECEPTIONIST',
      },
    });

    // PHASE 1: Security Issues | Issue No - 5: Register Response Leaks Password Hash
    // Strip the password field before sending the user object back to the client.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const { password: _password, ...safeUser } = user;

    res.status(201).json({
      message: 'User registered successfully',
      user: safeUser,
    });
  } catch (error) {

    // PHASE 1: Security Issues | Issue No - 6: Error Responses Leak Internal Details
    // Log registration failures server-side only; do not expose database or stack details.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    // PHASE 1: Security Issues | Issue No - 4: Plaintext Passwords in Logs
    // Login attempts are no longer logged with the password field — only generic server errors if something fails.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // PHASE 1: Security Issues | Issue No - 2: JWT Ignores Expiration + Hardcoded Secret
    // Sign tokens with the env secret and a reasonable expiry (24h) instead of 365 days.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      getJwtSecret(),
      { expiresIn: '24h' }
    );

    res.json({
      status: 'success',
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, name: true, role: true },
    });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Failed to fetch current user:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
