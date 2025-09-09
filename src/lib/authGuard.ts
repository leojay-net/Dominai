import { NextResponse } from 'next/server';
import { getSession, isSessionValid } from './session';

export async function requireAuth(): Promise<{ address: string } | NextResponse> {
    const session = await getSession();
    interface SessionWithSiwe { siwe?: { address?: string; expiresAt?: string } }
    const { siwe } = session as unknown as SessionWithSiwe;
    if (!isSessionValid(siwe)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return { address: siwe!.address! };
}
