import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { SiweMessage } from 'siwe';
import { getAddress } from 'viem';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
    try {
        const { message, signature } = await req.json();
        if (!message || !signature) {
            return NextResponse.json({ error: 'Missing message or signature' }, { status: 400 });
        }

        const session = await getSession();
        interface SessionWithSiwe { siwe?: { nonce?: string; address?: string; issuedAt?: string; expiresAt?: string }; save: () => Promise<void>; }
        const s = session as unknown as SessionWithSiwe;
        const siweMessage = new SiweMessage(message);
        const { data } = await siweMessage.verify({ signature, nonce: s.siwe?.nonce });

        // EIP-55 checksum validation & normalization
        let checksumAddress: string;
        try {
            checksumAddress = getAddress(data.address);
        } catch {
            return NextResponse.json({ error: 'Invalid EIP-55 address in SIWE message' }, { status: 400 });
        }

        s.siwe = {
            address: checksumAddress,
            nonce: data.nonce,
            issuedAt: data.issuedAt,
            expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString() // 7 days
        };
        await s.save();
        return NextResponse.json({ ok: true, address: checksumAddress });
    } catch (error) {
        console.error('[SIWE_VERIFY_ERROR]', error);
        const msg = error instanceof Error ? error.message : 'Failed to verify SIWE message';
        return NextResponse.json({ error: msg }, { status: 400 });
    }
}
