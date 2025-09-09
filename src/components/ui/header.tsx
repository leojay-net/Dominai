'use client';

import { useState } from 'react';
import { Search, Bell, User, Settings, LogOut, Zap } from 'lucide-react';
import { AuthButton } from '@/components/AuthButton';
import { useSiweAuth } from '@/hooks/useSiweAuth';

interface HeaderProps {
    className?: string;
}

export function Header({ className }: HeaderProps) {
    const [showNotifications, setShowNotifications] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const { authenticated, address, signOut, loading } = useSiweAuth();

    const notifications = [
        {
            id: 1,
            title: 'AI Alert: Premium Domain Detected',
            message: 'quantumtech.eth listed 30% below market value',
            time: '2 min ago',
            type: 'opportunity'
        },
        {
            id: 2,
            title: 'Market Intelligence',
            message: 'Tech domains up 15% this week',
            time: '1 hour ago',
            type: 'insight'
        }
    ];

    return (
        <header className={`
      sticky top-0 z-30 bg-background/80 backdrop-blur-sm border-b border-border
      ${className}
    `}>
            <div className="flex items-center justify-between h-16 px-6">
                {/* Search Bar */}
                <div className="flex-1 max-w-2xl">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search domains, analyze with AI..."
                            className="
                w-full pl-10 pr-4 py-2.5 
                bg-input border border-border rounded-lg
                focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
                text-sm text-foreground placeholder:text-muted-foreground
                transition-all duration-200
              "
                        />
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                            <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary text-xs rounded-md">
                                <Zap className="w-3 h-3" />
                                AI
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right side actions */}
                <div className="flex items-center gap-4">
                    <AuthButton />
                    {/* AI Status Indicator */}
                    <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-success/10 text-success rounded-full">
                        <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
                        <span className="text-sm font-medium">AI Active</span>
                    </div>

                    {/* Notifications */}
                    <div className="relative">
                        <button
                            onClick={() => setShowNotifications(!showNotifications)}
                            className="
                relative p-2 hover:bg-nav-hover rounded-lg transition-colors
                focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2
              "
                        >
                            <Bell className="w-5 h-5 text-muted-foreground" />
                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full flex items-center justify-center">
                                <span className="text-xs text-destructive-foreground font-bold">2</span>
                            </div>
                        </button>

                        {showNotifications && (
                            <div className="
                absolute right-0 top-full mt-2 w-80 
                bg-card border border-border rounded-lg shadow-lg
                animate-scale-in
              ">
                                <div className="p-4 border-b border-border">
                                    <h3 className="font-semibold text-card-foreground">Smart Notifications</h3>
                                    <p className="text-sm text-muted-foreground">AI-powered domain insights</p>
                                </div>
                                <div className="max-h-64 overflow-y-auto">
                                    {notifications.map((notification) => (
                                        <div key={notification.id} className="p-4 border-b border-border hover:bg-muted/50 transition-colors">
                                            <div className="flex items-start gap-3">
                                                <div className={`
                          w-2 h-2 rounded-full mt-2 flex-shrink-0
                          ${notification.type === 'opportunity' ? 'bg-success' : 'bg-primary'}
                        `} />
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="text-sm font-medium text-card-foreground">{notification.title}</h4>
                                                    <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                                                    <p className="text-xs text-muted-foreground mt-2">{notification.time}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="p-4">
                                    <button className="w-full text-sm text-primary hover:text-primary/80 transition-colors">
                                        View all notifications
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Profile Menu (only when authenticated) */}
                    {authenticated && (
                        <div className="relative">
                            <button
                                onClick={() => setShowProfile(!showProfile)}
                                className="flex items-center gap-2 p-2 hover:bg-nav-hover rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                            >
                                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                                    <User className="w-4 h-4 text-primary-foreground" />
                                </div>
                                <div className="hidden sm:flex flex-col items-start">
                                    <span className="text-sm font-medium text-foreground">{address?.slice(0, 6)}...{address?.slice(-4)}</span>
                                    <span className="text-xs text-muted-foreground">Signed In</span>
                                </div>
                            </button>

                            {showProfile && (
                                <div className="absolute right-0 top-full mt-2 w-48 bg-card border border-border rounded-lg shadow-lg animate-scale-in">
                                    <div className="p-4 border-b border-border">
                                        <h3 className="font-semibold text-card-foreground">Wallet</h3>
                                        <p className="text-xs text-muted-foreground break-all">{address}</p>
                                    </div>
                                    <div className="p-2">
                                        <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-card-foreground hover:bg-muted rounded-lg transition-colors">
                                            <Settings className="w-4 h-4" />
                                            Settings
                                        </button>
                                        <button
                                            onClick={() => { if (!loading) { signOut(); setShowProfile(false); } }}
                                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                                        >
                                            <LogOut className="w-4 h-4" />
                                            {loading ? '...' : 'Sign Out'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
