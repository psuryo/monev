import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { getMahasiswaList, createMahasiswa, deleteMahasiswa, getMahasiswaDosenWaliId } from '@/lib/db';
import { getSessionDosenId, isAdmin, isKaprodi } from '@/lib/permissions';
import { getErrorMessage } from '@/lib/errors';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi. Silakan login.' }, { status: 401 });
    }
    const searchParams = request.nextUrl.searchParams;
    let dosenId = searchParams.get('dosenId') || undefined;
    const prodiId = searchParams.get('prodiId') || undefined;
    const angkatan = searchParams.get('angkatan') ? parseInt(searchParams.get('angkatan')!, 10) : undefined;
    const search = searchParams.get('search') || undefined;
    const scope = searchParams.get('scope'); // 'my' | 'pool' | 'all'
    const isPool = searchParams.get('pool') === 'true' || scope === 'pool' || dosenId === 'POOL';
    const isAll = searchParams.get('all') === 'true' || scope === 'all' || dosenId === 'ALL';

    // If explicit scope or filter
    if (isPool) {
      dosenId = 'POOL';
    } else if (isAll) {
      dosenId = 'ALL';
    } else if (scope === 'my' && session?.user && session.user.dosen_id) {
      dosenId = session.user.dosen_id;
    } else if (!dosenId && session?.user && session.user.dosen_id) {
      // Default: if no param is given and lecturer is logged in, show their own advisees
      const userRole = session.user.role;
      if (userRole !== 'ADMIN' && userRole !== 'KAPRODI') {
        dosenId = session.user.dosen_id;
      }
    }

    const data = await getMahasiswaList({
      dosenId,
      prodiId,
      angkatan,
      search,
      poolOnly: isPool
    });

    return NextResponse.json({ 
      success: true, 
      count: data.length, 
      data 
    });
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
    const body = await request.json();

    // If assignToMe is true or body doesn't specify dosen_wali_id and addToPool is false, attach to session lecturer
    if (body.assignToMe && session?.user && session.user.dosen_id) {
      body.dosen_wali_id = session.user.dosen_id;
    } else if (body.addToPool) {
      body.dosen_wali_id = undefined;
    }

    // Regular lecturers may only add a student to the pool or to themselves.
    if (body.dosen_wali_id && !isKaprodi(session.user)) {
      const ownDosenId = getSessionDosenId(session.user);
      if (!ownDosenId || body.dosen_wali_id !== ownDosenId) {
        return NextResponse.json({
          success: false,
          error: 'Anda hanya dapat menetapkan diri sendiri sebagai dosen wali.'
        }, { status: 403 });
      }
    }

    if (!body.nrp || !body.nama || !body.prodi_id) {
      return NextResponse.json({ 
        success: false, 
        error: 'NRP, Nama Mahasiswa, dan Program Studi wajib diisi.' 
      }, { status: 400 });
    }

    const created = await createMahasiswa(body);
    return NextResponse.json({ success: true, data: created });
  } catch (error) {
    return NextResponse.json({ success: false, error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi. Silakan login.' }, { status: 401 });
    }
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Parameter id wajib disertakan' }, { status: 400 });
    }

    // Only the student's own dosen wali or an Admin may delete a student.
    const dosenWaliId = await getMahasiswaDosenWaliId(id);
    if (dosenWaliId === undefined) {
      return NextResponse.json({ success: false, error: 'Mahasiswa tidak ditemukan' }, { status: 404 });
    }
    if (!isAdmin(session.user)) {
      const ownDosenId = getSessionDosenId(session.user);
      if (!ownDosenId || dosenWaliId !== ownDosenId) {
        return NextResponse.json({
          success: false,
          error: 'Hanya dosen wali mahasiswa ini atau Admin yang dapat menghapusnya.'
        }, { status: 403 });
      }
    }

    const deleted = await deleteMahasiswa(id);
    return NextResponse.json({ success: deleted });
  } catch (error) {
    return NextResponse.json({ success: false, error: getErrorMessage(error) }, { status: 500 });
  }
}
