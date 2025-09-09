import { NextRequest, NextResponse } from 'next/server';
import { fetchNameDetails } from '@/services/doma';

export const runtime = 'nodejs';

// Adjusted signature: Next.js type expectation indicates context.params is a Promise<{ name: string }>
export async function GET(_req: NextRequest, context: { params: Promise<{ name: string }> }) {
    const { name } = await context.params;
    const detail = await fetchNameDetails(name);
    if (!detail) {
        return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, detail });
}
