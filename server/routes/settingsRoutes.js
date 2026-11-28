const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getSettings,
  updateSettings,
  getBlockedUsers,
  blockUser,
  unblockUser,
} = require('../controllers/settingsController');

router.use(protect);

router.get('/', getSettings);
router.put('/', updateSettings);
router.get('/blocked', getBlockedUsers);
router.post('/blocked/:targetUserId', blockUser);
router.delete('/blocked/:targetUserId', unblockUser);

module.exports = router;