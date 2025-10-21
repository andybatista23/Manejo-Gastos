// Conexion flexible para SQL Server
// Soporta driver 'msnodesqlv8' (Windows auth/native) y 'tedious' (SQL auth)
const driver = process.env.DB_DRIVER || 'msnodesqlv8';

let sql;
if (driver === 'msnodesqlv8') {
  // driver nativo para Windows
  sql = require('mssql/msnodesqlv8');
} else {
  // por defecto usa mssql con tedious
  sql = require('mssql');
}

const baseConfig = {
  server: process.env.DB_SERVER || 'DESKTOP-JONFILQ\\ANDY',
  database: process.env.DB_NAME || 'GestorGastosDB',
  options: {
    trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || true
  }
};

let config = {};
if (driver === 'msnodesqlv8') {
  config = {
    ...baseConfig,
    options: {
      ...baseConfig.options,
      trustedConnection: true
    }
  };
} else {
  // tedious / SQL auth
  config = {
    ...baseConfig,
    user: process.env.DB_USER || undefined,
    password: process.env.DB_PASS || undefined,
    options: {
      ...baseConfig.options,
      enableArithAbort: true
    }
  };
}

// Pool singleton
let pool = null;

const util = require('util');

async function conectar() {
  try {
    if (pool) return pool;

    // Si se proporciona una cadena de conexión completa, usarla (útil para msnodesqlv8 o pruebas)
    const connStr = process.env.DB_CONNECTION_STRING;
    if (connStr) {
      console.log('Usando DB_CONNECTION_STRING para conectar');
      pool = await sql.connect(connStr);
      console.log('✅ Conectado a SQL Server (connection string)');
      return pool;
    }

    // Intentar conectar con la configuración construida
    pool = await sql.connect(config);
    console.log('✅ Conectado a SQL Server (driver:', driver + ')');
    return pool;
  } catch (err) {
    // Mejor logging del objeto error
    try {
      console.error('❌ Error al conectar a SQL Server (obj):', util.inspect(err, { depth: null }));
    } catch (e) {
      console.error('❌ Error al conectar a SQL Server:', err && err.stack ? err.stack : err);
    }

    // Si usamos msnodesqlv8 y hay credenciales SQL disponibles, intentar fallback a tedious
    if (driver === 'msnodesqlv8' && process.env.DB_USER && process.env.DB_PASS) {
      try {
        console.log('Intentando fallback a mssql (tedious) usando DB_USER/DB_PASS');
        const altSql = require('mssql');
        const altConfig = {
          server: process.env.DB_SERVER || baseConfig.server,
          database: process.env.DB_NAME || baseConfig.database,
          user: process.env.DB_USER,
          password: process.env.DB_PASS,
          options: {
            trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || true,
            enableArithAbort: true
          }
        };
        pool = await altSql.connect(altConfig);
        console.log('✅ Conectado a SQL Server con fallback mssql (tedious)');
        return pool;
      } catch (altErr) {
        console.error('Fallback a tedious falló:', util.inspect(altErr, { depth: null }));
      }
    }

    pool = null;
    // Lanzar un error con mensaje más claro para el usuario
    const msg = 'Fallo al conectar a SQL Server. Revisa DB_DRIVER, DB_SERVER/DB_CONNECTION_STRING y que el servicio de SQL Server esté funcionando. Verifica también que el driver nativo (msnodesqlv8) esté instalado si usas Windows auth.';
    const ex = new Error(msg);
    ex.original = err;
    throw ex;
  }
}

module.exports = { sql, conectar, config, driver };
