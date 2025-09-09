import { NextResponse } from 'next/server';
import { generateNonce } from 'siwe';
import { getSession } from '@/lib/session';

export const runtime = 'nodejs';

export async function GET() {
    const session = await getSession();
    const nonce = generateNonce();
    interface SessionWithSiwe { siwe?: { nonce?: string }; save: () => Promise<void>; }
    const s = session as unknown as SessionWithSiwe;
    s.siwe = { nonce };
    await s.save();
    return NextResponse.json({ nonce });
}
