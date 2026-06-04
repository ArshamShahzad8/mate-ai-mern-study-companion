const router = require('express').Router();
const { body } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const { getProfile, updateProfile, changePassword } = require('../controllers/user.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const avatarDir = path.join(__dirname, '..', 'uploads', 'avatars');
fs.mkdirSync(avatarDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, avatarDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${req.user.userId}-${Date.now()}${ext}`);
  }
});

const upload = multer({ storage });

router.use(verifyToken);

router.get('/me', getProfile);

router.put(
  '/me',
  upload.single('avatar'),
  [
    body('name').optional().trim().isLength({ max: 80 }),
    body('bio').optional().isString(),
    body('birthday').optional().isString()
  ],
  validate,
  updateProfile
);

router.put(
  '/me/password',
  [
    body('currentPassword').notEmpty(),
    body('newPassword').isLength({ min: 8 })
  ],
  validate,
  changePassword
);

module.exports = router;