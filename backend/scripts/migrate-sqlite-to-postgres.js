
require("dotenv").config();

const { Pool } = require("pg");
const sqliteDb = require("../database/db");

// ============================================
// POSTGRESQL CONNECTION
// ============================================

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing from backend/.env");
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    },
    connectionTimeoutMillis: 15000
});

// ============================================
// MIGRATION FUNCTION
// ============================================

async function migrateDatabase() {
    const client = await pool.connect();

    try {
        console.log("Starting SQLite to PostgreSQL migration...");

        // Read existing SQLite records.
        const users = sqliteDb.prepare(
            "SELECT * FROM users"
        ).all();

        const chats = sqliteDb.prepare(
            "SELECT * FROM chats"
        ).all();

        const sessions = sqliteDb.prepare(
            "SELECT * FROM sessions"
        ).all();

        const messages = sqliteDb.prepare(
            "SELECT * FROM messages"
        ).all();

        const documents = sqliteDb.prepare(
            "SELECT * FROM documents"
        ).all();

        const sourceCounts = {
            users: users.length,
            chats: chats.length,
            sessions: sessions.length,
            messages: messages.length,
            documents: documents.length
        };

        console.log("SQLite source records:", sourceCounts);

        await client.query("BEGIN");

        // Ensure destination tables are empty.
        for (const table of Object.keys(sourceCounts)) {
            const result = await client.query(
                `SELECT COUNT(*)::int AS count FROM public.${table}`
            );

            if (result.rows[0].count !== 0) {
                throw new Error(
                    `Destination table ${table} is not empty. Migration stopped.`
                );
            }
        }

        // Helper for parameterized inserts.
        async function insertRows(table, columns, rows) {
            for (const row of rows) {
                const values = columns.map(column => row[column]);

                const placeholders = columns
                    .map((_, index) => `$${index + 1}`)
                    .join(", ");

                const query = `
                    INSERT INTO public.${table}
                    (${columns.join(", ")})
                    VALUES (${placeholders})
                `;

                await client.query(query, values);
            }

            console.log(`${table}: ${rows.length} records inserted.`);
        }

        // 1. Users
        await insertRows(
            "users",
            ["user_id", "name", "email", "password_hash", "created_at"],
            users
        );

        // 2. Chats
        await insertRows(
            "chats",
            ["chat_id", "title", "created_at", "updated_at", "user_id"],
            chats
        );

        // 3. Sessions
        await insertRows(
            "sessions",
            ["session_id_hash", "user_id", "expires_at", "created_at"],
            sessions
        );

        // 4. Messages
        await insertRows(
            "messages",
            [
                "message_id",
                "chat_id",
                "role",
                "content",
                "attachment",
                "created_at"
            ],
            messages
        );

        // 5. Documents
        await insertRows(
            "documents",
            [
                "id",
                "document_id",
                "chat_id",
                "file_name",
                "file_path",
                "extracted_text",
                "page_count",
                "created_at"
            ],
            documents
        );

        // Synchronize documents identity sequence.
        await client.query(`
            SELECT setval(
                pg_get_serial_sequence('public.documents', 'id'),
                COALESCE(MAX(id), 1),
                COUNT(*) > 0
            )
            FROM public.documents;
        `);

        // Verify destination record counts.
        for (const [table, expectedCount] of Object.entries(sourceCounts)) {
            const result = await client.query(
                `SELECT COUNT(*)::int AS count FROM public.${table}`
            );

            const actualCount = result.rows[0].count;

            if (actualCount !== expectedCount) {
                throw new Error(
                    `${table} count mismatch: expected ${expectedCount}, got ${actualCount}`
                );
            }
        }

        await client.query("COMMIT");

        console.log("--------------------------------");
        console.log("MIGRATION COMPLETED SUCCESSFULLY");
        console.log("Verified record counts:", sourceCounts);
        console.log("--------------------------------");

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Migration failed:", error.message);
        console.error("PostgreSQL transaction rolled back.");

        throw error;

    } finally {
        client.release();
    }
}

// ============================================
// EXECUTION
// ============================================

migrateDatabase()
    .catch(() => {
        process.exitCode = 1;
    })
    .finally(async () => {
        sqliteDb.close();
        await pool.end();
    });
