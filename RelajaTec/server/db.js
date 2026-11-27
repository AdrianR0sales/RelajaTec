/**
 * Capa de datos: Postgres (Neon/Supabase) si DB_ENABLED=true, si no archivo JSON.
 */
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "data");
const SISCO_FILE = path.join(DATA_DIR, "sisco.json");
const FORO_FILE = path.join(DATA_DIR, "foro.json");

let pool = null;
let useSql = false;

function ensureJsonFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(SISCO_FILE)) fs.writeFileSync(SISCO_FILE, "[]", "utf8");
  if (!fs.existsSync(FORO_FILE)) fs.writeFileSync(FORO_FILE, "[]", "utf8");
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return [];
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

async function initDb() {
  ensureJsonFiles();
  const enabled = String(process.env.DB_ENABLED || "false").toLowerCase() === "true";
  if (!enabled) {
    console.log("[DB] Modo archivo JSON (DB_ENABLED=false)");
    useSql = false;
    return { useSql: false };
  }

  try {
    const { Pool } = require("pg");
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("Falta la variable de entorno DATABASE_URL");
    }

    pool = new Pool({
      connectionString,
      // Neon/Supabase requieren SSL; esto acepta su certificado administrado.
      ssl: { rejectUnauthorized: false }
    });

    await pool.query("SELECT 1");
    useSql = true;
    console.log("[DB] Conectado a Postgres");
    return { useSql: true };
  } catch (err) {
    console.error("[DB] No se pudo conectar a Postgres. Usando JSON.", err.message);
    useSql = false;
    pool = null;
    return { useSql: false, error: err.message };
  }
}

function isSql() {
  return useSql && pool;
}

// ---------- SISCO ----------
async function insertSisco(record) {
  if (isSql()) {
    await pool.query(
      `INSERT INTO sisco_respuestas
        (codigo, momento, filtro, intensidad, estresores_json, sintomas_json, afrontamiento_json,
         pct_estresores, pct_sintomas, pct_afrontamiento, pct_global, nivel, ip_cliente)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        record.codigo,
        record.momento,
        record.filtro,
        record.intensidad ?? null,
        record.estresores ? JSON.stringify(record.estresores) : null,
        record.sintomas ? JSON.stringify(record.sintomas) : null,
        record.afrontamiento ? JSON.stringify(record.afrontamiento) : null,
        record.pctEstresores ?? null,
        record.pctSintomas ?? null,
        record.pctAfrontamiento ?? null,
        record.pctGlobal ?? null,
        record.nivel ?? null,
        record.ip || null
      ]
    );
    return { storage: "postgres" };
  }

  const list = readJson(SISCO_FILE);
  list.push({ ...record, id: Date.now().toString(36) });
  writeJson(SISCO_FILE, list);
  return { storage: "json" };
}

async function getSiscoByCodigo(codigo) {
  const code = String(codigo || "").trim().toUpperCase();
  if (isSql()) {
    const result = await pool.query(
      `SELECT id, codigo, momento, filtro, intensidad,
              estresores_json, sintomas_json, afrontamiento_json,
              pct_estresores, pct_sintomas, pct_afrontamiento, pct_global, nivel, fecha
       FROM sisco_respuestas
       WHERE codigo = $1
       ORDER BY fecha ASC`,
      [code]
    );
    return result.rows.map(mapSiscoRow);
  }
  return readJson(SISCO_FILE)
    .filter((r) => String(r.codigo).toUpperCase() === code)
    .sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
}

async function getAllSisco() {
  if (isSql()) {
    const result = await pool.query(
      `SELECT id, codigo, momento, filtro, intensidad,
              pct_estresores, pct_sintomas, pct_afrontamiento, pct_global, nivel, fecha
       FROM sisco_respuestas
       ORDER BY fecha DESC`
    );
    return result.rows.map(mapSiscoRow);
  }
  return readJson(SISCO_FILE).slice().reverse();
}

function mapSiscoRow(r) {
  return {
    id: r.id,
    codigo: r.codigo,
    momento: r.momento,
    filtro: r.filtro,
    intensidad: r.intensidad,
    estresores: r.estresores_json ? JSON.parse(r.estresores_json) : r.estresores,
    sintomas: r.sintomas_json ? JSON.parse(r.sintomas_json) : r.sintomas,
    afrontamiento: r.afrontamiento_json ? JSON.parse(r.afrontamiento_json) : r.afrontamiento,
    pctEstresores: r.pct_estresores,
    pctSintomas: r.pct_sintomas,
    pctAfrontamiento: r.pct_afrontamiento,
    pctGlobal: r.pct_global,
    nivel: r.nivel,
    fecha: r.fecha
  };
}

// ---------- FORO ----------
async function insertForo({ alias, textoOriginal, textoPublico, censurado, ip }) {
  if (isSql()) {
    const result = await pool.query(
      `INSERT INTO foro_mensajes (alias, texto_original, texto_publico, censurado, ip_cliente)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, alias, texto_publico, censurado, fecha`,
      [alias, textoOriginal, textoPublico, !!censurado, ip || null]
    );
    const row = result.rows[0];
    return {
      id: row.id,
      alias: row.alias,
      text: row.texto_publico,
      censurado: !!row.censurado,
      date: row.fecha
    };
  }

  const list = readJson(FORO_FILE);
  const msg = {
    id: Date.now(),
    alias,
    text: textoPublico,
    censurado: !!censurado,
    date: new Date().toISOString()
  };
  list.unshift(msg);
  if (list.length > 200) list.length = 200;
  writeJson(FORO_FILE, list);
  return msg;
}

async function listForo(limit = 50) {
  if (isSql()) {
    const result = await pool.query(
      `SELECT id, alias, texto_publico, censurado, fecha
       FROM foro_mensajes
       WHERE activo = true
       ORDER BY fecha DESC
       LIMIT $1`,
      [limit]
    );
    return result.rows.map((r) => ({
      id: r.id,
      alias: r.alias,
      text: r.texto_publico,
      censurado: !!r.censurado,
      date: r.fecha
    }));
  }
  return readJson(FORO_FILE).slice(0, limit);
}

module.exports = {
  initDb,
  isSql,
  insertSisco,
  getSiscoByCodigo,
  getAllSisco,
  insertForo,
  listForo
};
