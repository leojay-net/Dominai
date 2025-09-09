'use client';

import { useState } from 'react';
import { AIInsightsPanel } from '@/components/ai/ai-insights-panel';
import { DomainScoring } from '@/components/ai/domain-scoring';
import { IntelligentAlerts } from '@/components/ai/intelligent-alerts';
import {
  LayoutDashboard,
  Brain,
  Bell,
  Zap,
  Target,
  BarChart3
} from 'lucide-react';

type TabType = 'dashboard' | 'scoring' | 'alerts';

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');

  const tabs = [
    {
      id: 'dashboard' as TabType,
      label: 'AI Dashboard',
      icon: LayoutDashboard,
      description: 'Real-time AI insights and market intelligence'
    },
    {
      id: 'scoring' as TabType,
      label: 'Domain Analyzer',
      icon: Brain,
      description: 'AI-powered domain scoring and analysis'
    },
    {
      id: 'alerts' as TabType,
      label: 'Smart Alerts',
      icon: Bell,
      description: 'Intelligent notifications and opportunities'
    }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <AIInsightsPanel />;
      case 'scoring':
        return <DomainScoring />;
      case 'alerts':
        return <IntelligentAlerts />;
      default:
        return <AIInsightsPanel />;
    }
  };

  return (
    <div className="min-h-full bg-background">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-background border-b border-border">
        <div className="container mx-auto px-6 py-12">
          <div className="max-w-4xl">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center">
                <Brain className="w-8 h-8 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-foreground mb-2">
                  Welcome to <span className="text-primary">Dominai</span>
                </h1>
                <p className="text-xl text-muted-foreground">
                  Your AI-powered domain intelligence agent for smarter investments
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-success/20 rounded-lg flex items-center justify-center">
                  <Zap className="w-4 h-4 text-success" />
                </div>
                <div>
                  <div className="font-semibold text-foreground">AI-Powered Analysis</div>
                  <div className="text-sm text-muted-foreground">Advanced domain scoring & insights</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-warning/20 rounded-lg flex items-center justify-center">
                  <Target className="w-4 h-4 text-warning" />
                </div>
                <div>
                  <div className="font-semibold text-foreground">Smart Opportunities</div>
                  <div className="text-sm text-muted-foreground">Real-time investment alerts</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary/20 rounded-lg flex items-center justify-center">
                  <BarChart3 className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <div className="font-semibold text-foreground">Market Intelligence</div>
                  <div className="text-sm text-muted-foreground">Trend analysis & predictions</div>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-background/50 backdrop-blur-sm rounded-xl p-6 border border-border/50">
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">1,247</div>
                <div className="text-sm text-muted-foreground">Domains Analyzed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-success">89%</div>
                <div className="text-sm text-muted-foreground">AI Accuracy</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-warning">34</div>
                <div className="text-sm text-muted-foreground">Opportunities</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">$2.3M</div>
                <div className="text-sm text-muted-foreground">Value Tracked</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-16 z-20">
        <div className="container mx-auto px-6">
          <div className="flex gap-1 py-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center gap-3 px-6 py-4 rounded-lg transition-all duration-200 
                    hover:bg-nav-hover group relative
                    ${isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-foreground hover:text-foreground'
                    }
                  `}
                >
                  <Icon className={`
                    w-5 h-5 transition-colors
                    ${isActive ? 'text-primary-foreground' : 'text-muted-foreground group-hover:text-foreground'}
                  `} />
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-medium">{tab.label}</span>
                    <span className={`
                      text-xs transition-colors hidden sm:block
                      ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}
                    `}>
                      {tab.description}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        <div className="animate-fade-in">
          {renderTabContent()}
        </div>
      </div>

      {/* AI Status Indicator */}
      <div className="fixed bottom-6 right-6 z-50">
        <div className="bg-card border border-border rounded-full p-3 shadow-lg flex items-center gap-3">
          <div className="w-3 h-3 bg-success rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-card-foreground pr-2">AI Active</span>
        </div>
      </div>
    </div>
  );
}
