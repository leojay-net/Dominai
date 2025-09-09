'use client';

import { useState, useEffect } from 'react';
import {
    Bell,
    Brain,
    TrendingUp,
    Clock,
    Zap,
    Target,
    Eye,
    Star,
    ArrowUpRight
} from 'lucide-react';

interface SmartAlert {
    id: string;
    type: 'opportunity' | 'price_drop' | 'market_trend' | 'expiration' | 'ai_insight';
    title: string;
    domain: string;
    message: string;
    aiAnalysis: {
        confidence: number;
        reasoning: string;
        recommendation: string;
        urgency: 'high' | 'medium' | 'low';
    };
    data: {
        currentPrice?: string;
        suggestedPrice?: string;
        marketValue?: string;
        savings?: string;
        timeLeft?: string;
        trend?: string;
    };
    timestamp: string;
    isRead: boolean;
    actionUrl?: string;
}

export function IntelligentAlerts() {
    const [alerts, setAlerts] = useState<SmartAlert[]>([]);
    const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let abort = false;
        async function loadInitial() {
            setIsLoading(true);
            setError(null);
            try {
                const seeds = ['quantumtech.eth', 'defibank.xyz', 'metacoffee.com'];
                const generated: SmartAlert[] = [];
                for (const d of seeds) {
                    const res = await fetch('/api/ai/alerts/generate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ domain: d, marketData: { sample: true } })
                    });
                    const data = await res.json();
                    if (res.ok && data.alert) {
                        generated.push({
                            id: crypto.randomUUID(),
                            type: 'opportunity',
                            domain: d,
                            title: data.alert.title,
                            message: data.alert.message,
                            aiAnalysis: data.alert.aiAnalysis,
                            data: {},
                            timestamp: 'just now',
                            isRead: false
                        });
                    }
                }
                if (!abort) {
                    setAlerts(generated);
                }
            } catch {
                if (!abort) setError('Failed to load AI alerts');
            } finally {
                if (!abort) setIsLoading(false);
            }
        }
        loadInitial();
        return () => { abort = true; };
    }, []);

    const filteredAlerts = filter === 'all'
        ? alerts
        : alerts.filter(alert => alert.aiAnalysis.urgency === filter);

    const getTypeIcon = (type: SmartAlert['type']) => {
        switch (type) {
            case 'opportunity': return <Target className="w-4 h-4" />;
            case 'price_drop': return <TrendingUp className="w-4 h-4" />;
            case 'market_trend': return <ArrowUpRight className="w-4 h-4" />;
            case 'expiration': return <Clock className="w-4 h-4" />;
            case 'ai_insight': return <Brain className="w-4 h-4" />;
        }
    };

    const getTypeColor = (type: SmartAlert['type']) => {
        switch (type) {
            case 'opportunity': return 'text-success bg-success/10 border-success/20';
            case 'price_drop': return 'text-primary bg-primary/10 border-primary/20';
            case 'market_trend': return 'text-warning bg-warning/10 border-warning/20';
            case 'expiration': return 'text-destructive bg-destructive/10 border-destructive/20';
            case 'ai_insight': return 'text-purple-500 bg-purple-500/10 border-purple-500/20';
        }
    };

    const getUrgencyColor = (urgency: string) => {
        switch (urgency) {
            case 'high': return 'text-destructive bg-destructive/10';
            case 'medium': return 'text-warning bg-warning/10';
            case 'low': return 'text-success bg-success/10';
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-card border border-border rounded-xl p-6">
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 skeleton rounded-lg"></div>
                            <div className="flex-1 space-y-2">
                                <div className="w-3/4 h-4 skeleton rounded"></div>
                                <div className="w-1/2 h-3 skeleton rounded"></div>
                                <div className="w-full h-3 skeleton rounded"></div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (error) {
        return <div className="p-6 bg-card border border-border rounded-xl text-center text-destructive text-sm">{error}</div>;
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border border-primary/20 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
                            <Bell className="w-6 h-6 text-primary-foreground" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-foreground">Smart Alerts</h2>
                            <p className="text-muted-foreground">AI-powered domain intelligence & opportunities</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2 px-3 py-2 bg-primary/20 text-primary rounded-full">
                            <Zap className="w-4 h-4 animate-pulse" />
                            <span className="text-sm font-medium">{alerts.filter(a => !a.isRead).length} New</span>
                        </div>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex gap-2">
                    {[
                        { key: 'all', label: 'All Alerts', count: alerts.length },
                        { key: 'high', label: 'High Priority', count: alerts.filter(a => a.aiAnalysis.urgency === 'high').length },
                        { key: 'medium', label: 'Medium', count: alerts.filter(a => a.aiAnalysis.urgency === 'medium').length },
                        { key: 'low', label: 'Low', count: alerts.filter(a => a.aiAnalysis.urgency === 'low').length }
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setFilter(tab.key as 'all' | 'high' | 'medium' | 'low')}
                            className={`
                px-4 py-2 rounded-lg text-sm font-medium transition-all
                ${filter === tab.key
                                    ? 'bg-primary text-primary-foreground shadow-sm'
                                    : 'text-foreground hover:bg-nav-hover'
                                }
              `}
                        >
                            {tab.label} ({tab.count})
                        </button>
                    ))}
                </div>
            </div>

            {/* Alerts List */}
            <div className="space-y-4">
                {filteredAlerts.map((alert) => (
                    <div
                        key={alert.id}
                        className={`
              bg-card border rounded-xl p-6 transition-all duration-300 hover:shadow-lg
              ${alert.isRead ? 'border-border' : 'border-primary/30 shadow-sm'}
              animate-slide-in
            `}
                    >
                        <div className="flex items-start gap-4">
                            {/* Type Icon */}
                            <div className={`
                w-10 h-10 rounded-lg border flex items-center justify-center
                ${getTypeColor(alert.type)}
              `}>
                                {getTypeIcon(alert.type)}
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between mb-3">
                                    <div>
                                        <div className="flex items-center gap-3 mb-1">
                                            <h3 className="font-semibold text-card-foreground">{alert.title}</h3>
                                            <div className={`
                        px-2 py-1 rounded-full text-xs font-medium capitalize
                        ${getUrgencyColor(alert.aiAnalysis.urgency)}
                      `}>
                                                {alert.aiAnalysis.urgency} Priority
                                            </div>
                                            {!alert.isRead && (
                                                <div className="w-2 h-2 bg-primary rounded-full"></div>
                                            )}
                                        </div>
                                        <p className="text-primary font-medium text-sm mb-2">{alert.domain}</p>
                                        <p className="text-muted-foreground text-sm mb-3">{alert.message}</p>
                                    </div>
                                    <span className="text-xs text-muted-foreground whitespace-nowrap">{alert.timestamp}</span>
                                </div>

                                {/* Data Grid */}
                                {alert.data && Object.keys(alert.data).length > 0 && (
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                                        {Object.entries(alert.data).map(([key, value]) => (
                                            value && (
                                                <div key={key} className="bg-muted/30 rounded-lg p-3">
                                                    <div className="text-xs text-muted-foreground capitalize mb-1">
                                                        {key.replace(/([A-Z])/g, ' $1').trim()}
                                                    </div>
                                                    <div className={`
                            text-sm font-semibold
                            ${key.includes('savings') || key.includes('trend') ? 'text-success' : 'text-foreground'}
                          `}>
                                                        {value}
                                                    </div>
                                                </div>
                                            )
                                        ))}
                                    </div>
                                )}

                                {/* AI Analysis */}
                                <div className="bg-gradient-to-r from-primary/5 to-transparent border border-primary/10 rounded-lg p-4 mb-4">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Brain className="w-4 h-4 text-primary" />
                                        <span className="text-sm font-semibold text-foreground">AI Analysis</span>
                                        <div className="ml-auto flex items-center gap-1">
                                            <Star className="w-3 h-3 text-warning fill-warning" />
                                            <span className="text-xs font-medium text-foreground">{alert.aiAnalysis.confidence}% Confidence</span>
                                        </div>
                                    </div>

                                    <p className="text-sm text-muted-foreground mb-3">{alert.aiAnalysis.reasoning}</p>

                                    <div className="bg-primary/10 border border-primary/20 rounded-lg p-3">
                                        <div className="text-xs text-primary font-medium mb-1">AI Recommendation</div>
                                        <p className="text-sm text-primary">{alert.aiAnalysis.recommendation}</p>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <button className="text-sm text-primary hover:text-primary/80 transition-colors">
                                            View Details
                                        </button>
                                        <span className="text-muted-foreground">•</span>
                                        <button className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                            Mark as Read
                                        </button>
                                    </div>

                                    {alert.actionUrl && (
                                        <button className="
                      px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium
                      hover:bg-primary/90 transition-colors flex items-center gap-2
                    ">
                                            <Eye className="w-4 h-4" />
                                            View Domain
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {filteredAlerts.length === 0 && (
                <div className="bg-card border border-border rounded-xl p-12 text-center">
                    <Bell className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-card-foreground mb-2">No alerts found</h3>
                    <p className="text-muted-foreground">No alerts match your current filter. Try selecting a different priority level.</p>
                </div>
            )}
        </div>
    );
}
