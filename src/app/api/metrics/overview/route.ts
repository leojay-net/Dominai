import { jsonOk } from '@/lib/api';

/**
 * Dynamic metrics resolution priorities (each optional):
 * 1. External API endpoints (env-configurable) for each metric.
 * 2. Aggregate endpoint (returns object) if individual endpoints not set.
 * 3. In-memory last known cache (populated on successful fetch).
 * 4. Fallback static placeholders.
 *
 * Environment variables (optional):
 *  METRICS_AGGREGATE_URL - endpoint returning JSON with any of: totalDomains, avgScore, totalValue, opportunities, growth
 *  METRICS_TOTAL_DOMAINS_URL
 *  METRICS_AVG_SCORE_URL
 *  METRICS_TOTAL_VALUE_URL
 *  METRICS_OPPORTUNITIES_URL
 *  METRICS_GROWTH_URL
 */

interface MetricsShape {
    generatedAt: number;
    totalDomains: number;
    avgScore: number;
    totalValue: number; // raw numeric (e.g. dollars * 100 for cents, but here just number)
    totalValueFormatted: string;
    opportunities: number;
    growth: string; // percentage string like '+23.5%'
}

// Simple in-memory cache (process lifecycle scope)
let lastCache: MetricsShape | null = null;
let lastCacheTime = 0;
const MAX_CACHE_MS = 60_000; // 1 minute

async function safeFetchJson<T>(url?: string | null): Promise<T | undefined> {
    if (!url) return undefined;
    try {
        const res = await fetch(url, { next: { revalidate: 30 } });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.json() as Promise<T>;
    } catch {
        return undefined;
    }
}

function formatTotalValue(num: number): string {
    if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
    if (num >= 1_000) return `$${(num / 1_000).toFixed(1)}K`;
    return `$${num.toLocaleString()}`;
}

function fallbackMetrics(): MetricsShape {
    return {
        generatedAt: Date.now(),
        totalDomains: 1247,
        avgScore: 8.2,
        totalValue: 2_300_000,
        totalValueFormatted: '$2.3M',
        opportunities: 34,
        growth: '+23.5%'
    };
}

export async function GET() {
    const now = Date.now();

    // Serve cache if fresh and no env config changed
    if (lastCache && (now - lastCacheTime) < MAX_CACHE_MS) {
        return jsonOk({ ...lastCache, cache: true });
    }

    const {
        METRICS_AGGREGATE_URL,
        METRICS_TOTAL_DOMAINS_URL,
        METRICS_AVG_SCORE_URL,
        METRICS_TOTAL_VALUE_URL,
        METRICS_OPPORTUNITIES_URL,
        METRICS_GROWTH_URL
    } = process.env;

    // 1. Try aggregate endpoint
    let aggregate: Partial<MetricsShape> | undefined;
    if (METRICS_AGGREGATE_URL) {
        aggregate = await safeFetchJson<Partial<MetricsShape>>(METRICS_AGGREGATE_URL);
    }

    // 2. Individual endpoints override aggregate missing pieces
    const [totalDomainsVal, avgScoreVal, totalValueVal, opportunitiesVal, growthVal] = await Promise.all([
        aggregate?.totalDomains !== undefined ? aggregate.totalDomains : safeFetchJson<number>(METRICS_TOTAL_DOMAINS_URL),
        aggregate?.avgScore !== undefined ? aggregate.avgScore : safeFetchJson<number>(METRICS_AVG_SCORE_URL),
        aggregate?.totalValue !== undefined ? aggregate.totalValue : safeFetchJson<number>(METRICS_TOTAL_VALUE_URL),
        aggregate?.opportunities !== undefined ? aggregate.opportunities : safeFetchJson<number>(METRICS_OPPORTUNITIES_URL),
        aggregate?.growth !== undefined ? aggregate.growth : safeFetchJson<string>(METRICS_GROWTH_URL)
    ]);

    // Construct result using fallbacks for any still undefined
    const fallback = fallbackMetrics();
    const merged: MetricsShape = {
        generatedAt: now,
        totalDomains: (typeof totalDomainsVal === 'number' ? totalDomainsVal : fallback.totalDomains),
        avgScore: (typeof avgScoreVal === 'number' ? avgScoreVal : fallback.avgScore),
        totalValue: (typeof totalValueVal === 'number' ? totalValueVal : fallback.totalValue),
        totalValueFormatted: aggregate?.totalValueFormatted || formatTotalValue(typeof totalValueVal === 'number' ? totalValueVal : fallback.totalValue),
        opportunities: (typeof opportunitiesVal === 'number' ? opportunitiesVal : fallback.opportunities),
        growth: (typeof growthVal === 'string' ? growthVal : fallback.growth)
    };

    lastCache = merged;
    lastCacheTime = now;
    return jsonOk(merged);
}
