import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { createSoalUjianAssignment, getSoalUjianAssignments } from '@/lib/db';
import { canAccessSoalUjian, isDosen, isMonev } from '@/lib/permissions';
import { isGoogleDriveConfigured, uploadPdfToGoogleDrive } from '@/lib/google-drive';

export const dynamic = 'force-dynamic';

const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const reviewer_dosen_id = searchParams.get('reviewer_dosen_id') || undefined;
    const prodi_id = searchParams.get('prodi_id') || undefined;
    const status = searchParams.get('status') || undefined;

    const all = await getSoalUjianAssignments({ reviewer_dosen_id, prodi_id, status });
    // Non-MONEV users only see exams they uploaded or are assigned to review.
    const data = all.filter(item => canAccessSoalUjian(session.user, item));
    return NextResponse.json({
      success: true,
      data,
      driveConfigured: isGoogleDriveConfigured(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal memuat daftar soal.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    if (!isDosen(session.user) && !isMonev(session.user)) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Hanya Dosen atau Tim Monev yang dapat mengunggah soal.' },
        { status: 403 }
      );
    }

    const canAssign = isMonev(session.user);
    const formData = await request.formData();
    const file = formData.get('file');
    const rawPembuat = String(formData.get('pembuat_soal') || '').trim();
    const pembuatSoal = rawPembuat || String(session.user.name || (session.user as { nama?: string }).nama || '').trim();
    const rawReviewerId = String(formData.get('reviewer_dosen_id') || '').trim();
    const reviewerDosenId = canAssign && rawReviewerId ? rawReviewerId : null;
    const namaMk = String(formData.get('nama_mk') || '').trim() || null;
    const kodeMk = String(formData.get('kode_mk') || '').trim() || null;
    const prodiId = String(formData.get('prodi_id') || '').trim() || null;
    const waktuPeninjauan = String(formData.get('waktu_peninjauan') || '').trim() || null;

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ success: false, error: 'File soal (PDF) wajib diunggah.' }, { status: 400 });
    }

    const isPdfMime = file.type === 'application/pdf';
    const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      return NextResponse.json({ success: false, error: 'Format file harus berupa PDF (.pdf).' }, { status: 400 });
    }

    if (file.size <= 0) {
      return NextResponse.json({ success: false, error: 'File PDF tidak boleh kosong.' }, { status: 400 });
    }

    if (file.size > MAX_PDF_SIZE_BYTES) {
      return NextResponse.json({ success: false, error: 'Ukuran file PDF maksimal 10 MB.' }, { status: 400 });
    }

    if (!pembuatSoal) {
      return NextResponse.json({ success: false, error: 'Nama pembuat soal wajib diisi.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuffer);
    const uploaderDosenId = (session.user as { dosen_id?: string }).dosen_id || session.user.id || null;

    let storageProvider: 'google_drive' | 'database' = 'database';
    let driveFileId: string | null = null;
    let driveWebViewLink: string | null = null;
    let fileDataBase64: string | null = null;

    if (isGoogleDriveConfigured()) {
      const uploaded = await uploadPdfToGoogleDrive({
        fileName: file.name,
        buffer: pdfBuffer,
        mimeType: 'application/pdf',
      });
      storageProvider = 'google_drive';
      driveFileId = uploaded.id;
      driveWebViewLink = uploaded.webViewLink;
    } else {
      fileDataBase64 = pdfBuffer.toString('base64');
    }

    const created = await createSoalUjianAssignment({
      nama_mk: namaMk,
      kode_mk: kodeMk,
      prodi_id: prodiId,
      waktu_peninjauan: waktuPeninjauan,
      pembuat_soal: pembuatSoal,
      file_name: file.name,
      file_size: file.size,
      file_mime: 'application/pdf',
      file_data: fileDataBase64,
      storage_provider: storageProvider,
      drive_file_id: driveFileId,
      drive_web_view_link: driveWebViewLink,
      reviewer_dosen_id: reviewerDosenId,
      uploaded_by_dosen_id: uploaderDosenId,
    });

    return NextResponse.json({ success: true, data: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal mengunggah soal.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
