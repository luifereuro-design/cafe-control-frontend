const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Conexión a Supabase/Postgres
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false } // Requerido por Render/Supabase
});

// Estructura vacía estándar para nuevos clientes
const EMPTY_STATE = { users: [], groups: [], products: [], salesHistory: [], compras: [], mesas: [], turnos: [], meseros: [] };

// 🔒 MIDDLEWARE DE SEGURIDAD
// Valida que el workspace exista y que la API KEY sea correcta
const authWorkspace = async (req, res, next) => {
  const workspaceId = req.query.workspace;
  const apiKey = req.headers['x-api-key'];

  if (!workspaceId) return res.status(400).json({ error: 'Falta workspace' });
  if (!apiKey) return res.status(401).json({ error: 'No autorizado (Falta API KEY)' });

  try {
    // Buscamos si el equipo existe y si su key coincide
    const result = await pool.query('SELECT id, api_key_hash FROM app_state WHERE id = $1', [workspaceId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Workspace no encontrado' });
    }

    const workspace = result.rows[0];
    
    // ⚠️ Por ahora comparamos texto plano. En el futuro deberíamos usar bcrypt.
    // Si la DB está vacía en la columna api_key_hash, permitimos el paso (para tu cliente actual)
    if (workspace.api_key_hash && workspace.api_key_hash !== apiKey) {
      return res.status(403).json({ error: 'API KEY inválida' });
    }

    req.workspace = workspaceId;
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error de servidor' });
  }
};

// ✅ GET: Obtener datos del negocio específico
app.get('/api/data', async (req, res) => {
  try {
    // El frontend nos dirá quién es (workspace). Si no, usamos 'default'
    const workspaceId = req.query.workspace || 'default'; 
    
    const result = await pool.query('SELECT * FROM app_state WHERE id = $1', [workspaceId]);
    
    if (result.rows.length === 0) {
  return res.json({ users: [], groups: [], products: [], salesHistory: [], compras: [], mesas: [], turnos: [], meseros: [] });
}
    res.json(result.rows[0].data);
  } catch (err) {
    console.error('Error al obtener datos:', err);
    res.status(500).json({ error: 'Error al obtener datos' });
  }
});

// ✅ POST: Guardar datos del negocio específico
app.post('/api/data', async (req, res) => {
  try {
    const workspaceId = req.query.workspace || 'default';
    const data = req.body;
    
    await pool.query(
      `INSERT INTO app_state (id, data) VALUES ($1, $2) 
       ON CONFLICT (id) DO UPDATE SET data = $2, updated_at = NOW()`,
      [workspaceId, data]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Error al guardar datos:', err);
    res.status(500).json({ error: 'Error al guardar datos' });
  }
});

// ✅ POST: Inicializar un nuevo negocio (Para la Fase 3)
app.post('/api/workspace/init', async (req, res) => {
  try {
    const { workspaceId, apiKey } = req.body;
    if (!workspaceId || !apiKey) return res.status(400).json({ error: 'Faltan datos' });

    await pool.query(
      `INSERT INTO app_state (id, data, api_key_hash) VALUES ($1, $2, $3)`,
      [workspaceId, EMPTY_STATE, apiKey] // Aquí idealmente hashear la apiKey
    );
    res.json({ success: true, message: 'Workspace creado' });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'El workspace ya existe' });
    console.error(err);
    res.status(500).json({ error: 'Error creando workspace' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Backend corriendo en puerto ${PORT}`));