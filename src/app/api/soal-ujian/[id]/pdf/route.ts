import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { getSoalUjianPdfData } from '@/lib/db';
import { downloadPdfFromGoogleDrive } from '@/lib/google-drive';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { id } = await params;
    const pdf = await getSoalUjianPdfData(id);
    if (!pdf) {
      return NextResponse.json({ success: false, error: 'File PDF soal tidak ditemukan.' }, { status: 404 });
    }

    let buffer: Buffer;
    if (pdf.storage_provider === 'google_drive' && pdf.drive_file_id) {
      buffer = await downloadPdfFromGoogleDrive(pdf.drive_file_id);
    } else if (pdf.file_data) {
      buffer = Buffer.from(pdf.file_data, 'base64');
    } else {
      return NextResponse.json({ success: false, error: 'Berkas PDF tidak tersedia.' }, { status: 404 });
    }

    const isDownload = request.nextUrl.searchParams.get('download') === '1';
    const safeFileName = (pdf.file_name || 'soal-ujian.pdf').replace(/["\r\n]/g, '_');

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': pdf.file_mime || 'application/pdf',
        'Content-Disposition': `${isDownload ? 'attachment' : 'inline'}; filename="${safeFileName}"`,
        'Content-Length': String(buffer.length),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal mengambil file PDF.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
