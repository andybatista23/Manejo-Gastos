const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const { sql, conectar } = require("./database/conexion");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Endpoint de salud
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Endpoint para validar usuario
app.post('/login', async (req, res) => {
  const { usuario, password } = req.body;

  try {
    if (!usuario || !password) {
      console.error('Login: faltan usuario o password en body', req.body);
      return res.status(400).json({ success: false, message: 'Faltan credenciales' });
    }
    const pool = await conectar();
    if (!pool) {
      return res.status(500).json({ success: false, message: 'No se pudo conectar a la base de datos' });
    }

    // Usar corchetes en nombre de columna en caso de caracteres especiales
    const result = await pool.request()
      .input('nombre', sql.NVarChar, usuario)
      .input('pass', sql.NVarChar, password)
      .query("SELECT * FROM Usuarios WHERE Nombre = @nombre AND [Contraseña] = @pass");

    if (result.recordset && result.recordset.length > 0) {
      res.json({ success: true, message: 'Acceso concedido' });
    } else {
      res.json({ success: false, message: 'Usuario o contraseña incorrectos' });
    }

  } catch (err) {
    // Intentar serializar propiedades del error para debugging
    try {
      const serialized = JSON.stringify(err, Object.getOwnPropertyNames(err));
      console.error('Error en login (serializado):', serialized);
    } catch (serErr) {
      console.error('Error en login:', err && err.stack ? err.stack : err);
    }
    res.status(500).json({ success: false, message: 'Error del servidor', detail: err && err.message ? err.message : undefined });
  }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
});
