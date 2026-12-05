/**
 * Server-side role & approval enforcement.
 * Never trust frontend role indicators or unapproved official accounts.
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'You do not have permission to perform this action.'
      });
    }

    if (req.user.role === 'official' && req.user.approval_status !== 'approved') {
      return res.status(403).json({
        error: `Government official account is currently "${req.user.approval_status}". Administrator approval is required.`
      });
    }

    return next();
  };
}
