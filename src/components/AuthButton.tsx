'use client';
import { useSiweAuth } from '@/hooks/useSiweAuth';
import { LogIn, LogOut, AlertCircle } from 'lucide-react';

export function AuthButton() {
    const { authenticated, address, loading, signIn, signOut, error } = useSiweAuth();

    if (error) {
        return (
            <div className="flex flex-col items-start gap-1">
                <div className="flex items-center gap-1 text-xs text-destructive">
                    <AlertCircle className="w-3 h-3" />
                    <span className="max-w-[160px] truncate" title={error}>{error}</span>
                </div>
                <button
                    className="text-[10px] underline text-muted-foreground hover:text-foreground"
                    onClick={() => signIn()}
                >Retry</button>
            </div>
        );
    }

    if (!authenticated) {
        return (
            <button
                onClick={() => signIn()}
                disabled={loading}
                className="px-3 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
            >
                <LogIn className="w-4 h-4" />
                {loading ? 'Connecting...' : 'Sign In'}
            </button>
        );
    }

    return (
        <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-1 rounded bg-muted border border-border">
                {address?.slice(0, 6)}...{address?.slice(-4)}
            </span>
            <button
                onClick={() => signOut()}
                disabled={loading}
                className="px-2 py-2 text-sm rounded-md bg-muted hover:bg-muted/70 border border-border flex items-center gap-1"
            >
                <LogOut className="w-4 h-4" />
                {loading ? '...' : 'Sign Out'}
            </button>
        </div>
    );
}
