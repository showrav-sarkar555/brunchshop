const express = require('express');
const router = express.Router();

const { list, getOne, create, complete, cancel } = require('../controllers/stockTransferController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect);

router.route('/')
    .get(list)
    .post(adminOnly, create);

router.get('/:id', getOne);
router.post('/:id/complete', complete); // Branch employees may receive transfers
router.post('/:id/cancel', adminOnly, cancel);

module.exports = router;
