import { NextRequest, NextResponse } from 'next/server';
import { geminiAnalyzer } from '@/services/gemini';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { domain, marketData } = body;

        if (!domain) {
            return NextResponse.json({ error: 'Domain is required' }, { status: 400 });
        }

        const alert = await geminiAnalyzer.generateIntelligentAlert(domain, marketData || {});
        return NextResponse.json({ success: true, alert });
    } catch (error: unknown) {
        console.error('[AI_ALERT_GENERATE_ERROR]', error);
        return NextResponse.json({ success: false, error: 'Failed to generate alert' }, { status: 500 });
    }
}
