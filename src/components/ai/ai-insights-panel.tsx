'use client';

import { useState, useEffect } from 'react';
import type { MarketInsight } from '@/services/gemini';
import {
    Brain,
    TrendingUp,
    ArrowUpRight,
    ArrowDownRight,
    Star,
    Activity
} from 'lucide-react';

interface AIInsight {
    id: string;
    domain: string;
    score: number;
    insight: string;
    opportunity: 'high' | 'medium' | 'low';
    marketValue: string;
    currentPrice: string;
    aiAnalysis: {
        brandability: number;
        memorability: number;
        industryRelevance: number;
        marketPotential: number;
    };
    suggestedAction: string;
    confidence: number;
}

interface MarketTrend {
    category: string;
    change: number;
    trend: 'up' | 'down';
    description: string;
}

export function AIInsightsPanel() {
    const [insights, setInsights] = useState<AIInsight[]>([]);
    const [marketTrends, setMarketTrends] = useState<MarketTrend[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let abort = false;
        async function load() {
            setIsLoading(true);
            setError(null);
            try {
                const trendsRes = await fetch('/api/ai/market/insights');
                const trendsData = await trendsRes.json();
                if (trendsRes.ok && Array.isArray(trendsData.insights)) {
                    // trendsData.insights should align with MarketInsight from the AI service
                    setMarketTrends(
                        (trendsData.insights as MarketInsight[]).map((t) => ({
                            category: t.category,
                            change: t.change,
                            trend: t.trend,
                            description: t.reasoning
                        }))
                    );
                }
                // Keep existing static sample insights for now (could also call analyze endpoint per domain)
                setInsights((prev) => prev.length ? prev : []);
            } catch {
                if (!abort) setError('Failed to load market insights');
            } finally {
                if (!abort) setIsLoading(false);
            }
        }
        load();
        return () => { abort = true; };
    }, []);

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="bg-card border border-border rounded-xl p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 skeleton rounded-lg"></div>
                                <div className="space-y-2">
                                    <div className="w-24 h-4 skeleton rounded"></div>
                                    <div className="w-16 h-3 skeleton rounded"></div>
                                </div>
                            </div>
                            <div className="space-y-3">
                                <div className="w-full h-4 skeleton rounded"></div>
                                <div className="w-3/4 h-4 skeleton rounded"></div>
                                <div className="w-1/2 h-4 skeleton rounded"></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return <div className="p-6 bg-card border border-border rounded-xl text-center text-destructive text-sm">{error}</div>;
    }

    return (
        <div className="space-y-6">
            {/* AI Analysis Header */}
            <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border border-primary/20 rounded-xl p-6">
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
                        <Brain className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-foreground">AI Domain Intelligence</h2>
                        <p className="text-muted-foreground">Real-time analysis powered by advanced AI</p>
                    </div>
                    <div className="ml-auto flex items-center gap-2 px-3 py-2 bg-primary/20 text-primary rounded-full">
                        <Activity className="w-4 h-4 animate-pulse" />
                        <span className="text-sm font-medium">Analyzing Markets</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="text-center">
                        <div className="text-2xl font-bold text-foreground">1,247</div>
                        <div className="text-sm text-muted-foreground">Domains Analyzed Today</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold text-success">89%</div>
                        <div className="text-sm text-muted-foreground">AI Accuracy Rate</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold text-warning">34</div>
                        <div className="text-sm text-muted-foreground">High-Value Opportunities</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold text-primary">$2.3M</div>
                        <div className="text-sm text-muted-foreground">Portfolio Value Tracked</div>
                    </div>
                </div>
            </div>

            {/* AI Insights Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {insights.map((insight) => (
                    <div
                        key={insight.id}
                        className="bg-card border border-border rounded-xl p-6 hover:shadow-lg transition-all duration-300 animate-slide-in"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <div className={`
                  w-3 h-3 rounded-full
                  ${insight.opportunity === 'high' ? 'bg-success animate-pulse' :
                                        insight.opportunity === 'medium' ? 'bg-warning' : 'bg-muted-foreground'}
                `}></div>
                                <h3 className="font-semibold text-card-foreground">{insight.domain}</h3>
                            </div>
                            <div className="flex items-center gap-2">
                                <Star className="w-4 h-4 text-warning fill-warning" />
                                <span className="text-sm font-bold text-foreground">{insight.score}</span>
                            </div>
                        </div>

                        {/* AI Analysis */}
                        <div className="space-y-3 mb-4">
                            <p className="text-sm text-muted-foreground">{insight.insight}</p>

                            {/* Price Comparison */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-muted/50 rounded-lg p-3">
                                    <div className="text-xs text-muted-foreground">Current Price</div>
                                    <div className="text-lg font-bold text-foreground">{insight.currentPrice}</div>
                                </div>
                                <div className="bg-success/10 rounded-lg p-3">
                                    <div className="text-xs text-success">AI Valuation</div>
                                    <div className="text-lg font-bold text-success">{insight.marketValue}</div>
                                </div>
                            </div>

                            {/* AI Metrics */}
                            <div className="grid grid-cols-2 gap-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Brandability:</span>
                                    <span className="font-medium text-foreground">{insight.aiAnalysis.brandability}%</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Market Potential:</span>
                                    <span className="font-medium text-foreground">{insight.aiAnalysis.marketPotential}%</span>
                                </div>
                            </div>
                        </div>

                        {/* AI Recommendation */}
                        <div className={`
              p-3 rounded-lg border-l-4 mb-4
              ${insight.opportunity === 'high'
                                ? 'bg-success/10 border-success text-success'
                                : insight.opportunity === 'medium'
                                    ? 'bg-warning/10 border-warning text-warning'
                                    : 'bg-muted/50 border-muted-foreground text-muted-foreground'
                            }
            `}>
                            <div className="flex items-center gap-2">
                                <Brain className="w-4 h-4" />
                                <span className="text-sm font-medium">AI Recommendation</span>
                            </div>
                            <p className="text-xs mt-1 opacity-90">{insight.suggestedAction}</p>
                        </div>

                        {/* Confidence Score */}
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">AI Confidence:</span>
                            <div className="flex items-center gap-2">
                                <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-primary rounded-full transition-all duration-1000"
                                        style={{ width: `${insight.confidence}%` }}
                                    ></div>
                                </div>
                                <span className="text-sm font-medium text-foreground">{insight.confidence}%</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Market Trends */}
            <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center gap-3 mb-6">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-semibold text-card-foreground">AI Market Intelligence</h3>
                    <div className="ml-auto text-sm text-muted-foreground">Updated 5 minutes ago</div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {marketTrends.map((trend, index) => (
                        <div key={index} className="bg-muted/30 rounded-lg p-4">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="text-sm font-medium text-card-foreground">{trend.category}</h4>
                                {trend.trend === 'up' ? (
                                    <ArrowUpRight className="w-4 h-4 text-success" />
                                ) : (
                                    <ArrowDownRight className="w-4 h-4 text-destructive" />
                                )}
                            </div>
                            <div className={`text-2xl font-bold mb-1 ${trend.trend === 'up' ? 'text-success' : 'text-destructive'
                                }`}>
                                {trend.trend === 'up' ? '+' : ''}{trend.change}%
                            </div>
                            <p className="text-xs text-muted-foreground">{trend.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
