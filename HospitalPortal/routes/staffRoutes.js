const express = require('express');
const path = require('node:path');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();
const pagesDirectory = path.join(__dirname, '..', 'public', 'staff');

router.use(roleMiddleware('staff'));

const sendPage = (fileName) => (req, res, next) => {
  res.sendFile(path.join(pagesDirectory, fileName), (error) => {
    if (error) next(error);
  });
};

router.get(['/', '/dashboard'], sendPage('dashboard.html'));
router.get('/schedules', sendPage('schedules.html'));
router.get('/services', sendPage('services.html'));

module.exports = router;
