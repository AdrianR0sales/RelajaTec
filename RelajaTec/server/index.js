/**
- RelajaTEC – Backend
- - Inventario SISCO → SQL Server o JSON
- - Foro con censura de groserías (MX)
 */
const path = require("path");
const fs = require("fs");

// Cargar .env si existe (sin dependencia dotenv)
(function loadEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  fs.readFileSync(envPath, "utf8").split("\n").forEach((line) => {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) return;
    const key = m[1];
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'")))
      val = val.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = val;
  });
})();

const express = require("express");
const cors = require("cors");
const db = require("./db");
const { censurarTexto } = require("./profanity");

const app = express();
const PORT = process.env.PORT || 3000;
const STATIC_DIR = path.join(__dirname, "..");

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ---------- Protección del panel admin (HTTP Basic Auth) ----------
// Se configura con ADMIN_USER / ADMIN_PASSWORD como variables de entorno.
// Si no están definidas, el panel y el listado completo quedan bloqueados
// (nunca abiertos por accidente al desplegar en la nube).
function requireAdmin(req, res, next) {
  const expectedUser = process.env.ADMIN_USER;
  const expectedPass = process.env.ADMIN_PASSWORD;

  if (!expectedUser || !expectedPass) {
    return res
      .status(503)
      .send("Panel admin no disponible: falta configurar ADMIN_USER y ADMIN_PASSWORD en el servidor.");
  }

  const auth = req.headers.authorization || "";
  const [scheme, encoded] = auth.split(" ");
  if (scheme === "Basic" && encoded) {
    const decoded = Buffer.from(encoded, "base64").toString("utf8");
    const sep = decoded.indexOf(":");
    const user = decoded.slice(0, sep);
    const pass = decoded.slice(sep + 1);
    if (user === expectedUser && pass === expectedPass) {
      return next();
    }
  }

  res.set("WWW-Authenticate", 'Basic realm="RelajaTEC Admin"');
  return res.status(401).send("Autenticación requerida.");
}

// Debe ir ANTES de express.static para que de verdad bloquee admin-sisco.html
app.get(["/admin-sisco.html", "/admin-sisco"], requireAdmin, (_req, res) => {
  res.sendFile(path.join(STATIC_DIR, "admin-sisco.html"));
});

app.use(express.static(STATIC_DIR));

function meanPercent(values) {
  if (!values || !values.length) return null;
  const transformed = values.map((v) => Number(v) - 1);
  const mean = transformed.reduce((a, b) => a + b, 0) / transformed.length;
  return Math.round(mean * 25 * 10) / 10;
}

function nivelLabel(pct) {
  if (pct == null) return null;
  if (pct <= 33) return "Leve";
  if (pct <= 66) return "Moderado";
  return "Profundo";
}

// ---------- SISCO ----------
app.post("/api/sisco", async (req, res) => {
  try {
    const body = req.body || {};
    const codigo = String(body.codigo || "").trim().toUpperCase();
    const momento = body.momento === "post" ? "post" : "pre";
    const filtro = body.filtro === "no" ? "no" : "si";

    if (!codigo || codigo.length < 3) {
      return res.status(400).json({ ok: false, error: "Código de participante requerido." });
    }

    let record = {
      codigo,
      momento,
      filtro,
      fecha: new Date().toISOString(),
      ip: req.ip
    };

    if (filtro === "no") {
      record.nota = "Filtro negativo";
    } else {
      const intensidad = Number(body.intensidad);
      const estresores = Array.isArray(body.estresores) ? body.estresores.map(Number) : [];
      const sintomas = Array.isArray(body.sintomas) ? body.sintomas.map(Number) : [];
      const afrontamiento = Array.isArray(body.afrontamiento) ? body.afrontamiento.map(Number) : [];

      if (!intensidad || intensidad < 1 || intensidad > 5) {
        return res.status(400).json({ ok: false, error: "Intensidad inválida (1-5)." });
      }
      if (estresores.length < 6 || sintomas.length < 11 || afrontamiento.length < 4) {
        return res.status(400).json({ ok: false, error: "Faltan respuestas en alguna dimensión." });
      }

      record.intensidad = intensidad;
      record.estresores = estresores;
      record.sintomas = sintomas;
      record.afrontamiento = afrontamiento;
      record.pctEstresores = meanPercent(estresores);
      record.pctSintomas = meanPercent(sintomas);
      record.pctAfrontamiento = meanPercent(afrontamiento);
      record.pctGlobal = meanPercent([...estresores, ...sintomas, ...afrontamiento]);
      record.nivel = nivelLabel(record.pctGlobal);
    }

    const saved = await db.insertSisco(record);
    res.json({ ok: true, record, storage: saved.storage });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Error al guardar SISCO." });
  }
});

app.get("/api/sisco/:codigo", async (req, res) => {
  try {
    const records = await db.getSiscoByCodigo(req.params.codigo);
    const pre = [...records].reverse().find((r) => r.momento === "pre") || null;
    const post = [...records].reverse().find((r) => r.momento === "post") || null;
    let comparacion = null;
    if (pre && post && pre.pctGlobal != null && post.pctGlobal != null) {
      comparacion = {
        globalPre: pre.pctGlobal,
        globalPost: post.pctGlobal,
        diferencia: Math.round((post.pctGlobal - pre.pctGlobal) * 10) / 10,
        mejoro: post.pctGlobal < pre.pctGlobal
      };
    }
    res.json({
      ok: true,
      codigo: String(req.params.codigo).toUpperCase(),
      total: records.length,
      pre,
      post,
      historial: records,
      comparacion
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Error al consultar." });
  }
});

app.get("/api/sisco", requireAdmin, async (_req, res) => {
  try {
    const records = await db.getAllSisco();
    res.json({
      ok: true,
      resumen: {
        total: records.length,
        pre: records.filter((r) => r.momento === "pre").length,
        post: records.filter((r) => r.momento === "post").length,
        conFiltroNo: records.filter((r) => r.filtro === "no").length
      },
      records,
      storage: db.isSql() ? "postgres" : "json"
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Error al listar." });
  }
});

// ---------- FORO ----------
app.get("/api/foro", async (_req, res) => {
  try {
    const posts = await db.listForo(50);
    res.json({ ok: true, posts, storage: db.isSql() ? "postgres" : "json" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Error al cargar el foro." });
  }
});

app.post("/api/foro", async (req, res) => {
  try {
    const body = req.body || {};
    let alias = String(body.alias || "Anónimo").trim().slice(0, 30) || "Anónimo";
    let texto = String(body.text || body.texto || "").trim();

    if (!texto) {
      return res.status(400).json({ ok: false, error: "Escribe un mensaje." });
    }
    if (texto.length > 1000) {
      return res.status(400).json({ ok: false, error: "Máximo 1000 caracteres." });
    }

    // Censura también en el alias
    const aliasC = censurarTexto(alias);
    alias = aliasC.limpio;
    const textoC = censurarTexto(texto);

    const msg = await db.insertForo({
      alias,
      textoOriginal: texto,
      textoPublico: textoC.limpio,
      censurado: textoC.censurado || aliasC.censurado,
      ip: req.ip
    });

    res.json({
      ok: true,
      post: msg,
      censurado: textoC.censurado || aliasC.censurado,
      aviso: textoC.censurado
        ? "Algunas palabras se ocultaron para cuidar el espacio de apoyo."
        : null
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Error al publicar." });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "RelajaTEC API",
    storage: db.isSql() ? "postgres" : "json",
    time: new Date().toISOString()
  });
});

// ---------- RUTAS DE PÁGINAS HTML ----------
const paginas = [
  "index.html",
  "respiracion.html",
  "meditacion.html",
  "musica.html",
  "foro.html",
  "articulos.html",
  "sisco.html",
  "ayuda.html",
  "encuesta.html",
  "cisco.html"
];

for (const archivo of paginas) {
  const rutaLimpia = "/" + archivo.replace(".html", "");
  app.get([rutaLimpia, "/" + archivo], (_req, res) => {
    const rutaArchivo = path.join(STATIC_DIR, archivo);
    if (fs.existsSync(rutaArchivo)) {
      return res.sendFile(rutaArchivo);
    }
    res.status(404).send(`No se encontró el archivo ${archivo}`);
  });
}

// Respaldo para rutas con espacios o mayúsculas (ej. "/ musica")
app.use((req, res, next) => {
  const limpio = decodeURIComponent(req.path).trim().toLowerCase().replace(/^\/+/, "");
  if (!limpio || limpio.startsWith("api/")) return next();
  const candidato = limpio.endsWith(".html") ? limpio : `${limpio}.html`;
  // No dejar que esta ruta de respaldo sirva el panel admin sin autenticación
  if (candidato === "admin-sisco.html") {
    return requireAdmin(req, res, () => {
      res.sendFile(path.join(STATIC_DIR, "admin-sisco.html"));
    });
  }
  const rutaCompleta = path.join(STATIC_DIR, candidato);
  if (fs.existsSync(rutaCompleta)) {
    return res.sendFile(rutaCompleta);
  }
  next();
});

async function start() {
  await db.initDb();
  app.listen(PORT, () => {
    console.log(`RelajaTEC en http://localhost:${PORT}`);
    console.log(`Almacenamiento: ${db.isSql() ? "SQL Server" : "JSON local"}`);
  });
}

start().catch((e) => {
  console.error(e);
  process.exit(1);
});