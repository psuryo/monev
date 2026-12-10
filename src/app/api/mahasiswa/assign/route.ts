import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { assignMahasiswaToDosen } from '@/lib/db';
import { getErrorMessage } from '@/lib/errors';
import { isKaprodi } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi. Silakan login.' }, { status: 401 });
    }
    const body = await request.json();

    const studentIds: string[] = body.studentIds || (body.studentId ? [body.studentId] : []);
    const ownDosenId = session.user.dosen_id || undefined;
    const dosenId: string | undefined = body.dosenId || ownDosenId;

    // Regular lecturers may only take students into their own perwalian.
    if (dosenId && dosenId !== ownDosenId && !isKaprodi(session.user)) {
      return NextResponse.json({
        success: false,
        error: 'Anda hanya dapat menambahkan mahasiswa ke perwalian Anda sendiri.'
      }, { status: 403 });
    }

    if (!dosenId) {
      return NextResponse.json({
        success: false,
        error: 'Identitas Dosen Wali tidak ditemukan. Pastikan Anda telah login atau memilih Dosen Wali.'
      }, { status: 401 });
    }

    if (!studentIds || studentIds.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Pilih minimal satu mahasiswa untuk ditambahkan ke perwalian.'
      }, { status: 400 });
    }

    const result = await assignMahasiswaToDosen(studentIds, dosenId);
    return NextResponse.json({
      success: true,
      message: `Berhasil menambahkan ${result.assignedCount} mahasiswa ke perwalian.`,
      assignedCount: result.assignedCount,
      warnings: result.errors
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: getErrorMessage(error) || 'Gagal menambahkan mahasiswa ke perwalian.'
    }, { status: 409 });
  }
}
