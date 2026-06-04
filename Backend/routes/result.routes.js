const router = require('express').Router();

const { listResults } = require('../controllers/result.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.use(verifyToken);

router.get('/', listResults);

module.exports = router;
