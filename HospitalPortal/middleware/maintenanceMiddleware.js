const path = require('node:path');

const maintenancePage = path.join(__dirname, '..', 'public', 'maintenance.html');
let maintenanceModeEnabled = process.env.MAINTENANCE_MODE === 'false' ? true : false;

function maintenanceMiddleware(req, res, next) {
  if (!maintenanceModeEnabled) {
    return next();
  }

  return res.status(503).sendFile(maintenancePage, (error) => {
    if (error) {
      next(error);
    }
  });
}

maintenanceMiddleware.setMaintenanceMode = (enabled) => {
  if (typeof enabled !== 'boolean') {
    throw new TypeError('Maintenance mode must be set to true or false.');
  }

  maintenanceModeEnabled = enabled;
};

maintenanceMiddleware.isMaintenanceModeEnabled = () => maintenanceModeEnabled;

module.exports = maintenanceMiddleware;
