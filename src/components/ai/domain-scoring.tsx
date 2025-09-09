'use client';

import { useState } from 'react';
import {
    Brain,
    Target,
    TrendingUp,
    Building,
    Clock,
    Zap,
    CheckCircle,
    AlertCircle
} from 'lucide-react';

interface DomaMetadata {
    tokenCount: number;
    tokenIds: string[];
    network: string;
}

interface DomainAnalysis {
    domain: string;
    overallScore: number;
    metrics: {
        brandability: { score: number; reasoning: string; };
        memorability: { score: number; reasoning: string; };
        industryRelevance: { score: number; reasoning: string; industries: string[]; };
        marketPotential: { score: number; reasoning: string; };
        seoValue: { score: number; reasoning: string; };
    };
    businessUseCases: string[];
    investmentThesis: string;
    riskFactors: string[];
    opportunities: string[];
    priceRecommendation: {
        buyBelow: string;
        fairValue: string;
        sellAbove: string;
    };
    doma?: DomaMetadata | null;
}

interface DomainScoringProps {
    onAnalyze?: (domain: string) => void;
}

export function DomainScoring({ onAnalyze }: DomainScoringProps) {
    const [domain, setDomain] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysis, setAnalysis] = useState<DomainAnalysis | null>(null);

    const handleAnalyze = async () => {
        if (!domain.trim()) return;

        setIsAnalyzing(true);
        onAnalyze?.(domain);
        setAnalysis(null);

        try {
            const res = await fetch('/api/ai/domain/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ domain })
            });
            const data = await res.json();
            if (!res.ok || !data.analysis) throw new Error(data.error || 'AI analysis failed');
            const a = data.analysis;
            const domaMeta = data.doma;
            setAnalysis({
                domain,
                overallScore: a.overall,
                metrics: {
                    brandability: { score: a.brandability.score, reasoning: a.brandability.reasoning },
                    memorability: { score: a.memorability.score, reasoning: a.memorability.reasoning },
                    industryRelevance: { score: a.industryRelevance.score, reasoning: a.industryRelevance.reasoning, industries: a.industryRelevance.industries },
                    marketPotential: { score: a.marketPotential.score, reasoning: a.marketPotential.reasoning },
                    seoValue: { score: a.seoValue.score, reasoning: a.seoValue.reasoning }
                },
                businessUseCases: a.businessUseCases,
                investmentThesis: a.investmentThesis,
                riskFactors: a.riskFactors,
                opportunities: a.opportunities,
                priceRecommendation: a.priceRecommendation,
                doma: domaMeta ? {
                    tokenCount: Number(domaMeta.tokenCount) || 0,
                    tokenIds: Array.isArray(domaMeta.tokenIds) ? (domaMeta.tokenIds as string[]) : [],
                    network: String(domaMeta.network || '')
                } : null
            });
        } catch (e) {
            console.error(e);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const getScoreColor = (score: number) => {
        if (score >= 85) return 'text-success';
        if (score >= 70) return 'text-warning';
        return 'text-destructive';
    };

    const getScoreBg = (score: number) => {
        if (score >= 85) return 'bg-success';
        if (score >= 70) return 'bg-warning';
        return 'bg-destructive';
    };

    return (
        <div className="space-y-6">
            {/* Input Section */}
            <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                        <Brain className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-card-foreground">AI Domain Analyzer</h2>
                        <p className="text-sm text-muted-foreground">Get comprehensive AI-powered domain analysis</p>
                    </div>
                </div>

                <div className="flex gap-3">
                    <div className="flex-1">
                        <input
                            type="text"
                            value={domain}
                            onChange={(e) => setDomain(e.target.value)}
                            placeholder="Enter domain name (e.g., quantumtech.eth)"
                            className="
                w-full px-4 py-3 
                bg-input border border-border rounded-lg
                focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
                text-foreground placeholder:text-muted-foreground
              "
                            onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                        />
                    </div>
                    <button
                        onClick={handleAnalyze}
                        disabled={isAnalyzing || !domain.trim()}
                        className="
              px-6 py-3 bg-primary text-primary-foreground rounded-lg
              hover:bg-primary/90 transition-colors
              disabled:opacity-50 disabled:cursor-not-allowed
              flex items-center gap-2 font-medium
            "
                    >
                        {isAnalyzing ? (
                            <>
                                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                                Analyzing...
                            </>
                        ) : (
                            <>
                                <Zap className="w-4 h-4" />
                                Analyze with AI
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Loading State */}
            {isAnalyzing && (
                <div className="bg-card border border-border rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                        <span className="font-medium text-card-foreground">AI Analysis in Progress</span>
                    </div>
                    <div className="space-y-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-success" />
                            Analyzing brandability and memorability
                        </div>
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-success" />
                            Evaluating market potential and trends
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                            Generating investment recommendations
                        </div>
                    </div>
                </div>
            )}

            {/* Analysis Results */}
            {analysis && (
                <div className="space-y-6 animate-slide-in">
                    {/* Overall Score */}
                    <div className="bg-card border border-border rounded-xl p-6">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h3 className="text-xl font-bold text-card-foreground">{analysis.domain}</h3>
                                <p className="text-muted-foreground">AI-Powered Domain Analysis</p>
                            </div>
                            <div className="text-center">
                                <div className={`text-4xl font-bold ${getScoreColor(analysis.overallScore)}`}>
                                    {analysis.overallScore}
                                </div>
                                <div className="text-sm text-muted-foreground">Overall Score</div>
                            </div>
                        </div>

                        {/* Metrics Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                            {Object.entries(analysis.metrics).map(([key, metric]) => (
                                <div key={key} className="bg-muted/30 rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm font-medium text-card-foreground capitalize">
                                            {key.replace(/([A-Z])/g, ' $1').trim()}
                                        </span>
                                        <span className={`text-lg font-bold ${getScoreColor(metric.score)}`}>
                                            {metric.score}%
                                        </span>
                                    </div>
                                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                                        <div
                                            className={`h-full ${getScoreBg(metric.score)} transition-all duration-1000`}
                                            style={{ width: `${metric.score}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Investment Thesis */}
                    <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border border-primary/20 rounded-xl p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <Target className="w-5 h-5 text-primary" />
                            <h4 className="text-lg font-semibold text-foreground">AI Investment Thesis</h4>
                        </div>
                        <p className="text-foreground leading-relaxed">{analysis.investmentThesis}</p>
                    </div>

                    {/* Price Recommendations */}
                    <div className="bg-card border border-border rounded-xl p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <TrendingUp className="w-5 h-5 text-success" />
                            <h4 className="text-lg font-semibold text-card-foreground">AI Price Recommendations</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="bg-success/10 border border-success/20 rounded-lg p-4">
                                <div className="text-success text-sm font-medium">Buy Below</div>
                                <div className="text-2xl font-bold text-success">{analysis.priceRecommendation.buyBelow}</div>
                                <div className="text-xs text-success/80">Strong value opportunity</div>
                            </div>
                            <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
                                <div className="text-warning text-sm font-medium">Fair Value</div>
                                <div className="text-2xl font-bold text-warning">{analysis.priceRecommendation.fairValue}</div>
                                <div className="text-xs text-warning/80">Balanced investment</div>
                            </div>
                            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                                <div className="text-destructive text-sm font-medium">Sell Above</div>
                                <div className="text-2xl font-bold text-destructive">{analysis.priceRecommendation.sellAbove}</div>
                                <div className="text-xs text-destructive/80">Take profit zone</div>
                            </div>
                        </div>
                    </div>

                    {/* Opportunities & Risks */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-card border border-border rounded-xl p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <CheckCircle className="w-5 h-5 text-success" />
                                <h4 className="text-lg font-semibold text-card-foreground">Opportunities</h4>
                            </div>
                            <ul className="space-y-2">
                                {analysis.opportunities.map((opportunity, index) => (
                                    <li key={index} className="flex items-start gap-2">
                                        <div className="w-1.5 h-1.5 bg-success rounded-full mt-2 flex-shrink-0" />
                                        <span className="text-sm text-card-foreground">{opportunity}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="bg-card border border-border rounded-xl p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <AlertCircle className="w-5 h-5 text-warning" />
                                <h4 className="text-lg font-semibold text-card-foreground">Risk Factors</h4>
                            </div>
                            <ul className="space-y-2">
                                {analysis.riskFactors.map((risk, index) => (
                                    <li key={index} className="flex items-start gap-2">
                                        <div className="w-1.5 h-1.5 bg-warning rounded-full mt-2 flex-shrink-0" />
                                        <span className="text-sm text-card-foreground">{risk}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Business Use Cases */}
                    <div className="bg-card border border-border rounded-xl p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <Building className="w-5 h-5 text-primary" />
                            <h4 className="text-lg font-semibold text-card-foreground">AI-Suggested Business Use Cases</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {analysis.businessUseCases.map((useCase, index) => (
                                <div key={index} className="bg-muted/30 rounded-lg p-3">
                                    <span className="text-sm text-card-foreground">{useCase}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Doma Enrichment */}
                    {analysis.doma && (
                        <div className="bg-card border border-border rounded-xl p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <Clock className="w-5 h-5 text-primary" />
                                <h4 className="text-lg font-semibold text-card-foreground">Doma Network Metadata</h4>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                <div className="bg-muted/30 rounded-lg p-4">
                                    <div className="text-muted-foreground mb-1">Network</div>
                                    <div className="font-medium text-foreground">{analysis.doma.network}</div>
                                </div>
                                <div className="bg-muted/30 rounded-lg p-4">
                                    <div className="text-muted-foreground mb-1">Token Count</div>
                                    <div className="font-medium text-foreground">{analysis.doma.tokenCount}</div>
                                </div>
                                <div className="bg-muted/30 rounded-lg p-4">
                                    <div className="text-muted-foreground mb-1">Token IDs</div>
                                    <div className="font-medium text-foreground truncate">{analysis.doma.tokenIds.slice(0, 3).join(', ') || '—'}</div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
