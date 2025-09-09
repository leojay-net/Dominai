import { NextRequest, NextResponse } from 'next/server';
import { geminiAnalyzer } from '@/services/gemini';
import { fetchNameDetails } from '@/services/doma';
import { currentMode } from '@/lib/runtimeMode';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { domain, tld, currentPrice, marketData } = body;

        if (!domain) {
            return NextResponse.json({ error: 'Domain is required' }, { status: 400 });
        }

        // Attempt Doma enrichment (non-fatal)
        let domaMeta: Record<string, unknown> | null = null;
        try {
            const detail = await fetchNameDetails(domain);
            if (detail && typeof detail === 'object') {
                const maybe = detail as { tokens?: Array<{ id: string }> };
                const tokens = Array.isArray(maybe.tokens) ? maybe.tokens : [];
                domaMeta = {
                    tokenCount: tokens.length,
                    tokenIds: tokens.map(t => t.id),
                    network: process.env.DOMA_NETWORK || 'testnet'
                };
            }
        } catch {
            // swallow enrichment errors
        }

        const enrichedMarketData = { ...(marketData || {}), doma: domaMeta };

        const analysis = await geminiAnalyzer.analyzeDomain({ domain, tld, currentPrice, marketData: enrichedMarketData });
        return NextResponse.json({ success: true, mode: currentMode(), analysis, doma: domaMeta });
    } catch (error: unknown) {
        console.error('[AI_DOMAIN_ANALYZE_ERROR]', error);
        return NextResponse.json({ success: false, error: 'Failed to analyze domain' }, { status: 500 });
    }
}
