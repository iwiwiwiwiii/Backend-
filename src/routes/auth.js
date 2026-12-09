const express = require('express');
const { User } = require('../models');
const router = express.Router();

router.post('/login', async function(req, res) {
  try {
    const user = await User.findOne({ where: { login: req.body.login } });
    if (!user) {
      res.status(404).json({ error: 'Не найден' });
    } else {
      res.json({ id: user.id, login: user.login, fullName: user.fullName, role: user.role });
    }
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;