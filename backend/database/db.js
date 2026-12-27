
const { DatabaseSync } = require("node:sqlite");
const path = require("path");

// ============================================
// DATABASE CONNECTION
// ============================================

const databasePath = path.join(__dirname, "studymate.db");

const db = new DatabaseSync(databasePath);

// Enable foreign-key enforcement
db.exec("PRAGMA foreign_keys = ON;");

// ============================================
// CHAT HISTORY TABLE
// ============================================

// Create chats table FIRST
db.exec(`
    CREATE TABLE IF NOT EXISTS chats (
        chat_id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    );
`);

// ============================================
// DOCUMENTS TABLE AND MIGRATION
// ============================================

// Check whether documents table exists
const documentsTableExists = db.prepare(`
    SELECT name
    FROM sqlite_master
    WHERE type = 'table'
    AND name = 'documents'
`).get();

if (!documentsTableExists) {

    // Create new documents table with foreign key
    db.exec(`
        CREATE TABLE documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            document_id TEXT UNIQUE NOT NULL,
            chat_id TEXT NOT NULL,
            file_name TEXT NOT NULL,
            file_path TEXT NOT NULL,
            extracted_text TEXT NOT NULL,
            page_count INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

            FOREIGN KEY (chat_id)
            REFERENCES chats(chat_id)
            ON DELETE CASCADE
        );
    `);

    console.log("Documents table created.");

} else {

    // Check whether the foreign key already exists
    const foreignKeys = db.prepare(`
        PRAGMA foreign_key_list(documents)
    `).all();

    const hasChatForeignKey = foreignKeys.some(
        (fk) => fk.from === "chat_id" && fk.table === "chats"
    );

    // Migrate only if the foreign key is missing
    if (!hasChatForeignKey) {

        console.log("Starting documents foreign-key migration...");

        db.exec("BEGIN TRANSACTION;");

        try {

            // Create replacement table
            db.exec(`
                CREATE TABLE documents_new (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    document_id TEXT UNIQUE NOT NULL,
                    chat_id TEXT NOT NULL,
                    file_name TEXT NOT NULL,
                    file_path TEXT NOT NULL,
                    extracted_text TEXT NOT NULL,
                    page_count INTEGER DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

                    FOREIGN KEY (chat_id)
                    REFERENCES chats(chat_id)
                    ON DELETE CASCADE
                );
            `);

            // Copy all existing records
            db.exec(`
                INSERT INTO documents_new (
                    id,
                    document_id,
                    chat_id,
                    file_name,
                    file_path,
                    extracted_text,
                    page_count,
                    created_at
                )
                SELECT
                    id,
                    document_id,
                    chat_id,
                    file_name,
                    file_path,
                    extracted_text,
                    page_count,
                    created_at
                FROM documents;
            `);

            // Replace old table
            db.exec(`
                DROP TABLE documents;

                ALTER TABLE documents_new
                RENAME TO documents;
            `);

            // Recreate index
            db.exec(`
                CREATE INDEX idx_documents_chat_id
                ON documents(chat_id);
            `);

            // Verify foreign-key consistency before committing
            const violations = db.prepare(`
                PRAGMA foreign_key_check
            `).all();

            if (violations.length > 0) {
                throw new Error(
                    "Foreign-key violations detected during migration."
                );
            }

            db.exec("COMMIT;");

            console.log("Documents foreign-key migration completed.");

        } catch (error) {

            db.exec("ROLLBACK;");

            console.error("Documents migration failed:", error);

            throw error;
        }
    } else {
        console.log("Documents foreign key already exists.");
    }
}

// Ensure documents index exists
db.exec(`
    CREATE INDEX IF NOT EXISTS idx_documents_chat_id
    ON documents(chat_id);
`);

// ============================================
// MESSAGES TABLE
// ============================================

db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
        message_id TEXT PRIMARY KEY,
        chat_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        attachment TEXT,
        created_at TEXT NOT NULL,

        FOREIGN KEY (chat_id)
        REFERENCES chats(chat_id)
        ON DELETE CASCADE
    );
`);

// Improve message retrieval speed
db.exec(`
    CREATE INDEX IF NOT EXISTS idx_messages_chat_id
    ON messages(chat_id);
`);


// ============================================
// USERS AND SESSIONS TABLES
// ============================================

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        user_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
        session_id_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL,

        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id
    ON sessions(user_id);

    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at
    ON sessions(expires_at);
`);

// ============================================
// CHAT USER OWNERSHIP MIGRATION
// ============================================

const chatColumns = db.prepare(`
    PRAGMA table_info(chats)
`).all();

const hasUserIdColumn = chatColumns.some(
    column => column.name === "user_id"
);

if (!hasUserIdColumn) {
    console.log("Starting chat ownership migration...");

    const owner = db.prepare(`
        SELECT user_id
        FROM users
        WHERE email = ?
    `).get("testuser@studymate.local");

    if (!owner) {
        throw new Error(
            "Chat ownership migration stopped: target user account not found."
        );
    }

    db.exec("BEGIN TRANSACTION;");

    try {
        // Add user ownership to existing chats.
        db.exec(`
            ALTER TABLE chats
            ADD COLUMN user_id TEXT
            REFERENCES users(user_id)
            ON DELETE CASCADE;
        `);

        // Assign all existing chats to the selected account.
        db.prepare(`
            UPDATE chats
            SET user_id = ?
            WHERE user_id IS NULL
        `).run(owner.user_id);

        // Verify that no existing chat remains unassigned.
        const unassignedChats = db.prepare(`
            SELECT COUNT(*) AS count
            FROM chats
            WHERE user_id IS NULL
        `).get();

        if (unassignedChats.count !== 0) {
            throw new Error(
                "Some existing chats could not be assigned."
            );
        }

        // Add an index for user-specific chat queries.
        db.exec(`
            CREATE INDEX IF NOT EXISTS idx_chats_user_id
            ON chats(user_id);
        `);

        db.exec("COMMIT;");

        console.log("Chat ownership migration completed.");
        console.log("Existing chats assigned to:", owner.user_id);

    } catch (error) {
        db.exec("ROLLBACK;");

        console.error("Chat ownership migration failed:", error);

        throw error;
    }

} else {
    console.log("Chat ownership column already exists.");
}

// ============================================
// INITIALIZATION COMPLETE
// ============================================

console.log("Chat history tables initialized.");
console.log("StudyMate AI database connected successfully.");

module.exports = db;
