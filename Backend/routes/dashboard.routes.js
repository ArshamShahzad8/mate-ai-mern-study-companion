const router = require('express').Router();

const { getDashboard } = require('../controllers/dashboard.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.use(verifyToken);

router.get('/', getDashboard);

module.exports = router;
