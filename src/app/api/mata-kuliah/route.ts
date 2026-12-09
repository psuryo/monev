import { NextRequest, NextResponse } from 'next/server';
import { getMataKuliahList, createMataKuliah, findMataKuliahByKodeAndKurikulum } from '@/lib/db';
import { auth } from '@/auth';
import { getErrorMessage } from '@/lib/errors';
import { canManageMataKuliah } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi. Silakan login.' }, { status: 401 });
    }
    const searchParams = request.nextUrl.searchParams;
    const prodiId = searchParams.get('prodiId') || undefined;
    const search = searchParams.get('search') || undefined;
    const kurikulum = searchParams.get('kurikulum') || undefined;

    const data = await getMataKuliahList(prodiId, search, kurikulum);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi. Silakan login.' }, { status: 401 });
    }
    if (!canManageMataKuliah(session.user)) {
      return NextResponse.json({ success: false, error: 'Hanya Kaprodi atau Admin yang dapat mengubah data mata kuliah.' }, { status: 403 });
    }
    const body = await request.json();
    const { kode, nama, sks, semester, kurikulum, prodi_id } = body;

    if (!kode || !nama || !prodi_id) {
      return NextResponse.json({ 
        success: false, 
        error: 'Kode MK, Nama MK, dan Program Studi wajib diisi.' 
      }, { status: 400 });
    }

    const cleanKode = kode.toString().trim().toUpperCase();
    const cleanKurikulum = kurikulum?.toString().trim() || '2024';

    // Validate duplicate subject number/code on the same curriculum
    const existingCourse = await findMataKuliahByKodeAndKurikulum(cleanKode, cleanKurikulum);
    if (existingCourse) {
      return NextResponse.json({
        success: false,
        error: `Mata kuliah dengan nomor/kode "${cleanKode}" sudah terdaftar pada Kurikulum ${cleanKurikulum}. Sistem menolak kode mata kuliah yang sama pada kurikulum yang sama.`
      }, { status: 400 });
    }

    const created = await createMataKuliah({
      kode: cleanKode,
      nama: nama.toString().trim(),
      sks: Number(sks) || 3,
      semester: Number(semester) || 1,
      kurikulum: cleanKurikulum,
      prodi_id
    });

    return NextResponse.json({ success: true, data: created });
  } catch (error) {
    const isValidationError = getErrorMessage(error).includes('sudah terdaftar') || getErrorMessage(error).includes('wajib diisi');
    return NextResponse.json({ success: false, error: getErrorMessage(error) }, { status: isValidationError ? 400 : 500 });
  }
}
