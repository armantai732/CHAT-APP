const express = require('express');
const router = express.Router();
const {
  searchUsersByUsername,
  getUserById,
  updateUserProfile,
} = require('../controllers/userController');

router.get('/search', searchUsersByUsername);
router.get('/:id', getUserById);
router.put('/:id', updateUserProfile);

module.exports = router;
