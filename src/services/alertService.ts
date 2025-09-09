import { geminiAnalyzer, type DomainAnalysisResponse } from './gemini';
import { BlockchainService } from './blockchain';
import { AlertCriteria, IntelligentAlert, OnChainDomain, DomainTransaction } from '@/types/domain';
import { domaEvents } from './domaEvents';

export class AlertService {
  private gemini = geminiAnalyzer;
  private blockchain: BlockchainService;
  private alertCriteria: Map<string, AlertCriteria[]> = new Map();
  private processedTransactions = new Set<string>();

  constructor() {
    this.blockchain = new BlockchainService();
  }

  // Subscribe user to alerts based on criteria
  subscribeToAlerts(userId: string, criteria: AlertCriteria) {
    const userAlerts = this.alertCriteria.get(userId) || [];
    userAlerts.push(criteria);
    this.alertCriteria.set(userId, userAlerts);
  }

  // Unsubscribe user from specific alert criteria
  unsubscribeFromAlerts(userId: string, criteriaIndex?: number) {
    if (criteriaIndex !== undefined) {
      const userAlerts = this.alertCriteria.get(userId) || [];
      userAlerts.splice(criteriaIndex, 1);
      this.alertCriteria.set(userId, userAlerts);
    } else {
      this.alertCriteria.delete(userId);
    }
  }

  // Start monitoring for domain events and generate alerts
  async startMonitoring(onAlert: (alert: IntelligentAlert) => void) {
    console.log('Starting domain monitoring...');

    // Monitor blockchain events (ENS transfers) – still limited until domain extraction implemented
    this.blockchain.monitorDomainEvents(async (transaction) => {
      if (this.processedTransactions.has(transaction.transactionHash)) {
        return;
      }
      this.processedTransactions.add(transaction.transactionHash);

      await this.processTransaction(transaction, onAlert);
    });

    // Start Doma events polling (live or demo synthetic)
    domaEvents.start(async (tx) => {
      if (this.processedTransactions.has(tx.transactionHash)) return;
      this.processedTransactions.add(tx.transactionHash);
      await this.processTransaction(tx, onAlert);
    });

    // Periodic check for marketplace listings and price changes
    setInterval(async () => {
      await this.checkMarketplaceUpdates(onAlert);
    }, 60000); // Check every minute

    // Check for expiring domains
    setInterval(async () => {
      await this.checkExpiringDomains(onAlert);
    }, 3600000); // Check every hour
  }

  private async processTransaction(
    transaction: DomainTransaction,
    onAlert: (alert: IntelligentAlert) => void
  ) {
    try {
      // Extract domain name from transaction (Doma events may include domainName directly)
      const domainName = this.extractDomainFromTransaction(transaction);
      if (!domainName) return;

      // Get domain info
      const domainInfo = await this.blockchain.getDomainInfo(domainName);
      if (!domainInfo) return;

      // Score the domain with AI
      const analysis = await this.gemini.analyzeDomain({ domain: domainName });
      const domainScore = this.toLegacyScore(analysis);

      // Generate AI profile
      const investmentThesis = analysis.investmentThesis;

      // Check which users should be alerted
      for (const [userId, criteriaList] of this.alertCriteria.entries()) {
        for (const criteria of criteriaList) {
          if (this.matchesCriteria(domainInfo, domainScore, criteria)) {
            const alert = await this.createIntelligentAlert(
              userId,
              domainInfo,
              domainScore,
              investmentThesis,
              transaction
            );
            onAlert(alert);
          }
        }
      }
    } catch (error) {
      console.error('Error processing transaction:', error);
    }
  }

  private async checkMarketplaceUpdates(onAlert: (alert: IntelligentAlert) => void) {
    try {
      const listings = await this.blockchain.getMarketplaceListings();

      for (const domain of listings) {
        if (!domain.isForSale || !domain.price) continue;

        const analysis = await this.gemini.analyzeDomain({ domain: `${domain.name}`, tld: domain.tld, currentPrice: domain.price });
        const domainScore = this.toLegacyScore(analysis);
        const marketValue = { min: domain.price || 0, max: (domain.price || 0) * 1.5 };

        // Check if domain is undervalued (listed below AI estimated minimum)
        const isUndervalued = domain.price < marketValue.min;

        for (const [userId, criteriaList] of this.alertCriteria.entries()) {
          for (const criteria of criteriaList) {
            if (this.matchesCriteria(domain, domainScore, criteria)) {
              const urgency = isUndervalued ? 'high' : domainScore.overall > 80 ? 'medium' : 'low';

              const alert: IntelligentAlert = {
                id: `${domain.name}.${domain.tld}-${Date.now()}`,
                domain,
                profile: {
                  name: domain.name,
                  tld: domain.tld,
                  score: domainScore,
                  investmentThesis: analysis.investmentThesis,
                  marketComparison: `Listed at ${domain.price} ETH, estimated value: ${marketValue.min}-${marketValue.max} ETH`,
                  estimatedValue: {
                    min: marketValue.min,
                    max: marketValue.max,
                    currency: 'ETH'
                  }
                },
                alertType: isUndervalued ? 'undervalued' : 'new_listing',
                message: `Listing detected. AI overall score ${domainScore.overall}. Recommendation: ${analysis.investmentThesis}`,
                urgency,
                timestamp: new Date(),
                userId
              };

              onAlert(alert);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error checking marketplace updates:', error);
    }
  }

  private async checkExpiringDomains(onAlert: (alert: IntelligentAlert) => void) {
    // Placeholder for future expiring domain alert logic
  }

  private matchesCriteria(
    domain: OnChainDomain,
    score: import('@/types/domain').DomainScore,
    criteria: AlertCriteria
    // transaction?: DomainTransaction
  ): boolean {
    // Check minimum score
    if (criteria.minScore && score.overall < criteria.minScore) {
      return false;
    }

    // Check maximum price
    if (criteria.maxPrice && domain.price && domain.price > criteria.maxPrice) {
      return false;
    }

    // Check TLD filter
    if (criteria.tlds && criteria.tlds.length > 0) {
      if (!criteria.tlds.includes(domain.tld)) {
        return false;
      }
    }

    // Check keyword filter
    if (criteria.keywords && criteria.keywords.length > 0) {
      const domainText = `${domain.name}.${domain.tld}`.toLowerCase();
      const hasKeyword = criteria.keywords.some(keyword =>
        domainText.includes(keyword.toLowerCase())
      );
      if (!hasKeyword) {
        return false;
      }
    }

    // Check industry filter
    if (criteria.industries && criteria.industries.length > 0 && score.suggestedIndustries) {
      const hasIndustryMatch = criteria.industries.some(industry =>
        score.suggestedIndustries.some((suggested: string) =>
          suggested.toLowerCase().includes(industry.toLowerCase())
        )
      );
      if (!hasIndustryMatch) {
        return false;
      }
    }

    return true;
  }

  private async createIntelligentAlert(
    userId: string,
    domain: OnChainDomain,
    score: import('@/types/domain').DomainScore,
    investmentThesis: string,
    transaction: DomainTransaction
  ): Promise<IntelligentAlert> {
    const alertMessage = `Transaction ${this.getAlertTypeFromTransaction(transaction.type)} on ${domain.name}.${domain.tld}. AI score: ${score.overall}.`;

    return {
      id: `${domain.name}.${domain.tld}-${transaction.transactionHash}`,
      domain,
      profile: {
        name: domain.name,
        tld: domain.tld,
        score,
        investmentThesis,
        marketComparison: '',
        estimatedValue: {
          min: 0,
          max: 0,
          currency: 'ETH'
        }
      },
      alertType: this.mapTransactionToAlertType(transaction.type),
      message: alertMessage,
      urgency: score.overall > 85 ? 'high' : score.overall > 70 ? 'medium' : 'low',
      timestamp: new Date(),
      userId
    };
  }

  private extractDomainFromTransaction(transaction: DomainTransaction): string | null {
    if (transaction.domainName) return transaction.domainName;
    // TODO: parse from additional metadata when available (e.g., event logs, mapping tables)
    return null;
  }

  private getAlertTypeFromTransaction(type: string): string {
    const typeMap: { [key: string]: string } = {
      'sale': 'was sold',
      'listing': 'got listed',
      'price_change': 'price changed',
      'expiration': 'is expiring soon'
    };
    return typeMap[type] || 'had an update';
  }

  private mapTransactionToAlertType(type: string): 'new_listing' | 'price_drop' | 'expiration_soon' | 'undervalued' | 'ai_recommendation' {
    const typeMap: Record<string, 'new_listing' | 'price_drop' | 'expiration_soon' | 'undervalued' | 'ai_recommendation'> = {
      listing: 'new_listing',
      price_change: 'price_drop',
      expiration: 'expiration_soon',
      sale: 'ai_recommendation'
    };
    return typeMap[type] ?? 'ai_recommendation';
  }

  // Map new DomainAnalysisResponse structure into legacy DomainScore used by alerts UI
  private toLegacyScore(analysis: DomainAnalysisResponse) {
    return {
      overall: analysis.overall,
      brandability: analysis.brandability.score,
      memorability: analysis.memorability.score,
      industryRelevance: analysis.industryRelevance.score,
      lengthScore: analysis.seoValue.score,
      reasoning: {
        brandability: analysis.brandability.reasoning,
        memorability: analysis.memorability.reasoning,
        industryRelevance: analysis.industryRelevance.reasoning,
        lengthScore: analysis.seoValue.reasoning
      },
      suggestedIndustries: analysis.industryRelevance.industries,
      businessUseCases: analysis.businessUseCases
    };
  }
}