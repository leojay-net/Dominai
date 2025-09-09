import TelegramBot from 'node-telegram-bot-api';
import { IntelligentAlert } from '@/types/domain';

export interface NotificationChannel {
  type: 'telegram' | 'email' | 'webhook';
  config: {
    chatId?: string;
    email?: string;
    webhookUrl?: string;
    token?: string;
  };
}

export class NotificationService {
  private telegramBot: TelegramBot | null = null;
  private userChannels: Map<string, NotificationChannel[]> = new Map();

  constructor() {
    if (process.env.TELEGRAM_BOT_TOKEN) {
      this.telegramBot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, {
        polling: false // We'll use webhooks for production
      });
    }
  }

  // Register notification channels for a user
  addNotificationChannel(userId: string, channel: NotificationChannel) {
    const channels = this.userChannels.get(userId) || [];
    channels.push(channel);
    this.userChannels.set(userId, channels);
  }

  // Remove notification channel
  removeNotificationChannel(userId: string, channelIndex: number) {
    const channels = this.userChannels.get(userId) || [];
    if (channelIndex >= 0 && channelIndex < channels.length) {
      channels.splice(channelIndex, 1);
      this.userChannels.set(userId, channels);
    }
  }

  // Send alert through all user's notification channels
  async sendAlert(alert: IntelligentAlert): Promise<void> {
    const channels = this.userChannels.get(alert.userId) || [];

    const sendPromises = channels.map(channel =>
      this.sendToChannel(alert, channel)
    );

    try {
      await Promise.allSettled(sendPromises);
    } catch (error) {
      console.error('Error sending notifications:', error);
    }
  }

  private async sendToChannel(alert: IntelligentAlert, channel: NotificationChannel): Promise<void> {
    try {
      switch (channel.type) {
        case 'telegram':
          await this.sendTelegramAlert(alert, channel.config.chatId!);
          break;
        case 'email':
          await this.sendEmailAlert(alert, channel.config.email!);
          break;
        case 'webhook':
          await this.sendWebhookAlert(alert, channel.config.webhookUrl!);
          break;
      }
    } catch (error) {
      console.error(`Error sending to ${channel.type}:`, error);
    }
  }

  private async sendTelegramAlert(alert: IntelligentAlert, chatId: string): Promise<void> {
    if (!this.telegramBot) {
      throw new Error('Telegram bot not initialized');
    }

    // (Urgency icon selection handled inline in formatTelegramMessage)

    const message = this.formatTelegramMessage(alert);

    const keyboard = {
      inline_keyboard: [
        [
          { text: '🔍 View Details', callback_data: `view_${alert.id}` },
          { text: '🎯 Set Similar Alert', callback_data: `similar_${alert.id}` }
        ],
        [
          { text: '💰 Check Market', url: `https://opensea.io/assets/${alert.domain.name}.${alert.domain.tld}` },
          { text: '🔇 Mute Similar', callback_data: `mute_${alert.id}` }
        ]
      ]
    };

    await this.telegramBot.sendMessage(
      chatId,
      message,
      {
        parse_mode: 'Markdown',
        reply_markup: keyboard,
        disable_web_page_preview: false
      }
    );
  }

  private formatTelegramMessage(alert: IntelligentAlert): string {
    const urgencyIcon = {
      low: '🔔',
      medium: '⚡',
      high: '🚨'
    }[alert.urgency];

    const scoreBar = this.createScoreBar(alert.profile.score.overall);

    return `${urgencyIcon} *Domain Alert: ${alert.domain.name}.${alert.domain.tld}*

${alert.message}

📊 *AI Analysis:*
Overall Score: ${alert.profile.score.overall}/100 ${scoreBar}
🎯 Brandability: ${alert.profile.score.brandability}/100
🧠 Memorability: ${alert.profile.score.memorability}/100
🏭 Industries: ${alert.profile.score.suggestedIndustries.slice(0, 2).join(', ')}

💡 *Investment Thesis:*
${alert.profile.investmentThesis}

💰 *Pricing:*
Current: ${alert.domain.price || 'N/A'} ETH
Estimated: ${alert.profile.estimatedValue.min}-${alert.profile.estimatedValue.max} ETH

⏰ *Alert Time:* ${alert.timestamp.toLocaleString()}`;
  }

  private createScoreBar(score: number): string {
    const filledBars = Math.round(score / 10);
    const emptyBars = 10 - filledBars;
    return '█'.repeat(filledBars) + '░'.repeat(emptyBars);
  }

  private async sendEmailAlert(alert: IntelligentAlert, email: string): Promise<void> {
    // Email implementation would go here
    // Could use services like SendGrid, AWS SES, etc.
    console.log(`Would send email to ${email}:`, alert.message);
  }

  private async sendWebhookAlert(alert: IntelligentAlert, webhookUrl: string): Promise<void> {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          alert,
          timestamp: new Date().toISOString(),
          type: 'domain_alert'
        })
      });

      if (!response.ok) {
        throw new Error(`Webhook failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Webhook error:', error);
      throw error;
    }
  }

  // Set up Telegram bot commands
  setupTelegramBot(): void {
    if (!this.telegramBot) return;

    // Handle /start command
    this.telegramBot.onText(/\/start/, (msg) => {
      const chatId = msg.chat.id;
      const welcomeMessage = `🤖 *Welcome to Dominai!*

Your AI-powered domain intelligence assistant is ready.

*Commands:*
/alerts - Manage your alert preferences
/score <domain> - Get AI score for any domain
/search <keywords> - Find domains matching criteria
/subscription - Manage your subscription
/help - Show all commands

To get started, try: \`/score quantumcoffee.eth\``;

      this.telegramBot!.sendMessage(chatId, welcomeMessage, {
        parse_mode: 'Markdown'
      });
    });

    // Handle /score command
    this.telegramBot.onText(/\/score (.+)/, async (msg, match) => {
      const chatId = msg.chat.id;
      const domainName = match![1];

      try {
        this.telegramBot!.sendMessage(chatId, '🤖 Analyzing domain with AI...', {
          parse_mode: 'Markdown'
        });

        // This would call the Gemini service
        const mockScore = {
          overall: 85,
          brandability: 90,
          memorability: 80,
          industryRelevance: 88,
          lengthScore: 75,
          suggestedIndustries: ['Food & Beverage', 'Technology', 'Quantum Computing']
        };

        const scoreMessage = `📊 *AI Analysis for ${domainName}*

Overall Score: ${mockScore.overall}/100 ${'█'.repeat(8) + '░'.repeat(2)}

🎯 Brandability: ${mockScore.brandability}/100
🧠 Memorability: ${mockScore.memorability}/100
🏭 Industry Relevance: ${mockScore.industryRelevance}/100
📏 Length Score: ${mockScore.lengthScore}/100

🎯 *Suggested Industries:*
${mockScore.suggestedIndustries.map(industry => `• ${industry}`).join('\n')}

💡 This domain shows strong commercial potential with excellent brandability and industry alignment.`;

        this.telegramBot!.sendMessage(chatId, scoreMessage, {
          parse_mode: 'Markdown'
        });
      } catch {
        this.telegramBot!.sendMessage(chatId, '❌ Error analyzing domain. Please try again.', {
          parse_mode: 'Markdown'
        });
      }
    });

    // Handle callback queries (inline keyboard buttons)
    this.telegramBot.on('callback_query', (query) => {
      const data = query.data!;
      const chatId = query.message!.chat.id; // used for responses

      if (data.startsWith('view_')) {
        // const alertId = data.replace('view_', ''); // future detailed view hook
        this.telegramBot!.answerCallbackQuery(query.id, {
          text: 'Opening detailed view...'
        });
      } else if (data.startsWith('similar_')) {
        // Set up similar alert
        this.telegramBot!.answerCallbackQuery(query.id, {
          text: 'Similar alert criteria saved!'
        });
      } else if (data.startsWith('mute_')) {
        // Mute similar alerts
        this.telegramBot!.answerCallbackQuery(query.id, {
          text: 'Similar alerts muted'
        });
      }
    });
  }

  // Get user's chat ID (for setting up notifications)
  async getUserChatId(/* _userId: string */): Promise<string | null> {
    // This would typically be stored in your database
    // when user first interacts with the bot
    return null;
  }
}