const router = require('express').Router();
const { body } = require('express-validator');

const {
  deleteSummary,
  generateSummary,
  getSummary,
  listSummaries
} = require('../controllers/summary.controller');
const { verifyToken, verifyOwner } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

router.use(verifyToken);

router.get('/', listSummaries);

router.post('/generate',
  [
    body('subjectId').notEmpty().withMessage('subjectId is required.'),
    body('noteId').optional().isMongoId().withMessage('noteId must be a valid note id.')
  ],
  validate,
  generateSummary
);

router.get('/:summaryId',
  verifyOwner('Summary', 'summaryId'),
  getSummary
);

router.delete('/:summaryId',
  verifyOwner('Summary', 'summaryId'),
  deleteSummary
);

module.exports = router;
