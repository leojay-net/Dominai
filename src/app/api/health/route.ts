import { NextResponse } from 'next/server';
import { currentMode, isDemo } from '@/lib/runtimeMode';

export const runtime = 'nodejs';

export async function GET() {
    return NextResponse.json({
        ok: true,
        mode: currentMode(),
        services: {
            ai: true, // assume client constructed
            domaSubgraph: !isDemo(),
            marketplaceListings: !isDemo() ? 'stub' : 'demo-mock',
            ensEvents: true,
            domaOrderbook: !isDemo() ? 'available' : 'demo-mock',
            domaEvents: !isDemo() ? 'polling-ready' : 'demo-synthetic',
            reverseResolution: !isDemo() ? 'partial' : 'demo-deterministic'
        },
        timestamp: new Date().toISOString()
    });
}
