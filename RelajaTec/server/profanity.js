/**
 * Filtro de lenguaje ofensivo (español de México) para el foro RelajaTEC.
 * Sustituye coincidencias por asteriscos conservando la longitud aproximada.
 * No es exhaustivo; se puede ampliar la lista GROSERIAS.
 */

const GROSERIAS = [
  // comunes MX / LATAM (formas base; se expanden con variantes)
  "puto", "puta", "putos", "putas", "put@", "ptm", "ptmda",
  "pendejo", "pendeja", "pendejos", "pendejas", "pndj",
  "cabron", "cabrón", "cabrona", "cabrones", "cabronas",
  "mierda", "mrd", "chingar", "chingada", "chingado", "chingados",
  "chingas", "chingue", "chingues", "vchng", "vchinga",
  "verga", "vrga", "vergudo", "verguda",
  "pinche", "pinches", "pnche",
  "culero", "culera", "culeros", "culeras",
  "hijo de puta", "hija de puta", "hjdp", "hdp",
  "la chingada", "a la chingada", "vete a la chingada",
  "no mames", "no mamés", "nmms", "nmm",
  "mamón", "mamon", "mamona",
  "joto", "jota", "jotos",
  "maricón", "maricon", "marica",
  "coño", "coños",
  "carajo", "carajos",
  "idiota", "imbecil", "imbécil", "estupido", "estúpido", "estupida", "estúpida",
  "gilipollas", "gonorrea",
  "perra", "perras", "zorra", "zorras",
  "nalgas", // borderline; se puede quitar si es demasiado agresivo
  "coger", // en MX a veces ofensivo en contexto sexual; puede generar falsos positivos
];

// Variantes con espacios o caracteres intercalados típicos de evasión simple
function normalizar(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quitar acentos
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/@/g, "a")
    .replace(/\$/g, "s");
}

function escaparRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * @param {string} texto
 * @returns {{ limpio: string, censurado: boolean, coincidencias: number }}
 */
function censurarTexto(texto) {
  const original = String(texto || "");
  let limpio = original;
  let coincidencias = 0;

  // Ordenar por longitud descendente para frases primero
  const lista = [...GROSERIAS].sort((a, b) => b.length - a.length);

  for (const palabra of lista) {
    const base = normalizar(palabra);
    if (base.length < 2) continue;

    // Permitir caracteres no alfabéticos entre letras (p.e. p.u.t.o, p u t o)
    const pattern = base
      .split("")
      .map(escaparRegex)
      .join("[\\W_]*");

    const re = new RegExp(pattern, "gi");
    limpio = limpio.replace(re, (match) => {
      coincidencias++;
      if (match.length <= 2) return "*".repeat(match.length);
      return match[0] + "*".repeat(Math.max(1, match.length - 2)) + match[match.length - 1];
    });
  }

  return {
    limpio,
    censurado: coincidencias > 0,
    coincidencias
  };
}

module.exports = { censurarTexto, GROSERIAS };
