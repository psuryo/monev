import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { getDosenById } from '@/lib/db';
import { getErrorMessage } from '@/lib/errors';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dosenId = session.user.dosen_id;
    let dosenProfile = null;

    if (dosenId) {
      dosenProfile = await getDosenById(dosenId);
    }

    return NextResponse.json({
      success: true,
      user: {
        ...session.user,
        ...(dosenProfile || {}),
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: getErrorMessage(error) }, { status: 500 });
  }
}
