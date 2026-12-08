const express = require('express');
const path = require('node:path');

const adminRoutes = require('./routes/adminRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const patientRoutes = require('./routes/patientRoutes');
const staffRoutes = require('./routes/staffRoutes');
const maintenanceMiddleware = require('./middleware/maintenanceMiddleware');

const app = express();

app.use(maintenanceMiddleware);

app.get('/', (req, res) => {
  res.redirect('/admin/dashboard');
});

app.use('/admin', adminRoutes);
app.use('/doctor', doctorRoutes);
app.use('/patient', patientRoutes);
app.use('/staff', staffRoutes);

app.use((req, res) => {
  res.status(404).send('HTTP 404 Not Found');
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  console.error(error);
  res.status(500).send('Internal Server Error');
});

const port = Number(process.env.PORT) || 3000;

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Hospital Management Portal is running at http://localhost:${port}`);
  });
}

module.exports = app;
