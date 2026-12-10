import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { createTahunAkademik, getTahunAkademikList, getTahunAkademikWithUsage } from '@/lib/db';
import { getErrorMessage } from '@/lib/errors';
import { isAdmin } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

const FORBIDDEN = { success: false, error: 'Akses ditolak: Hanya untuk Administrator.' };

/** GET ?usage=true adds per-period form counts (Admin only). */
export async function GET(request: NextRequest) {
  try {
    if (request.nextUrl.searchParams.get('usage') === 'true') {
      const session = await auth();
      if (!session?.user || !isAdmin(session.user)) {
        return NextResponse.json(FORBIDDEN, { status: 403 });
      }
      const data = await getTahunAkademikWithUsage();
      return NextResponse.json({ success: true, data });
    }
    const data = await getTahunAkademikList();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || !isAdmin(session.user)) {
      return NextResponse.json(FORBIDDEN, { status: 403 });
    }

    const body = await request.json();
    const tahunAjaran = String(body.tahun_ajaran ?? '').trim();
    const semester = String(body.semester ?? '').trim().toUpperCase();

    const match = tahunAjaran.match(/^(\d{4})\/(\d{4})$/);
    if (!match || Number(match[2]) !== Number(match[1]) + 1) {
      return NextResponse.json(
        { success: false, error: 'Tahun ajaran harus berformat YYYY/YYYY dengan tahun berurutan, contoh 2026/2027.' },
        { status: 400 }
      );
    }
    if (semester !== 'GASAL' && semester !== 'GENAP') {
      return NextResponse.json({ success: false, error: 'Semester harus GASAL atau GENAP.' }, { status: 400 });
    }

    const data = await createTahunAkademik(tahunAjaran, semester);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = getErrorMessage(error);
    return NextResponse.json({ success: false, error: message }, { status: message.includes('sudah terdaftar') ? 409 : 500 });
  }
}
