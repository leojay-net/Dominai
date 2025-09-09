export interface DomainScore {
  overall: number;
  brandability: number;
  memorability: number;
  industryRelevance: number;
  lengthScore: number;
  reasoning: {
    brandability: string;
    memorability: string;
    industryRelevance: string;
    lengthScore: string;
  };
  suggestedIndustries: string[];
  businessUseCases: string[];
}

export interface DomainProfile {
  name: string;
  tld: string;
  score: DomainScore;
  investmentThesis: string;
  marketComparison: string;
  estimatedValue: {
    min: number;
    max: number;
    currency: string;
  };
}

export interface OnChainDomain {
  name: string;
  tld: string;
  owner: string;
  price?: number;
  currency: string;
  isForSale: boolean;
  expirationDate?: Date;
  lastSalePrice?: number;
  transactionHistory: DomainTransaction[];
  // Doma-specific enrichment
  doma?: {
    tokenIds?: string[];
    claimed?: boolean;
    network?: string;
  };
}

export interface DomainTransaction {
  type: 'sale' | 'listing' | 'delisting' | 'price_change' | 'expiration';
  price?: number;
  currency: string;
  timestamp: Date;
  from?: string;
  to?: string;
  transactionHash: string;
  domainName?: string; // optional raw domain name from events (name or namehash resolved)
}

export interface AlertCriteria {
  userId: string;
  minScore?: number;
  maxPrice?: number;
  industries?: string[];
  tlds?: string[];
  keywords?: string[];
  priceDropPercentage?: number;
}

export interface IntelligentAlert {
  id: string;
  domain: OnChainDomain;
  profile: DomainProfile;
  alertType: 'new_listing' | 'price_drop' | 'expiration_soon' | 'undervalued' | 'ai_recommendation';
  message: string;
  urgency: 'low' | 'medium' | 'high';
  timestamp: Date;
  userId: string;
}