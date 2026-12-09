import { NextResponse } from 'next/server';
import { checkDbStatus } from '@/lib/db';
import { getErrorMessage } from '@/lib/errors';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const status = await checkDbStatus();
    return NextResponse.json(status);
  } catch (error) {
    return NextResponse.json({
      isConnected: false,
      mode: 'error',
      error: getErrorMessage(error)
    }, { status: 500 });
  }
}
