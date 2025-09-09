'use client';

import { useState } from 'react';
import { Search, Filter, Zap, TrendingUp, Star } from 'lucide-react';
import { DomainScoring } from '@/components/ai/domain-scoring';

export default function DomainSearchPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [selectedDomain, setSelectedDomain] = useState<string | null>(null);

    const trendingDomains = [
        { name: 'techstartup.ai', price: '$15,000', trend: '+23%', score: 8.7 },
        { name: 'crypto-finance.com', price: '$8,500', trend: '+18%', score: 9.1 },
        { name: 'sustainable-tech.io', price: '$12,000', trend: '+15%', score: 8.3 },
        { name: 'healthtech-solutions.net', price: '$6,800', trend: '+12%', score: 7.9 }
    ];

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;

        setIsSearching(true);
        // Simulate search delay
        setTimeout(() => {
            setIsSearching(false);
            setSelectedDomain(searchQuery);
        }, 2000);
    };

    if (selectedDomain) {
        return (
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Domain Analysis</h1>
                        <p className="text-muted-foreground mt-2">
                            AI-powered analysis for <span className="font-semibold">{selectedDomain}</span>
                        </p>
                    </div>
                    <button
                        onClick={() => setSelectedDomain(null)}
                        className="px-4 py-2 text-sm bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition-colors"
                    >
                        New Search
                    </button>
                </div>

                <DomainScoring />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-foreground">Domain Search</h1>
                <p className="text-muted-foreground mt-2">
                    Find and analyze premium domains with AI-powered insights
                </p>
            </div>

            {/* Search Section */}
            <div className="bg-card rounded-xl border border-border p-6">
                <div className="flex gap-4 mb-6">
                    <div className="flex-1">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Enter domain name (e.g., example.com)"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                                className="w-full pl-10 pr-4 py-3 bg-input border border-input-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                            />
                        </div>
                    </div>
                    <button
                        onClick={handleSearch}
                        disabled={!searchQuery.trim() || isSearching}
                        className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                    >
                        {isSearching ? (
                            <>
                                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                                Analyzing...
                            </>
                        ) : (
                            <>
                                <Zap className="w-4 h-4" />
                                AI Analyze
                            </>
                        )}
                    </button>
                </div>

                <div className="flex gap-4 text-sm">
                    <button className="flex items-center gap-2 px-3 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition-colors">
                        <Filter className="w-4 h-4" />
                        Filters
                    </button>
                    <button className="px-3 py-2 text-muted-foreground hover:text-foreground transition-colors">
                        Advanced Search
                    </button>
                </div>
            </div>

            {/* Trending Domains */}
            <div className="bg-card rounded-xl border border-border p-6">
                <div className="flex items-center gap-3 mb-6">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    <h2 className="text-xl font-semibold text-foreground">Trending Domains</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {trendingDomains.map((domain, index) => (
                        <div
                            key={index}
                            className="p-4 bg-background border border-border rounded-lg hover:border-border-hover transition-colors cursor-pointer group"
                            onClick={() => setSelectedDomain(domain.name)}
                        >
                            <div className="flex items-center justify-between mb-3">
                                <div className="font-medium text-foreground group-hover:text-primary transition-colors">
                                    {domain.name}
                                </div>
                                <div className="flex items-center gap-1">
                                    <Star className="w-4 h-4 text-warning fill-warning" />
                                    <span className="text-sm font-medium text-foreground">{domain.score}</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-lg font-semibold text-foreground">{domain.price}</span>
                                <span className="text-sm text-success font-medium">{domain.trend}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-primary/20 rounded-lg flex items-center justify-center">
                            <Search className="w-4 h-4 text-primary" />
                        </div>
                        <div className="text-foreground font-medium">Domains Searched</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">1,247</div>
                    <div className="text-sm text-success">+156 this week</div>
                </div>

                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-success/20 rounded-lg flex items-center justify-center">
                            <TrendingUp className="w-4 h-4 text-success" />
                        </div>
                        <div className="text-foreground font-medium">AI Accuracy</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">94.2%</div>
                    <div className="text-sm text-success">+2.1% this month</div>
                </div>

                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-warning/20 rounded-lg flex items-center justify-center">
                            <Star className="w-4 h-4 text-warning" />
                        </div>
                        <div className="text-foreground font-medium">High Value Finds</div>
                    </div>
                    <div className="text-2xl font-bold text-foreground">23</div>
                    <div className="text-sm text-success">+8 this week</div>
                </div>
            </div>
        </div>
    );
}
