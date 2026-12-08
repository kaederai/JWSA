const express = require('express');
const path = require('node:path');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();
const pagesDirectory = path.join(__dirname, '..', 'public', 'admin');

router.use(roleMiddleware('admin'));

const sendPage = (fileName) => (req, res, next) => {
  res.sendFile(path.join(pagesDirectory, fileName), (error) => {
    if (error) next(error);
  });
};

router.get(['/', '/dashboard'], sendPage('dashboard.html'));
router.get('/users', sendPage('users.html'));
router.get('/reports', sendPage('reports.html'));

module.exports = router;
