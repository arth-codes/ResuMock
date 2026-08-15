// paramKey lets callers specify which URL param holds the resource ID.
// Defaults to 'id' so all existing routes continue to work unchanged.
module.exports = (Model, paramKey = 'id') => async (req, res, next) => {
  try {
    const resource = await Model.findById(req.params[paramKey]);

    // # Return generic 403 even if resource is not found to prevent attackers from probing valid resource IDs
    if (!resource || resource.userId.toString() !== req.user.id) {
      return res.status(403).json({ code: 'forbidden', message: 'Access denied' });
    }

    // Attach resource to req to prevent redundant database lookups in route handlers
    req.resource = resource;
    next();
  } catch (err) {
    // # Handle CastError (invalid ObjectId format) as 403 so invalid IDs also hide resource existence
    return res.status(403).json({ code: 'forbidden', message: 'Access denied' });
  }
};
