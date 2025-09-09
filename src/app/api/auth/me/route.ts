import { NextResponse } from 'next/server';
import { getSession, isSessionValid } from '@/lib/session';

export const runtime = 'nodejs';

export async function GET() {
    const session = await getSession();
    interface SessionWithSiwe { siwe?: { address?: string; expiresAt?: string } }
    const { siwe } = session as unknown as SessionWithSiwe;
    if (!isSessionValid(siwe)) {
        return NextResponse.json({ authenticated: false });
    }
    return NextResponse.json({ authenticated: true, address: siwe!.address });
}
