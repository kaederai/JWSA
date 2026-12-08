const express = require('express');
const path = require('node:path');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();
const pagesDirectory = path.join(__dirname, '..', 'public', 'patient');

router.use(roleMiddleware('patient'));

const sendPage = (fileName) => (req, res, next) => {
  res.sendFile(path.join(pagesDirectory, fileName), (error) => {
    if (error) next(error);
  });
};

router.get(['/', '/dashboard'], sendPage('dashboard.html'));
router.get('/appointments', sendPage('appointments.html'));
router.get('/medical-records', sendPage('medical-records.html'));

module.exports = router;
