import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import {
  deleteSoalUjianAssignment,
  getReviewSoalFormById,
  getSoalUjianAssignmentById,
  updateSoalUjianAssignment,
} from '@/lib/db';
import { canAccessSoalUjian, isMonev } from '@/lib/permissions';
import { deletePdfFromGoogleDrive, isGoogleDriveConfigured } from '@/lib/google-drive';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { id } = await params;
    const item = await getSoalUjianAssignmentById(id);
    if (!item) {
      return NextResponse.json({ success: false, error: 'Data soal ujian tidak ditemukan.' }, { status: 404 });
    }

    if (!canAccessSoalUjian(session.user, item)) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Hanya pengunggah, dosen peninjau yang ditugaskan, atau Tim Monev yang dapat melihat soal ini.' },
        { status: 403 }
      );
    }

    return NextResponse.json({ success: true, data: item });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal memuat data soal.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await getSoalUjianAssignmentById(id);
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Data soal ujian tidak ditemukan.' }, { status: 404 });
    }

    const userDosenId = (session.user as { dosen_id?: string }).dosen_id || session.user.id;
    const isAssignedReviewer = Boolean(userDosenId && existing.reviewer_dosen_id === userDosenId);
    const hasMonevAccess = isMonev(session.user);

    if (!hasMonevAccess && !isAssignedReviewer) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Hanya dosen peninjau yang ditugaskan atau Tim Monev yang dapat memperbarui status review.' },
        { status: 403 }
      );
    }

    if (existing.status === 'REVIEWED' && !hasMonevAccess) {
      return NextResponse.json(
        { success: false, error: 'Soal ini sudah selesai direview. Hanya Tim Monev yang dapat mengubahnya.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const updatePayload: {
      reviewer_dosen_id?: string | null;
      pembuat_soal?: string;
      nama_mk?: string | null;
      kode_mk?: string | null;
      prodi_id?: string | null;
      waktu_peninjauan?: string | null;
      status?: 'UNASSIGNED' | 'PENDING' | 'REVIEWED';
      reviewed_at?: string | null;
      review_catatan?: string | null;
      review_soal_form_id?: string | null;
    } = {};

    // Metadata & reassignment can only be changed by MONEV / ADMIN
    if (hasMonevAccess) {
      if (body.reviewer_dosen_id !== undefined) {
        const nextReviewer = body.reviewer_dosen_id ? String(body.reviewer_dosen_id).trim() : null;
        updatePayload.reviewer_dosen_id = nextReviewer;
        if (nextReviewer && existing.status === 'UNASSIGNED' && body.status === undefined) {
          updatePayload.status = 'PENDING';
        } else if (!nextReviewer && body.status === undefined) {
          updatePayload.status = 'UNASSIGNED';
        }
      }
      if (body.pembuat_soal !== undefined) updatePayload.pembuat_soal = String(body.pembuat_soal).trim();
      if (body.nama_mk !== undefined) updatePayload.nama_mk = body.nama_mk ? String(body.nama_mk).trim() : null;
      if (body.kode_mk !== undefined) updatePayload.kode_mk = body.kode_mk ? String(body.kode_mk).trim() : null;
      if (body.prodi_id !== undefined) updatePayload.prodi_id = body.prodi_id || null;
      if (body.waktu_peninjauan !== undefined) updatePayload.waktu_peninjauan = body.waktu_peninjauan || null;
    }

    // Review completion fields can be updated by assigned reviewer or MONEV / ADMIN
    if (body.status !== undefined) {
      const nextStatus =
        body.status === 'REVIEWED'
          ? 'REVIEWED'
          : body.status === 'PENDING'
          ? 'PENDING'
          : 'UNASSIGNED';
      updatePayload.status = nextStatus;
      updatePayload.reviewed_at = nextStatus === 'REVIEWED' ? new Date().toISOString() : null;
    }
    if (body.review_catatan !== undefined) {
      updatePayload.review_catatan = body.review_catatan ? String(body.review_catatan).trim() : null;
    }
    if (body.review_soal_form_id !== undefined) {
      updatePayload.review_soal_form_id = body.review_soal_form_id || null;
      // When a 047 form is linked, its jenis ujian is the source of truth for the soal
      if (body.review_soal_form_id) {
        const form = await getReviewSoalFormById(String(body.review_soal_form_id));
        if (form?.waktu_peninjauan) updatePayload.waktu_peninjauan = form.waktu_peninjauan;
      }
    }

    const updated = await updateSoalUjianAssignment(id, updatePayload);
    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal memperbarui data soal.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await getSoalUjianAssignmentById(id);
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Data soal ujian tidak ditemukan.' }, { status: 404 });
    }

    const userDosenId = (session.user as { dosen_id?: string }).dosen_id || session.user.id;
    const isOwnUnassigned = Boolean(
      userDosenId && existing.uploaded_by_dosen_id === userDosenId && existing.status === 'UNASSIGNED'
    );

    if (!isMonev(session.user) && !isOwnUnassigned) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Hanya Tim Monev atau pengunggah soal yang belum ditugaskan yang dapat menghapus soal.' },
        { status: 403 }
      );
    }

    if (existing.storage_provider === 'google_drive' && existing.drive_file_id && isGoogleDriveConfigured()) {
      await deletePdfFromGoogleDrive(existing.drive_file_id).catch(err => {
        console.warn('Warning: gagal menghapus file dari Google Drive:', err);
      });
    }

    await deleteSoalUjianAssignment(id);
    return NextResponse.json({ success: true, message: 'Data soal ujian berhasil dihapus.' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal menghapus data soal.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
