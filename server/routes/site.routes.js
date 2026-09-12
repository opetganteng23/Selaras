const express = require('express');
const router = express.Router();
const SiteConfig = require('../models/SiteConfig');

router.get('/', async (req, res) => {
  const config = await SiteConfig.getConfig();
  res.json({ heroImage: config.heroImage || '' });
});

module.exports = router;
