'use client';

import { IntelligentAlerts } from '@/components/ai/intelligent-alerts';

export default function AlertsPage() {
    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-foreground">Smart Alerts</h1>
                <p className="text-muted-foreground mt-2">
                    AI-generated insights and market opportunities delivered to you
                </p>
            </div>

            <IntelligentAlerts />
        </div>
    );
}
