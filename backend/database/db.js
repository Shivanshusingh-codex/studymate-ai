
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
// INITIALIZATION COMPLETE
// ============================================

console.log("Chat history tables initialized.");
console.log("StudyMate AI database connected successfully.");

module.exports = db;
