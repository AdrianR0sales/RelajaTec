-- RelajaTEC - Script para SQL Server (SSMS)
-- Ejecutar en SQL Server Management Studio conectado a tu instancia

IF DB_ID(N'RelajaTec') IS NULL
    CREATE DATABASE RelajaTec;
GO

USE RelajaTec;
GO

-- Tabla: respuestas del Inventario SISCO
IF OBJECT_ID(N'dbo.SiscoRespuestas', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SiscoRespuestas (
        Id              BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        Codigo          NVARCHAR(30)  NOT NULL,
        Momento         VARCHAR(10)   NOT NULL CHECK (Momento IN ('pre','post')),
        Filtro          VARCHAR(5)    NOT NULL CHECK (Filtro IN ('si','no')),
        Intensidad      TINYINT       NULL,
        EstresoresJson  NVARCHAR(MAX) NULL,
        SintomasJson    NVARCHAR(MAX) NULL,
        AfrontamientoJson NVARCHAR(MAX) NULL,
        PctEstresores   DECIMAL(5,1)  NULL,
        PctSintomas     DECIMAL(5,1)  NULL,
        PctAfrontamiento DECIMAL(5,1) NULL,
        PctGlobal       DECIMAL(5,1)  NULL,
        Nivel           NVARCHAR(20)  NULL,
        Fecha           DATETIME2     NOT NULL CONSTRAINT DF_Sisco_Fecha DEFAULT SYSUTCDATETIME(),
        IpCliente       NVARCHAR(64)  NULL
    );

    CREATE INDEX IX_Sisco_Codigo ON dbo.SiscoRespuestas (Codigo);
    CREATE INDEX IX_Sisco_Momento ON dbo.SiscoRespuestas (Momento);
END
GO

-- Tabla: mensajes del foro
IF OBJECT_ID(N'dbo.ForoMensajes', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ForoMensajes (
        Id              BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        Alias           NVARCHAR(40)  NOT NULL,
        TextoOriginal   NVARCHAR(1000) NOT NULL,
        TextoPublico    NVARCHAR(1000) NOT NULL,
        Censurado       BIT           NOT NULL CONSTRAINT DF_Foro_Censurado DEFAULT 0,
        Fecha           DATETIME2     NOT NULL CONSTRAINT DF_Foro_Fecha DEFAULT SYSUTCDATETIME(),
        IpCliente       NVARCHAR(64)  NULL,
        Activo          BIT           NOT NULL CONSTRAINT DF_Foro_Activo DEFAULT 1
    );

    CREATE INDEX IX_Foro_Fecha ON dbo.ForoMensajes (Fecha DESC);
END
GO

PRINT 'Base RelajaTec lista: tablas SiscoRespuestas y ForoMensajes.';
GO
