import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export const runtime = 'nodejs';

export async function POST() {
    const session = await getSession();
    interface SessionWithSiwe { siwe?: unknown; save: () => Promise<void>; }
    const s = session as unknown as SessionWithSiwe;
    s.siwe = undefined;
    await s.save();
    return NextResponse.json({ ok: true });
}
