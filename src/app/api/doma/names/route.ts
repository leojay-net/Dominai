import { NextRequest, NextResponse } from 'next/server';
import { fetchTokenizedNames } from '@/services/doma';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const skip = parseInt(searchParams.get('skip') || '0', 10);
        const take = parseInt(searchParams.get('take') || '20', 10);
        const tldsParam = searchParams.get('tlds');
        const tlds = tldsParam ? tldsParam.split(',') : undefined;

        const namesResult = await fetchTokenizedNames({ skip, take, tlds });
        const payload = typeof namesResult === 'object' && namesResult !== null ? namesResult : { items: [], total: 0 };
        return NextResponse.json({ success: true, data: payload });
    } catch {
        return NextResponse.json({ success: false, error: 'Failed to fetch Doma names' }, { status: 500 });
    }
}
