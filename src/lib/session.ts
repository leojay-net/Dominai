import { SessionOptions, getIronSession } from 'iron-session';
import { cookies } from 'next/headers';

export interface AuthSession {
    address?: string;
    nonce?: string;
    issuedAt?: string;
    expiresAt?: string;
}

declare module 'iron-session' {
    interface IronSessionData {
        siwe?: AuthSession;
    }
}

const password = process.env.IRON_SESSION_PASSWORD;
if (!password) {
    console.warn('[auth] IRON_SESSION_PASSWORD not set; using insecure fallback.');
}

export const sessionOptions: SessionOptions = {
    password: password || 'insecure-development-password-change-me',
    cookieName: 'dominai_auth',
    cookieOptions: {
        secure: process.env.NODE_ENV === 'production'
    }
};

export async function getSession() {
    // Next.js 15 dynamic APIs like cookies() must be awaited before usage
    const cookieStore = await cookies();
    return getIronSession(cookieStore, sessionOptions);
}

export function withSiwe(session: unknown): asserts session is { siwe?: AuthSession; save: () => Promise<void> } {
    // runtime no-op, compile-time narrowing
}

export function isSessionValid(s?: AuthSession): boolean {
    if (!s?.address) return false;
    if (s.expiresAt && Date.now() > new Date(s.expiresAt).getTime()) return false;
    return true;
}
