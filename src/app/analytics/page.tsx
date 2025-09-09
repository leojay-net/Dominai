import { BarChart3, TrendingUp, Target, Brain, Filter, Download } from 'lucide-react';

async function fetchMetrics() {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || ''}/api/metrics/overview`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
}

export default async function AnalyticsPage() {
    const metrics = await fetchMetrics();
    // Placeholder arrays (can later fetch dynamic lists)
    const topDomains = [
        { name: 'ai-startup.com', score: 9.4, value: '$45,000', change: '+15%' },
        { name: 'crypto-trading.io', score: 9.1, value: '$38,000', change: '+12%' },
        { name: 'tech-solutions.ai', score: 8.9, value: '$32,000', change: '+8%' },
        { name: 'blockchain-dev.com', score: 8.7, value: '$28,000', change: '+18%' },
        { name: 'fintech-hub.net', score: 8.5, value: '$25,000', change: '+6%' }
    ];
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">AI Analytics</h1>
                    <p className="text-muted-foreground mt-2">Deep domain intelligence and market analysis</p>
                </div>
                <div className="flex items-center gap-3">
                    <Download className="w-4 h-4 text-muted-foreground" />
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-primary/20 rounded-lg flex items-center justify-center">
                            <BarChart3 className="w-4 h-4 text-primary" />
                        </div>
                        <div className="text-foreground font-medium">Total Domains</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">{metrics?.totalDomains ?? '—'}</div>
                    <div className="text-sm text-success">{metrics?.growth ?? ''}</div>
                </div>
                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-success/20 rounded-lg flex items-center justify-center">
                            <Brain className="w-4 h-4 text-success" />
                        </div>
                        <div className="text-foreground font-medium">Avg AI Score</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">{metrics?.avgScore ?? '—'}</div>
                    <div className="text-sm text-success">+0.3 this week</div>
                </div>
                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-warning/20 rounded-lg flex items-center justify-center">
                            <Target className="w-4 h-4 text-warning" />
                        </div>
                        <div className="text-foreground font-medium">Total Value</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">{metrics?.totalValueFormatted ?? '$—'}</div>
                    <div className="text-sm text-success">+12.4% this month</div>
                </div>
                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-destructive/20 rounded-lg flex items-center justify-center">
                            <TrendingUp className="w-4 h-4 text-destructive" />
                        </div>
                        <div className="text-foreground font-medium">Opportunities</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">{metrics?.opportunities ?? '—'}</div>
                    <div className="text-sm text-success">+8 new</div>
                </div>
                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-info/20 rounded-lg flex items-center justify-center">
                            <Brain className="w-4 h-4 text-info" />
                        </div>
                        <div className="text-foreground font-medium">AI Accuracy</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">94.2%</div>
                    <div className="text-sm text-success">+1.8% improved</div>
                </div>
            </div>
            <div className="bg-card rounded-xl border border-border p-6">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <TrendingUp className="w-5 h-5 text-primary" />
                        <h2 className="text-xl font-semibold text-foreground">Top Performing Domains</h2>
                    </div>
                    <button className="flex items-center gap-2 px-3 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition-colors">
                        <Filter className="w-4 h-4" />
                        Filter
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-border">
                                <th className="text-left py-3 text-muted-foreground font-medium">Domain</th>
                                <th className="text-left py-3 text-muted-foreground font-medium">AI Score</th>
                                <th className="text-left py-3 text-muted-foreground font-medium">Estimated Value</th>
                                <th className="text-left py-3 text-muted-foreground font-medium">Change</th>
                                <th className="text-right py-3 text-muted-foreground font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {topDomains.map((domain, index) => (
                                <tr key={index} className="border-b border-border/50 hover:bg-background/50">
                                    <td className="py-4"><div className="font-medium text-foreground">{domain.name}</div></td>
                                    <td className="py-4"><div className="flex items-center gap-2"><div className="w-2 h-2 bg-success rounded-full"></div><span className="font-medium text-foreground">{domain.score}</span></div></td>
                                    <td className="py-4"><span className="font-semibold text-foreground">{domain.value}</span></td>
                                    <td className="py-4"><span className="text-success font-medium">{domain.change}</span></td>
                                    <td className="py-4 text-right"><button className="text-primary hover:text-primary/80 text-sm font-medium">View Details</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
