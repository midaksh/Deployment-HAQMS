const jwt = require('jsonwebtoken');

// PHASE 1: Security Issues | Issue No - 2: JWT Ignores Expiration + Hardcoded Secret
// The secret must come from the environment only — no hardcoded fallback — so tokens cannot be forged with a known default key.
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
}

// Authentication middleware
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    // PHASE 1: Security Issues | Issue No - 2: JWT Ignores Expiration + Hardcoded Secret
    // Verify with env secret and enforce expiry (removed ignoreExpiration) so expired tokens are rejected.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    const decoded = jwt.verify(token, getJwtSecret());

    req.user = decoded;
    next();
  } catch (error) {
    // PHASE 1: Security Issues | Issue No - 6: Error Responses Leak Internal Details
    // Log verification failures on the server only; never send stack traces or JWT library messages to the client.
    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    console.error('Token verification failed:', error.message);
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

// Role authorization middleware
const authorize = (roles = []) => {
  if (typeof roles === 'string') {
    roles = [roles];
  }

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized. User context missing.' });
    }

    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Forbidden. Requires role: ${roles.join(' or ')}` });
    }

    next();
  };
};

// PHASE 1: Security Issues | Issue No - 3: authorizeAdminOnlyLegacy — Broken Role Check
// Admin-only routes must reject anyone who is not ADMIN; the role check was commented out and is restored here.
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
const authorizeAdminOnlyLegacy = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  next();
};

module.exports = {
  authenticate,
  authorize,
  authorizeAdminOnlyLegacy,
  getJwtSecret,
};
