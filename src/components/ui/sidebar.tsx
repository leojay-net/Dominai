'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    Home,
    Search,
    Bell,
    TrendingUp,
    Brain,
    Settings,
    Menu,
    X,
    BarChart3,
    Coins
} from 'lucide-react';

interface SidebarProps {
    className?: string;
}

const navigationItems = [
    {
        title: 'Dashboard',
        href: '/',
        icon: Home,
        description: 'AI-powered domain overview'
    },
    {
        title: 'Domain Search',
        href: '/search',
        icon: Search,
        description: 'Find and analyze domains'
    },
    {
        title: 'Smart Alerts',
        href: '/alerts',
        icon: Bell,
        description: 'AI-generated insights'
    },
    {
        title: 'AI Analytics',
        href: '/analytics',
        icon: BarChart3,
        description: 'Deep domain intelligence'
    },
    {
        title: 'Market Trends',
        href: '/trends',
        icon: TrendingUp,
        description: 'Market intelligence'
    },
    {
        title: 'AI Scoring',
        href: '/scoring',
        icon: Brain,
        description: 'Domain valuation AI'
    },
    {
        title: 'Marketplace',
        href: '/marketplace',
        icon: Coins,
        description: 'Fees & currencies'
    }
];

export function Sidebar({ className }: SidebarProps) {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const pathname = usePathname();

    return (
        <div
            className={`
        fixed left-0 top-0 h-full bg-sidebar border-r border-sidebar-border z-40 
        transition-all duration-300 ease-in-out
        ${isCollapsed ? 'w-16' : 'w-64'}
        ${className}
      `}
        >
            <div className="flex flex-col h-full">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
                    <div className={`flex items-center gap-3 transition-all duration-300 ${isCollapsed ? 'opacity-0 w-0' : 'opacity-100'}`}>
                        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                            <Brain className="w-5 h-5 text-primary-foreground" />
                        </div>
                        <div className="flex flex-col">
                            <h1 className="text-lg font-bold text-foreground">Dominai</h1>
                            <p className="text-xs text-muted-foreground">Domain Intelligence</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsCollapsed(!isCollapsed)}
                        className="p-1.5 hover:bg-nav-hover rounded-lg transition-colors"
                    >
                        {isCollapsed ? (
                            <Menu className="w-4 h-4 text-muted-foreground" />
                        ) : (
                            <X className="w-4 h-4 text-muted-foreground" />
                        )}
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-2">
                    {navigationItems.map((item) => {
                        const isActive = pathname === item.href;
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200
                  hover:bg-nav-hover group relative
                  ${isActive
                                        ? 'bg-nav-active text-primary-foreground shadow-sm'
                                        : 'text-foreground hover:text-foreground'
                                    }
                `}
                            >
                                <Icon className={`
                  w-5 h-5 transition-colors
                  ${isActive ? 'text-primary-foreground' : 'text-muted-foreground group-hover:text-foreground'}
                `} />
                                <div className={`
                  flex flex-col transition-all duration-300
                  ${isCollapsed ? 'opacity-0 w-0' : 'opacity-100'}
                `}>
                                    <span className="text-sm font-medium">{item.title}</span>
                                    <span className={`
                    text-xs transition-colors
                    ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}
                  `}>
                                        {item.description}
                                    </span>
                                </div>

                                {/* Tooltip for collapsed state */}
                                {isCollapsed && (
                                    <div className="
                    absolute left-full ml-2 px-3 py-2 bg-card border border-border rounded-lg
                    opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity
                    whitespace-nowrap z-50 shadow-lg
                  ">
                                        <div className="text-sm font-medium text-card-foreground">{item.title}</div>
                                        <div className="text-xs text-muted-foreground">{item.description}</div>
                                    </div>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* Footer */}
                <div className="border-t border-sidebar-border p-4">
                    <Link
                        href="/settings"
                        className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-nav-hover transition-colors"
                    >
                        <Settings className="w-5 h-5 text-muted-foreground" />
                        <div className={`
              transition-all duration-300
              ${isCollapsed ? 'opacity-0 w-0' : 'opacity-100'}
            `}>
                            <span className="text-sm font-medium text-foreground">Settings</span>
                        </div>
                    </Link>
                </div>
            </div>
        </div>
    );
}
