export function getCurrentUser(req, res) {
  res.json({ user: req.user });
}

export async function updateCurrentUser(req, res, next) {
  try {
    Object.assign(req.user, req.body);
    await req.user.save();
    return res.json({ user: req.user });
  } catch (error) {
    return next(error);
  }
}
