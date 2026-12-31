
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");
const pool = require("../database/postgres");

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }
);

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET;

async function migratePDFs() {
    if (
        !process.env.SUPABASE_URL ||
        !process.env.SUPABASE_SERVICE_ROLE_KEY ||
        !BUCKET
    ) {
        throw new Error("Supabase Storage environment variables are missing.");
    }

    const result = await pool.query(`
        SELECT
            documents.document_id,
            documents.file_path,
            documents.file_name,
            documents.chat_id,
            chats.user_id
        FROM public.documents AS documents
        JOIN public.chats AS chats
            ON chats.chat_id = documents.chat_id
        ORDER BY documents.created_at
    `);

    console.log(`Found ${result.rows.length} PDFs to migrate.\n`);

    let migrated = 0;
    let failed = 0;

    for (const document of result.rows) {
        try {
            const localPath = document.file_path;

            if (!fs.existsSync(localPath)) {
                throw new Error("Local PDF file not found.");
            }

            const fileBuffer = await fs.promises.readFile(localPath);

            const storagePath =
                `${document.user_id}/${document.chat_id}/${document.document_id}.pdf`;

            const { error: uploadError } = await supabase.storage
                .from(BUCKET)
                .upload(storagePath, fileBuffer, {
                    contentType: "application/pdf",
                    upsert: true
                });

            if (uploadError) {
                throw uploadError;
            }

            await pool.query(
                `UPDATE public.documents
                 SET file_path = $1
                 WHERE document_id = $2`,
                [storagePath, document.document_id]
            );

            migrated++;

            console.log(`OK ${migrated}/${result.rows.length}: ${document.file_name}`);
        } catch (error) {
            failed++;

            console.error(
                `FAILED ${document.document_id}:`,
                error.message
            );
        }
    }

    console.log("\nMigration finished.");
    console.log("Successfully migrated:", migrated);
    console.log("Failed:", failed);
}

migratePDFs()
    .catch(error => {
        console.error("Migration error:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await pool.end();
    });
