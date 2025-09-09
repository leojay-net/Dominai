import { User, Subscription } from '@/types/user';

export class UserService {
  private users: Map<string, User> = new Map();
  private subscriptions: Map<string, Subscription> = new Map();

  // In production, these would be database operations
  async createUser(email: string, telegramChatId?: string): Promise<User> {
    const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const user: User = {
      id: userId,
      email,
      telegramChatId,
      subscriptionTier: 'free',
      createdAt: new Date(),
      lastActiveAt: new Date(),
      alertPreferences: {
        email: true,
        telegram: !!telegramChatId,
      },
      subscriptionLimits: {
        domainsTracked: 10,
        alertsPerMonth: 50,
        aiAnalysisPerMonth: 20,
      },
    };

    this.users.set(userId, user);

    // Create free subscription
    await this.createSubscription(userId, 'free');

    return user;
  }

  async getUserById(userId: string): Promise<User | null> {
    return this.users.get(userId) || null;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    for (const user of this.users.values()) {
      if (user.email === email) {
        return user;
      }
    }
    return null;
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<User | null> {
    const user = this.users.get(userId);
    if (!user) return null;

    const updatedUser = { ...user, ...updates };
    this.users.set(userId, updatedUser);
    return updatedUser;
  }

  async createSubscription(userId: string, tier: 'free' | 'premium' | 'enterprise'): Promise<Subscription> {
    const subscriptionId = `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const now = new Date();
    const endDate = new Date(now);
    endDate.setMonth(endDate.getMonth() + 1); // 1 month subscription

    const subscription: Subscription = {
      id: subscriptionId,
      userId,
      tier,
      status: 'active',
      currentPeriodStart: now,
      currentPeriodEnd: endDate,
      cancelAtPeriodEnd: false,
    };

    this.subscriptions.set(subscriptionId, subscription);

    // Update user's subscription tier and limits
    const user = await this.getUserById(userId);
    if (user) {
      user.subscriptionTier = tier;
      user.subscriptionLimits = this.getSubscriptionLimits(tier);
      this.users.set(userId, user);
    }

    return subscription;
  }

  async getSubscription(userId: string): Promise<Subscription | null> {
    for (const subscription of this.subscriptions.values()) {
      if (subscription.userId === userId && subscription.status === 'active') {
        return subscription;
      }
    }
    return null;
  }

  async upgradeSubscription(userId: string, newTier: 'premium' | 'enterprise'): Promise<Subscription | null> {
    const currentSub = await this.getSubscription(userId);
    if (!currentSub) return null;

    // Cancel current subscription
    currentSub.status = 'cancelled';
    this.subscriptions.set(currentSub.id, currentSub);

    // Create new subscription
    return await this.createSubscription(userId, newTier);
  }

  async cancelSubscription(userId: string, cancelAtPeriodEnd: boolean = true): Promise<Subscription | null> {
    const subscription = await this.getSubscription(userId);
    if (!subscription) return null;

    if (cancelAtPeriodEnd) {
      subscription.cancelAtPeriodEnd = true;
    } else {
      subscription.status = 'cancelled';
      // Downgrade to free immediately
      const user = await this.getUserById(userId);
      if (user) {
        user.subscriptionTier = 'free';
        user.subscriptionLimits = this.getSubscriptionLimits('free');
        this.users.set(userId, user);
      }
    }

    this.subscriptions.set(subscription.id, subscription);
    return subscription;
  }

  private getSubscriptionLimits(tier: 'free' | 'premium' | 'enterprise') {
    const limits = {
      free: {
        domainsTracked: 10,
        alertsPerMonth: 50,
        aiAnalysisPerMonth: 20,
      },
      premium: {
        domainsTracked: 100,
        alertsPerMonth: 500,
        aiAnalysisPerMonth: 200,
      },
      enterprise: {
        domainsTracked: 1000,
        alertsPerMonth: 5000,
        aiAnalysisPerMonth: 1000,
      },
    };

    return limits[tier];
  }

  async checkUsageLimits(userId: string, action: 'domain_track' | 'alert' | 'ai_analysis'): Promise<boolean> {
    const user = await this.getUserById(userId);
    if (!user) return false;

    // In production, you'd check actual usage from database
    // For now, assuming usage is within limits
    // const limits = user.subscriptionLimits; // reserved for future detailed usage checks

    switch (action) {
      case 'domain_track':
        return true; // Would check current tracked domains count
      case 'alert':
        return true; // Would check alerts sent this month
      case 'ai_analysis':
        return true; // Would check AI analyses this month
      default:
        return false;
    }
  }

  async updateLastActive(userId: string): Promise<void> {
    const user = this.users.get(userId);
    if (user) {
      user.lastActiveAt = new Date();
      this.users.set(userId, user);
    }
  }
}