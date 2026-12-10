import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { deleteTahunAkademik, setActiveTahunAkademik } from '@/lib/db';
import { getErrorMessage } from '@/lib/errors';
import { isAdmin } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

const FORBIDDEN = { success: false, error: 'Akses ditolak: Hanya untuk Administrator.' };

/** PATCH { is_active: true } makes this the only active period. */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || !isAdmin(session.user)) {
      return NextResponse.json(FORBIDDEN, { status: 403 });
    }
    const { id } = await params;
    const body = await request.json();
    if (body.is_active !== true) {
      return NextResponse.json(
        { success: false, error: 'Hanya mendukung { is_active: true }. Untuk menonaktifkan, aktifkan periode lain.' },
        { status: 400 }
      );
    }
    const ok = await setActiveTahunAkademik(id);
    if (!ok) {
      return NextResponse.json({ success: false, error: 'Periode tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || !isAdmin(session.user)) {
      return NextResponse.json(FORBIDDEN, { status: 403 });
    }
    const { id } = await params;
    await deleteTahunAkademik(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = getErrorMessage(error);
    const status = message.includes('tidak ditemukan') ? 404 : message.includes('tidak dapat dihapus') ? 409 : 500;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
