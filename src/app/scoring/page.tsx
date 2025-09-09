'use client';

import { DomainScoring } from '@/components/ai/domain-scoring';

export default function ScoringPage() {
    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-foreground">AI Domain Scoring</h1>
                <p className="text-muted-foreground mt-2">
                    Advanced AI-powered domain valuation and investment analysis
                </p>
            </div>

            <DomainScoring />
        </div>
    );
}
