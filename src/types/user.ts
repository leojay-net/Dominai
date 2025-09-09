export interface User {
  id: string;
  email: string;
  telegramChatId?: string;
  subscriptionTier: 'free' | 'premium' | 'enterprise';
  createdAt: Date;
  lastActiveAt: Date;
  alertPreferences: {
    email: boolean;
    telegram: boolean;
    webhook?: string;
  };
  subscriptionLimits: {
    domainsTracked: number;
    alertsPerMonth: number;
    aiAnalysisPerMonth: number;
  };
}

export interface Subscription {
  id: string;
  userId: string;
  tier: 'free' | 'premium' | 'enterprise';
  status: 'active' | 'cancelled' | 'expired';
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
}