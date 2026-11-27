-- RelajaTEC - Script para Postgres (Neon, Supabase, etc.)
-- Ejecutar en el "SQL editor" del panel de Neon/Supabase, ya conectado a tu base.

-- Tabla: respuestas del Inventario SISCO
CREATE TABLE IF NOT EXISTS sisco_respuestas (
    id                  BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(30)   NOT NULL,
    momento             VARCHAR(10)   NOT NULL CHECK (momento IN ('pre','post')),
    filtro              VARCHAR(5)    NOT NULL CHECK (filtro IN ('si','no')),
    intensidad          SMALLINT      NULL,
    estresores_json     TEXT          NULL,
    sintomas_json       TEXT          NULL,
    afrontamiento_json  TEXT          NULL,
    pct_estresores      NUMERIC(5,1)  NULL,
    pct_sintomas        NUMERIC(5,1)  NULL,
    pct_afrontamiento   NUMERIC(5,1)  NULL,
    pct_global          NUMERIC(5,1)  NULL,
    nivel               VARCHAR(20)   NULL,
    fecha               TIMESTAMPTZ   NOT NULL DEFAULT now(),
    ip_cliente          VARCHAR(64)   NULL
);

CREATE INDEX IF NOT EXISTS ix_sisco_codigo ON sisco_respuestas (codigo);
CREATE INDEX IF NOT EXISTS ix_sisco_momento ON sisco_respuestas (momento);

-- Tabla: mensajes del foro
CREATE TABLE IF NOT EXISTS foro_mensajes (
    id              BIGSERIAL PRIMARY KEY,
    alias           VARCHAR(40)   NOT NULL,
    texto_original  VARCHAR(1000) NOT NULL,
    texto_publico   VARCHAR(1000) NOT NULL,
    censurado       BOOLEAN       NOT NULL DEFAULT false,
    fecha           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    ip_cliente      VARCHAR(64)   NULL,
    activo          BOOLEAN       NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS ix_foro_fecha ON foro_mensajes (fecha DESC);
