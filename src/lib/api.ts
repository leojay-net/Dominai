import { NextResponse } from 'next/server';

export function jsonOk<T>(data: T, init?: ResponseInit) {
    return NextResponse.json({ ok: true, data }, init);
}

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
    return NextResponse.json({ ok: false, error: message, ...(extra || {}) }, { status });
}

export async function parseJson<T>(req: Request): Promise<T> {
    try {
        return await req.json();
    } catch {
        throw new Error('INVALID_JSON');
    }
}

export function requireFields<T extends Record<string, unknown>>(obj: T, fields: string[]) {
    const missing = fields.filter(f => obj[f] === undefined || obj[f] === null || obj[f] === '');
    if (missing.length) {
        throw new Error('MISSING:' + missing.join(','));
    }
}

interface MaybeMessage { message?: string }

export function toErrorResponse(e: unknown) {
    const msg = (typeof e === 'object' && e && 'message' in e ? (e as MaybeMessage).message : undefined) || 'UNKNOWN_ERROR';
    if (msg.startsWith('MISSING:')) {
        return jsonError('Missing required fields', 400, { fields: msg.replace('MISSING:', '').split(',') });
    }
    if (msg === 'INVALID_JSON') {
        return jsonError('Invalid JSON body', 400);
    }
    return jsonError(msg, 500);
}
