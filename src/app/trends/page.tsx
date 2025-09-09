'use client';

import { useState } from 'react';
import {
    TrendingUp,
    TrendingDown,
    Activity,
    Globe,
    Zap,
    AlertTriangle,
    Target
} from 'lucide-react';

export default function TrendsPage() {
    const [selectedTrend, setSelectedTrend] = useState('domains');

    const trendCategories = [
        { id: 'domains', label: 'Domain Trends', icon: Globe },
        { id: 'pricing', label: 'Pricing Trends', icon: TrendingUp },
        { id: 'sectors', label: 'Sector Analysis', icon: Target },
        { id: 'ai', label: 'AI Predictions', icon: Zap }
    ];

    const marketTrends = [
        {
            title: 'AI Domains Surge',
            description: 'Artificial Intelligence related domains showing unprecedented growth',
            change: '+67%',
            trend: 'up',
            timeframe: 'Last 30 days',
            impact: 'High',
            domains: ['ai-startup.com', 'machine-learning.io', 'neural-net.ai']
        },
        {
            title: 'Crypto Recovery',
            description: 'Cryptocurrency domains recovering after market stabilization',
            change: '+34%',
            trend: 'up',
            timeframe: 'Last 14 days',
            impact: 'Medium',
            domains: ['crypto-exchange.com', 'bitcoin-trading.net', 'defi-protocol.io']
        },
        {
            title: 'Tech Consolidation',
            description: 'Traditional tech domains seeing steady but slower growth',
            change: '+12%',
            trend: 'up',
            timeframe: 'Last 60 days',
            impact: 'Low',
            domains: ['tech-solutions.com', 'software-dev.net', 'cloud-services.io']
        },
        {
            title: 'Metaverse Cooling',
            description: 'Virtual reality and metaverse domains experiencing decline',
            change: '-23%',
            trend: 'down',
            timeframe: 'Last 45 days',
            impact: 'Medium',
            domains: ['virtual-world.com', 'metaverse-hub.io', 'vr-platform.net']
        }
    ];

    const sectorAnalysis = [
        { sector: 'Artificial Intelligence', growth: '+45%', value: '$890K', domains: 234 },
        { sector: 'Blockchain & Crypto', growth: '+23%', value: '$750K', domains: 187 },
        { sector: 'FinTech', growth: '+18%', value: '$650K', domains: 156 },
        { sector: 'HealthTech', growth: '+15%', value: '$480K', domains: 143 },
        { sector: 'EdTech', growth: '+12%', value: '$320K', domains: 98 },
        { sector: 'SaaS Tools', growth: '+8%', value: '$280K', domains: 89 }
    ];

    const predictions = [
        {
            title: 'Quantum Computing Domains',
            prediction: 'Expected to see 200%+ growth in the next 6 months',
            confidence: 87,
            timeframe: '6 months',
            category: 'Emerging Tech'
        },
        {
            title: 'Sustainable Tech',
            prediction: 'Green and renewable energy domains will outperform market by 40%',
            confidence: 92,
            timeframe: '3 months',
            category: 'Environmental'
        },
        {
            title: 'Web3 Integration',
            prediction: 'Decentralized web domains will gain mainstream adoption',
            confidence: 78,
            timeframe: '12 months',
            category: 'Blockchain'
        }
    ];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-foreground">Market Trends</h1>
                <p className="text-muted-foreground mt-2">
                    AI-powered market intelligence and trend analysis
                </p>
            </div>

            {/* Trend Categories */}
            <div className="flex gap-2 p-1 bg-background border border-border rounded-lg">
                {trendCategories.map((category) => {
                    const Icon = category.icon;
                    const isActive = selectedTrend === category.id;

                    return (
                        <button
                            key={category.id}
                            onClick={() => setSelectedTrend(category.id)}
                            className={`
                flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200
                ${isActive
                                    ? 'bg-primary text-primary-foreground shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-nav-hover'
                                }
              `}
                        >
                            <Icon className="w-4 h-4" />
                            <span className="text-sm font-medium">{category.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* Market Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-success/20 rounded-lg flex items-center justify-center">
                            <TrendingUp className="w-4 h-4 text-success" />
                        </div>
                        <div className="text-foreground font-medium">Market Growth</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">+28.4%</div>
                    <div className="text-sm text-success">This quarter</div>
                </div>

                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-primary/20 rounded-lg flex items-center justify-center">
                            <Activity className="w-4 h-4 text-primary" />
                        </div>
                        <div className="text-foreground font-medium">Active Trends</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">24</div>
                    <div className="text-sm text-success">+6 new</div>
                </div>

                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-warning/20 rounded-lg flex items-center justify-center">
                            <AlertTriangle className="w-4 h-4 text-warning" />
                        </div>
                        <div className="text-foreground font-medium">Market Volatility</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">Medium</div>
                    <div className="text-sm text-muted-foreground">Stable conditions</div>
                </div>

                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-info/20 rounded-lg flex items-center justify-center">
                            <Zap className="w-4 h-4 text-info" />
                        </div>
                        <div className="text-foreground font-medium">AI Confidence</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">91.3%</div>
                    <div className="text-sm text-success">High accuracy</div>
                </div>
            </div>

            {/* Current Trends */}
            <div className="bg-card rounded-xl border border-border p-6">
                <div className="flex items-center gap-3 mb-6">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    <h2 className="text-xl font-semibold text-foreground">Current Market Trends</h2>
                </div>

                <div className="space-y-6">
                    {marketTrends.map((trend, index) => (
                        <div key={index} className="p-4 bg-background border border-border rounded-lg">
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <h3 className="font-semibold text-foreground">{trend.title}</h3>
                                        <div className={`flex items-center gap-1 px-2 py-1 rounded text-sm font-medium ${trend.trend === 'up'
                                            ? 'bg-success/20 text-success'
                                            : 'bg-destructive/20 text-destructive'
                                            }`}>
                                            {trend.trend === 'up' ? (
                                                <TrendingUp className="w-3 h-3" />
                                            ) : (
                                                <TrendingDown className="w-3 h-3" />
                                            )}
                                            {trend.change}
                                        </div>
                                    </div>
                                    <p className="text-muted-foreground text-sm mb-3">{trend.description}</p>

                                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                        <span>{trend.timeframe}</span>
                                        <span className={`px-2 py-1 rounded ${trend.impact === 'High'
                                            ? 'bg-destructive/20 text-destructive'
                                            : trend.impact === 'Medium'
                                                ? 'bg-warning/20 text-warning'
                                                : 'bg-info/20 text-info'
                                            }`}>
                                            {trend.impact} Impact
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <div className="text-sm font-medium text-foreground mb-2">Example Domains:</div>
                                <div className="flex flex-wrap gap-2">
                                    {trend.domains.map((domain, domainIndex) => (
                                        <span
                                            key={domainIndex}
                                            className="px-3 py-1 bg-secondary text-secondary-foreground rounded-lg text-sm"
                                        >
                                            {domain}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Sector Analysis */}
            <div className="bg-card rounded-xl border border-border p-6">
                <div className="flex items-center gap-3 mb-6">
                    <Target className="w-5 h-5 text-primary" />
                    <h2 className="text-xl font-semibold text-foreground">Sector Performance</h2>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-border">
                                <th className="text-left py-3 text-muted-foreground font-medium">Sector</th>
                                <th className="text-left py-3 text-muted-foreground font-medium">Growth</th>
                                <th className="text-left py-3 text-muted-foreground font-medium">Total Value</th>
                                <th className="text-left py-3 text-muted-foreground font-medium">Domains</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sectorAnalysis.map((sector, index) => (
                                <tr key={index} className="border-b border-border/50">
                                    <td className="py-4">
                                        <div className="font-medium text-foreground">{sector.sector}</div>
                                    </td>
                                    <td className="py-4">
                                        <div className="flex items-center gap-1 text-success font-medium">
                                            <TrendingUp className="w-4 h-4" />
                                            {sector.growth}
                                        </div>
                                    </td>
                                    <td className="py-4">
                                        <span className="font-semibold text-foreground">{sector.value}</span>
                                    </td>
                                    <td className="py-4">
                                        <span className="text-foreground">{sector.domains}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* AI Predictions */}
            <div className="bg-card rounded-xl border border-border p-6">
                <div className="flex items-center gap-3 mb-6">
                    <Zap className="w-5 h-5 text-primary" />
                    <h2 className="text-xl font-semibold text-foreground">AI Predictions</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {predictions.map((prediction, index) => (
                        <div key={index} className="p-4 bg-background border border-border rounded-lg">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="font-semibold text-foreground">{prediction.title}</h3>
                                <div className="text-xs px-2 py-1 bg-primary/20 text-primary rounded">
                                    {prediction.category}
                                </div>
                            </div>

                            <p className="text-sm text-muted-foreground mb-4">{prediction.prediction}</p>

                            <div className="flex items-center justify-between">
                                <div className="text-xs text-muted-foreground">{prediction.timeframe}</div>
                                <div className="flex items-center gap-2">
                                    <div className="text-xs text-muted-foreground">Confidence:</div>
                                    <div className="text-sm font-semibold text-success">{prediction.confidence}%</div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
