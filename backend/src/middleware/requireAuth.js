const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  // Read token from httpOnly cookie
  const token = req.cookies?.token;

  // Reject immediately if cookie is missing
  if (!token) {
    return res.status(401).json({ code: 'unauthorized', message: 'Authentication required' });
  }

  try {
    // Verify signature & expiry using server secret
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Attach decoded user ID to req.user for downstream handlers and ownership checks
    req.user = { id: decoded.userId };
    next();
  } catch (err) {
    // # Return uniform 401 regardless of exact verification error (expired vs bad signature) to avoid leaking JWT internal state
    return res.status(401).json({ code: 'unauthorized', message: 'Invalid or expired token' });
  }
};
