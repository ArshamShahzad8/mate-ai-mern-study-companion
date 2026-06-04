const User = require('../models/User.model');
const { AppError } = require('../middleware/errorHandler');

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('-password -refreshTokens');
    if (!user) return next(new AppError('User not found.', 404, 'NOT_FOUND'));

    res.status(200).json({
      id: user._id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      birthday: user.birthday,
      createdAt: user.createdAt,
      stats: user.stats
    });
  } catch (err) {
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const updates = {};

    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.bio !== undefined) updates.bio = req.body.bio;
    if (req.body.birthday !== undefined) updates.birthday = req.body.birthday;

    if (req.file) {
      updates.avatarUrl = `${req.protocol}://${req.get('host')}/uploads/avatars/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user.userId, updates, { new: true })
      .select('_id name email avatarUrl bio birthday createdAt stats');

    res.status(200).json({
      success: true,
      message: 'Profile updated.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        birthday: user.birthday,
        createdAt: user.createdAt,
        stats: user.stats
      }
    });
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    const match = await user.comparePassword(req.body.currentPassword);

    if (!match) return next(new AppError('Current password is incorrect.', 401, 'INVALID_CREDENTIALS'));

    user.password = req.body.newPassword;
    user.refreshTokens = [];
    await user.save();

    res.status(200).json({ success: true, message: 'Password changed. Please log in again.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile, changePassword };