import crypto from 'crypto';

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

export function isGoogleDriveConfigured(): boolean {
  const hasOAuth = Boolean(
    process.env.GOOGLE_DRIVE_CLIENT_ID &&
      process.env.GOOGLE_DRIVE_CLIENT_SECRET &&
      process.env.GOOGLE_DRIVE_REFRESH_TOKEN
  );
  const hasServiceAccount = Boolean(
    process.env.GOOGLE_DRIVE_CLIENT_EMAIL &&
      process.env.GOOGLE_DRIVE_PRIVATE_KEY
  );
  return hasOAuth || hasServiceAccount;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getAccessToken(): Promise<string> {
  // 1. Prefer OAuth2 Refresh Token (works for both Personal Google Drive & Shared Drives)
  if (
    process.env.GOOGLE_DRIVE_CLIENT_ID &&
    process.env.GOOGLE_DRIVE_CLIENT_SECRET &&
    process.env.GOOGLE_DRIVE_REFRESH_TOKEN
  ) {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_DRIVE_CLIENT_ID,
        client_secret: process.env.GOOGLE_DRIVE_CLIENT_SECRET,
        refresh_token: process.env.GOOGLE_DRIVE_REFRESH_TOKEN,
        grant_type: 'refresh_token',
      }),
    });

    const json = await res.json();
    if (!res.ok || !json.access_token) {
      throw new Error(json.error_description || json.error || 'Gagal mendapatkan access token Google Drive (OAuth2).');
    }
    return json.access_token;
  }

  // 2. Service Account JWT (works for Google Workspace Shared Drives or shared folders)
  const clientEmail = process.env.GOOGLE_DRIVE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY;
  if (!clientEmail || !rawPrivateKey) {
    throw new Error('Konfigurasi Google Drive belum lengkap di environment variables.');
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: DRIVE_SCOPE,
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    })
  );

  const sign = crypto.createSign('RSA-SHA256');
  sign.update(`${header}.${payload}`);
  const signature = base64UrlEncode(sign.sign(privateKey));
  const assertion = `${header}.${payload}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  const json = await res.json();
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || 'Gagal mendapatkan access token Google Drive (Service Account).');
  }
  return json.access_token;
}

export async function uploadPdfToGoogleDrive(params: {
  fileName: string;
  buffer: Buffer;
  mimeType?: string;
}): Promise<{
  id: string;
  name: string;
  webViewLink: string;
}> {
  const accessToken = await getAccessToken();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim();

  const metadata: Record<string, unknown> = {
    name: params.fileName,
    mimeType: params.mimeType || 'application/pdf',
  };
  if (folderId) {
    metadata.parents = [folderId];
  }

  const boundary = `-------soal_pdf_${Date.now()}`;
  const metadataPart = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`
  );
  const fileHeaderPart = Buffer.from(
    `--${boundary}\r\nContent-Type: ${params.mimeType || 'application/pdf'}\r\n\r\n`
  );
  const closingPart = Buffer.from(`\r\n--${boundary}--`);

  const multipartBody = Buffer.concat([metadataPart, fileHeaderPart, params.buffer, closingPart]);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink&supportsAllDrives=true',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': String(multipartBody.length),
      },
      body: multipartBody,
    }
  );

  const json = await res.json();
  if (!res.ok || !json.id) {
    throw new Error(json?.error?.message || 'Gagal mengunggah file PDF ke Google Drive.');
  }

  return {
    id: json.id,
    name: json.name || params.fileName,
    webViewLink: json.webViewLink || `https://drive.google.com/file/d/${json.id}/view`,
  };
}

export async function downloadPdfFromGoogleDrive(fileId: string): Promise<Buffer> {
  const accessToken = await getAccessToken();
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gagal mengunduh file dari Google Drive (${res.status}): ${errText}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function deletePdfFromGoogleDrive(fileId: string): Promise<void> {
  const accessToken = await getAccessToken();
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok && res.status !== 404) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gagal menghapus file dari Google Drive (${res.status}): ${errText}`);
  }
}
