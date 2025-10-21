const { conectar } = require('./database/conexion');

(async () => {
  try {
    const pool = await conectar();
    const result = await pool.request().query('SELECT 1 AS numero');
    console.log('Resultado:', result.recordset);
    process.exit(0);
  } catch (err) {
    console.error('Error en prueba de DB:', err.message || err);
    process.exit(1);
  }
})();
