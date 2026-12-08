const ROLES = ['admin', 'doctor', 'patient', 'staff'];

function roleMiddleware(...allowedRoles) {
  const allowed = new Set(allowedRoles);

  return (req, res, next) => {
    const routeRole = req.baseUrl.split('/').filter(Boolean)[0];
    const simulatedRole = typeof req.query.as === 'string'
      ? req.query.as.trim().toLowerCase()
      : '';
    const authenticatedRole = req.user && req.user.role
      ? String(req.user.role).trim().toLowerCase()
      : '';
    const role = authenticatedRole || simulatedRole || routeRole;

    if (!role) {
      return res.status(401).send('User role is required.');
    }

    if (!ROLES.includes(role)) {
      return res.status(400).send('Invalid user role.');
    }

    if (!req.user) {
      req.user = { role };
    }

    if (!allowed.has(role)) {
      return res.status(403).send('Access Denied');
    }

    return next();
  };
}

roleMiddleware.ROLES = ROLES;

module.exports = roleMiddleware;
