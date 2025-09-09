import { NextResponse } from 'next/server';
import { geminiAnalyzer } from '@/services/gemini';

export const runtime = 'nodejs';

export async function GET() {
    try {
        const insights = await geminiAnalyzer.generateMarketInsights();
        return NextResponse.json({ success: true, insights });
    } catch (error: unknown) {
        console.error('[AI_MARKET_INSIGHTS_ERROR]', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch market insights' }, { status: 500 });
    }
}
