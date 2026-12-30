IF OBJECT_ID(N'dbo.website_visits', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.website_visits (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        ip_address NVARCHAR(100) NULL,
        country NVARCHAR(100) NULL,
        region NVARCHAR(100) NULL,
        city NVARCHAR(100) NULL,
        latitude FLOAT NULL,
        longitude FLOAT NULL,
        user_agent NVARCHAR(500) NULL,
        page NVARCHAR(500) NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF OBJECT_ID(N'dbo.ai_chat_messages', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ai_chat_messages (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        ip_address NVARCHAR(100) NOT NULL,
        sender NVARCHAR(10) NOT NULL,
        message NVARCHAR(MAX) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT ck_ai_chat_sender CHECK (sender IN ('user', 'bot'))
    );
END;
GO

IF OBJECT_ID(N'dbo.ai_project_requests', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ai_project_requests (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        ip_address NVARCHAR(100) NOT NULL,
        requirement NVARCHAR(MAX) NOT NULL,
        email NVARCHAR(320) NULL,
        phone NVARCHAR(100) NULL,
        name NVARCHAR(200) NULL,
        technology NVARCHAR(500) NULL,
        budget NVARCHAR(500) NULL,
        status NVARCHAR(30) NOT NULL DEFAULT 'pending',
        created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF OBJECT_ID(N'dbo.contact_requests', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.contact_requests (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(200) NOT NULL,
        email NVARCHAR(320) NOT NULL,
        phone NVARCHAR(100) NULL,
        company NVARCHAR(200) NULL,
        service NVARCHAR(200) NOT NULL,
        budget NVARCHAR(200) NULL,
        timeline NVARCHAR(200) NULL,
        message NVARCHAR(MAX) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO
