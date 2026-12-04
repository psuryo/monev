const { neon } = require('@neondatabase/serverless');
const dns = require('dns');
const fs = require('fs');
const path = require('path');

if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

const envContent = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf-8');
const match = envContent.match(/DATABASE_URL=["']?([^"'\r\n]+)["']?/);
const sql = neon(match[1]);

async function migrate() {
  try {
    console.log('--- Creating "soal_ujian_assignments" table ---');
    await sql`
      CREATE TABLE IF NOT EXISTS soal_ujian_assignments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nama_mk VARCHAR(255),
        kode_mk VARCHAR(50),
        prodi_id UUID REFERENCES prodi(id) ON DELETE SET NULL,
        waktu_peninjauan VARCHAR(100),
        pembuat_soal VARCHAR(255) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        file_size INTEGER NOT NULL DEFAULT 0,
        file_mime VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
        file_data TEXT,
        storage_provider VARCHAR(30) NOT NULL DEFAULT 'database',
        drive_file_id VARCHAR(255),
        drive_web_view_link TEXT,
        reviewer_dosen_id UUID REFERENCES dosen(id) ON DELETE SET NULL,
        uploaded_by_dosen_id UUID REFERENCES dosen(id) ON DELETE SET NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'UNASSIGNED',
        review_catatan TEXT,
        review_soal_form_id UUID REFERENCES review_soal_forms(id) ON DELETE SET NULL,
        reviewed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      )
    `;
    console.log('soal_ujian_assignments table created or already exists.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
