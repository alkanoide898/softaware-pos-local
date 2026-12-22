const asyncHandler = require('../../shared/utils/asyncHandler');
const backupsService = require('./backupsService');

const crear = asyncHandler(async (_req, res) => {
  const backup = await backupsService.crearBackup();
  res.status(201).json({
    ok: true,
    message: `Respaldo "${backup.nombre}" creado correctamente.`,
    data: { backup },
  });
});

const listar = asyncHandler(async (_req, res) => {
  const backups = backupsService.listarBackups();
  res.status(200).json({ ok: true, data: { backups } });
});

const descargar = asyncHandler(async (req, res) => {
  const { ruta, nombre } = backupsService.resolverBackup(req.params.nombre);
  res.setHeader('Content-Type', 'application/vnd.sqlite3');
  res.setHeader('Content-Disposition', `attachment; filename="${nombre}"`);
  res.sendFile(ruta);
});

module.exports = { crear, listar, descargar };
