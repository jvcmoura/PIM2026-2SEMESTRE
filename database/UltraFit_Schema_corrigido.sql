-- =========================================================
-- ULTRA FIT ACADEMIA - Script de Banco de Dados (SQL Server)
-- PIM IV - Versao segura para execucao repetida
-- =========================================================

-- Cria o banco somente se ele ainda nao existir
IF DB_ID(N'UltraFitDB') IS NULL
    CREATE DATABASE UltraFitDB;
GO

USE UltraFitDB;
GO

-- =========================================================
-- TABELAS: cria somente as que ainda nao existem
-- =========================================================

IF OBJECT_ID(N'dbo.Planos', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Planos (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        NomePlano NVARCHAR(100) NOT NULL,
        Valor DECIMAL(10,2) NOT NULL,
        DuracaoMeses INT NOT NULL,
        Ativo BIT NOT NULL DEFAULT 1
    );
END
GO

IF OBJECT_ID(N'dbo.Professores', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Professores (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Nome NVARCHAR(150) NOT NULL,
        Email NVARCHAR(150) NOT NULL UNIQUE,
        SenhaHash NVARCHAR(255) NOT NULL,
        Especialidade NVARCHAR(100) NULL,
        Telefone NVARCHAR(20) NULL,
        Horario NVARCHAR(100) NULL,
        DataCadastro DATETIME NOT NULL DEFAULT GETDATE()
    );
END
GO

IF OBJECT_ID(N'dbo.Alunos', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Alunos (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Nome NVARCHAR(150) NOT NULL,
        Email NVARCHAR(150) NOT NULL UNIQUE,
        SenhaHash NVARCHAR(255) NOT NULL,
        Telefone NVARCHAR(20) NULL,
        DataCadastro DATETIME NOT NULL DEFAULT GETDATE(),
        Status NVARCHAR(20) NOT NULL DEFAULT 'Ativo'
    );
END
GO

IF OBJECT_ID(N'dbo.Matriculas', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Matriculas (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        AlunoId INT NOT NULL,
        PlanoId INT NOT NULL,
        DataInicio DATE NOT NULL,
        DataFim DATE NOT NULL,
        Status NVARCHAR(20) NOT NULL DEFAULT 'Ativa',
        CONSTRAINT FK_Matriculas_Alunos FOREIGN KEY (AlunoId) REFERENCES dbo.Alunos(Id),
        CONSTRAINT FK_Matriculas_Planos FOREIGN KEY (PlanoId) REFERENCES dbo.Planos(Id)
    );
END
GO

IF OBJECT_ID(N'dbo.Pagamentos', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Pagamentos (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        AlunoId INT NOT NULL,
        MatriculaId INT NOT NULL,
        Valor DECIMAL(10,2) NOT NULL,
        DataVencimento DATE NOT NULL,
        DataPagamento DATE NULL,
        Status NVARCHAR(20) NOT NULL DEFAULT 'Pendente',
        CONSTRAINT FK_Pagamentos_Alunos FOREIGN KEY (AlunoId) REFERENCES dbo.Alunos(Id),
        CONSTRAINT FK_Pagamentos_Matriculas FOREIGN KEY (MatriculaId) REFERENCES dbo.Matriculas(Id)
    );
END
GO

IF OBJECT_ID(N'dbo.AvaliacoesFisicas', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.AvaliacoesFisicas (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        AlunoId INT NOT NULL,
        Peso DECIMAL(5,2) NOT NULL,
        Altura DECIMAL(4,2) NOT NULL,
        IMC AS (Peso / NULLIF(Altura * Altura, 0)) PERSISTED,
        DataAvaliacao DATE NOT NULL DEFAULT GETDATE(),
        CONSTRAINT FK_Avaliacoes_Alunos FOREIGN KEY (AlunoId) REFERENCES dbo.Alunos(Id)
    );
END
GO

IF OBJECT_ID(N'dbo.Checkins', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Checkins (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        AlunoId INT NOT NULL,
        DataHora DATETIME NOT NULL DEFAULT GETDATE(),
        CONSTRAINT FK_Checkins_Alunos FOREIGN KEY (AlunoId) REFERENCES dbo.Alunos(Id)
    );
END
GO

-- =========================================================
-- PROCEDURES: cria ou atualiza, sem erro se ja existirem
-- =========================================================

CREATE OR ALTER PROCEDURE dbo.sp_RegistrarPagamento
    @PagamentoId INT,
    @DataPagamento DATE
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Pagamentos
    SET DataPagamento = @DataPagamento,
        Status = 'Pago'
    WHERE Id = @PagamentoId;

    DECLARE @AlunoId INT;
    SELECT @AlunoId = AlunoId
    FROM dbo.Pagamentos
    WHERE Id = @PagamentoId;

    IF @AlunoId IS NOT NULL
       AND NOT EXISTS (
            SELECT 1
            FROM dbo.Pagamentos
            WHERE AlunoId = @AlunoId
              AND Status = 'Atrasado'
       )
    BEGIN
        UPDATE dbo.Alunos
        SET Status = 'Ativo'
        WHERE Id = @AlunoId;
    END
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_CalcularInadimplencia
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        a.Id AS AlunoId,
        a.Nome,
        a.Email,
        SUM(p.Valor) AS TotalEmAtraso,
        COUNT(p.Id) AS QuantidadeParcelasAtrasadas
    FROM dbo.Alunos a
    INNER JOIN dbo.Pagamentos p ON p.AlunoId = a.Id
    WHERE p.Status = 'Atrasado'
    GROUP BY a.Id, a.Nome, a.Email
    ORDER BY TotalEmAtraso DESC;
END
GO

-- =========================================================
-- TRIGGER: cria ou atualiza, sem erro se ja existir
-- =========================================================

CREATE OR ALTER TRIGGER dbo.trg_MarcarInadimplencia
ON dbo.Pagamentos
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE p
    SET p.Status = 'Atrasado'
    FROM dbo.Pagamentos p
    INNER JOIN inserted i ON p.Id = i.Id
    WHERE i.DataPagamento IS NULL
      AND i.DataVencimento < CAST(GETDATE() AS DATE)
      AND i.Status <> 'Pago';

    UPDATE a
    SET a.Status = 'Inadimplente'
    FROM dbo.Alunos a
    INNER JOIN inserted i ON a.Id = i.AlunoId
    WHERE i.DataPagamento IS NULL
      AND i.DataVencimento < CAST(GETDATE() AS DATE)
      AND i.Status <> 'Pago';
END
GO

-- =========================================================
-- DADOS DE TESTE: insere somente se ainda nao existirem
-- =========================================================

IF NOT EXISTS (SELECT 1 FROM dbo.Planos WHERE NomePlano = 'Mensal Básico')
    INSERT INTO dbo.Planos (NomePlano, Valor, DuracaoMeses)
    VALUES ('Mensal Básico', 99.90, 1);

IF NOT EXISTS (SELECT 1 FROM dbo.Planos WHERE NomePlano = 'Trimestral')
    INSERT INTO dbo.Planos (NomePlano, Valor, DuracaoMeses)
    VALUES ('Trimestral', 269.90, 3);

IF NOT EXISTS (SELECT 1 FROM dbo.Planos WHERE NomePlano = 'Anual')
    INSERT INTO dbo.Planos (NomePlano, Valor, DuracaoMeses)
    VALUES ('Anual', 899.90, 12);

-- Planos oferecidos no site (tela de cadastro): mensais, por nível de serviço
IF NOT EXISTS (SELECT 1 FROM dbo.Planos WHERE NomePlano = N'Básico')
    INSERT INTO dbo.Planos (NomePlano, Valor, DuracaoMeses)
    VALUES (N'Básico', 79.00, 1);

IF NOT EXISTS (SELECT 1 FROM dbo.Planos WHERE NomePlano = N'Premium')
    INSERT INTO dbo.Planos (NomePlano, Valor, DuracaoMeses)
    VALUES (N'Premium', 109.00, 1);

IF NOT EXISTS (SELECT 1 FROM dbo.Planos WHERE NomePlano = N'Ultra')
    INSERT INTO dbo.Planos (NomePlano, Valor, DuracaoMeses)
    VALUES (N'Ultra', 149.00, 1);
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Professores WHERE Email = 'carlos.mendes@ultrafit.com')
    INSERT INTO dbo.Professores (Nome, Email, SenhaHash, Especialidade, Telefone, Horario)
    VALUES ('Carlos Mendes', 'carlos.mendes@ultrafit.com', 'HASH_AQUI', 'Musculação', '11999990001', '06:00-14:00');

IF NOT EXISTS (SELECT 1 FROM dbo.Professores WHERE Email = 'fernanda.lima@ultrafit.com')
    INSERT INTO dbo.Professores (Nome, Email, SenhaHash, Especialidade, Telefone, Horario)
    VALUES ('Fernanda Lima', 'fernanda.lima@ultrafit.com', 'HASH_AQUI', 'Funcional', '11999990002', '14:00-22:00');
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Alunos WHERE Email = 'ana.souza@email.com')
    INSERT INTO dbo.Alunos (Nome, Email, SenhaHash, Telefone)
    VALUES ('Ana Souza', 'ana.souza@email.com', 'HASH_AQUI', '11988880001');

IF NOT EXISTS (SELECT 1 FROM dbo.Alunos WHERE Email = 'bruno.alves@email.com')
    INSERT INTO dbo.Alunos (Nome, Email, SenhaHash, Telefone)
    VALUES ('Bruno Alves', 'bruno.alves@email.com', 'HASH_AQUI', '11988880002');
GO

-- Matriculas: localiza os IDs pelos dados, sem presumir que sejam 1 e 2
DECLARE @AlunoAna INT, @AlunoBruno INT, @PlanoMensal INT, @PlanoTrimestral INT;

SELECT @AlunoAna = Id FROM dbo.Alunos WHERE Email = 'ana.souza@email.com';
SELECT @AlunoBruno = Id FROM dbo.Alunos WHERE Email = 'bruno.alves@email.com';
SELECT @PlanoMensal = Id FROM dbo.Planos WHERE NomePlano = 'Mensal Básico';
SELECT @PlanoTrimestral = Id FROM dbo.Planos WHERE NomePlano = 'Trimestral';

IF NOT EXISTS (
    SELECT 1 FROM dbo.Matriculas
    WHERE AlunoId = @AlunoAna AND PlanoId = @PlanoMensal
      AND DataInicio = '2026-08-01' AND DataFim = '2026-09-01'
)
    INSERT INTO dbo.Matriculas (AlunoId, PlanoId, DataInicio, DataFim)
    VALUES (@AlunoAna, @PlanoMensal, '2026-08-01', '2026-09-01');

IF NOT EXISTS (
    SELECT 1 FROM dbo.Matriculas
    WHERE AlunoId = @AlunoBruno AND PlanoId = @PlanoTrimestral
      AND DataInicio = '2026-07-01' AND DataFim = '2026-10-01'
)
    INSERT INTO dbo.Matriculas (AlunoId, PlanoId, DataInicio, DataFim)
    VALUES (@AlunoBruno, @PlanoTrimestral, '2026-07-01', '2026-10-01');
GO

-- Pagamentos: evita inserir novamente as mesmas parcelas
DECLARE @MatriculaAna INT, @MatriculaBruno INT, @AlunoAnaPag INT, @AlunoBrunoPag INT;

SELECT @AlunoAnaPag = Id FROM dbo.Alunos WHERE Email = 'ana.souza@email.com';
SELECT @AlunoBrunoPag = Id FROM dbo.Alunos WHERE Email = 'bruno.alves@email.com';

SELECT TOP (1) @MatriculaAna = Id
FROM dbo.Matriculas
WHERE AlunoId = @AlunoAnaPag AND DataInicio = '2026-08-01' AND DataFim = '2026-09-01'
ORDER BY Id;

SELECT TOP (1) @MatriculaBruno = Id
FROM dbo.Matriculas
WHERE AlunoId = @AlunoBrunoPag AND DataInicio = '2026-07-01' AND DataFim = '2026-10-01'
ORDER BY Id;

IF NOT EXISTS (
    SELECT 1 FROM dbo.Pagamentos
    WHERE MatriculaId = @MatriculaAna AND DataVencimento = '2026-09-05'
)
    INSERT INTO dbo.Pagamentos (AlunoId, MatriculaId, Valor, DataVencimento)
    VALUES (@AlunoAnaPag, @MatriculaAna, 99.90, '2026-09-05');

IF NOT EXISTS (
    SELECT 1 FROM dbo.Pagamentos
    WHERE MatriculaId = @MatriculaBruno AND DataVencimento = '2026-08-01'
)
    INSERT INTO dbo.Pagamentos (AlunoId, MatriculaId, Valor, DataVencimento)
    VALUES (@AlunoBrunoPag, @MatriculaBruno, 269.90, '2026-08-01');
GO

-- =========================================================
-- TESTES RAPIDOS
-- =========================================================
-- EXEC dbo.sp_CalcularInadimplencia;
-- SELECT * FROM dbo.Planos;
-- SELECT * FROM dbo.Professores;
-- SELECT * FROM dbo.Alunos;
-- SELECT * FROM dbo.Matriculas;
-- SELECT * FROM dbo.Pagamentos;
-- SELECT * FROM dbo.AvaliacoesFisicas;
-- SELECT * FROM dbo.Checkins;
