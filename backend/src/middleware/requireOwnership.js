module.exports = (Model, paramKey = 'id') => async (req, res, next) => {
  try {
    const resource = await Model.findById(req.params[paramKey]);

    if (!resource || resource.userId.toString() !== req.user.id) {
      return res.status(403).json({ code: 'forbidden', message: 'Access denied' });
    }

    req.resource = resource;
    next();
  } catch (err) {
    return res.status(403).json({ code: 'forbidden', message: 'Access denied' });
  }
};
