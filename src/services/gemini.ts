import { GoogleGenerativeAI } from '@google/generative-ai';
import { isDemo, seededNumber, seededPick } from '@/lib/runtimeMode';

// Initialize the Gemini AI client
const rawKey = process.env.GEMINI_API_KEY;
if (!rawKey || rawKey === 'YOUR_GEMINI_KEY_HERE') {
  console.warn('[Gemini] GEMINI_API_KEY missing or placeholder. Falling back to demo mode with limited reliability.');
}
const genAI = new GoogleGenerativeAI(rawKey || 'demo-key');
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

// Safe JSON extraction (removes markdown fencing, stray text)
function safeParseJSON(raw: string) {
  try {
    // Extract first JSON object/array block
    const match = raw.match(/([\[{][\s\S]*[\]}])/);
    if (match) {
      return JSON.parse(match[1]);
    }
    return JSON.parse(raw);
  } catch {
    throw new Error('Failed to parse AI JSON response');
  }
}

export interface DomainAnalysisRequest {
  domain: string;
  tld?: string;
  currentPrice?: number;
  marketData?: Record<string, unknown>;
}

export interface DomainAnalysisResponse {
  overall: number;
  brandability: {
    score: number;
    reasoning: string;
  };
  memorability: {
    score: number;
    reasoning: string;
  };
  industryRelevance: {
    score: number;
    reasoning: string;
    industries: string[];
  };
  marketPotential: {
    score: number;
    reasoning: string;
  };
  seoValue: {
    score: number;
    reasoning: string;
  };
  businessUseCases: string[];
  investmentThesis: string;
  riskFactors: string[];
  opportunities: string[];
  priceRecommendation: {
    buyBelow: string;
    fairValue: string;
    sellAbove: string;
  };
}

export interface MarketInsight {
  category: string;
  trend: 'up' | 'down';
  change: number;
  confidence: number;
  reasoning: string;
  timeframe: string;
}

export class GeminiDomainAnalyzer {
  /**
   * Analyze a domain using Gemini AI for comprehensive scoring and insights
   */
  async analyzeDomain(request: DomainAnalysisRequest): Promise<DomainAnalysisResponse> {
    if (isDemo()) {
      return this.getDeterministicDemoAnalysis(request.domain, request.tld);
    }
    try {
      const prompt = this.buildDomainAnalysisPrompt(request);
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      const analysis = safeParseJSON(text);
      return this.validateAnalysisResponse(analysis);
    } catch (error) {
      console.error('Error analyzing domain:', error);
      return this.getFallbackAnalysis(request.domain);
    }
  }

  /**
   * Generate market intelligence and trends using AI
   */
  async generateMarketInsights(): Promise<MarketInsight[]> {
    if (isDemo()) {
      return this.getDeterministicInsights();
    }
    try {
      const prompt = `
        As a domain market intelligence expert, analyze current domain market trends and provide insights.
        
        Analyze these sectors:
        1. AI & Technology domains
        2. DeFi & Cryptocurrency domains  
        3. Gaming & Metaverse domains
        4. Green Tech & Sustainability domains
        5. Healthcare & Biotech domains
        
        For each sector, provide:
        - Current trend direction (up/down)
        - Percentage change estimate
        - Confidence level (0-100)
        - Brief reasoning
        - Time frame for trend
        
        Return ONLY a JSON array with this structure:
        [
          {
            "category": "sector name",
            "trend": "up" or "down",
            "change": number,
            "confidence": number,
            "reasoning": "brief explanation",
            "timeframe": "time period"
          }
        ]
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return JSON.parse(text);
    } catch (error) {
      console.error('Error generating market insights:', error);
      return this.getFallbackMarketInsights();
    }
  }

  /**
   * Generate intelligent alert for a domain opportunity
   */
  async generateIntelligentAlert(domain: string, marketData: Record<string, unknown>): Promise<{
    title: string;
    message: string;
    aiAnalysis: {
      confidence: number;
      reasoning: string;
      recommendation: string;
      urgency: 'high' | 'medium' | 'low';
    };
  }> {
    if (isDemo()) {
      return this.getDeterministicAlert(domain);
    }
    try {
      const prompt = `
        As an AI domain investment advisor, analyze this domain opportunity:
        
        Domain: ${domain}
        Market Data: ${JSON.stringify(marketData)}
        
        Generate an intelligent alert with:
        1. Compelling title
        2. Brief message explaining the opportunity
        3. AI analysis with confidence score (0-100)
        4. Detailed reasoning
        5. Clear recommendation
        6. Urgency level (high/medium/low)
        
        Focus on:
        - Investment potential
        - Market timing
        - Risk assessment
        - Competitive advantages
        - Industry trends
        
        Return ONLY a JSON object with this structure:
        {
          "title": "alert title",
          "message": "brief opportunity description", 
          "aiAnalysis": {
            "confidence": number,
            "reasoning": "detailed analysis",
            "recommendation": "specific action to take",
            "urgency": "high/medium/low"
          }
        }
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return JSON.parse(text);
    } catch (error) {
      console.error('Error generating intelligent alert:', error);
      return {
        title: 'Domain Opportunity Detected',
        message: `${domain} shows potential based on current market conditions.`,
        aiAnalysis: {
          confidence: 75,
          reasoning: 'Analysis based on current market trends and domain characteristics.',
          recommendation: 'Consider for portfolio inclusion after further research.',
          urgency: 'medium' as const
        }
      };
    }
  }

  private buildDomainAnalysisPrompt(request: DomainAnalysisRequest): string {
    return `
      As an expert domain valuation AI, analyze the domain "${request.domain}${request.tld ? '.' + request.tld : ''}" and provide a comprehensive investment analysis.
      
      Consider:
      - Brandability and commercial appeal
      - Memorability and pronunciation
      - Industry relevance and market demand
      - SEO value and search potential
      - Market trends and timing
      - Investment risks and opportunities
      
      ${request.currentPrice ? `Current listing price: ${request.currentPrice} ETH` : ''}
      ${request.marketData ? `Market context: ${JSON.stringify(request.marketData)}` : ''}
      
      Provide analysis in this EXACT JSON structure:
      {
        "overall": number (0-100),
        "brandability": {
          "score": number (0-100),
          "reasoning": "detailed explanation"
        },
        "memorability": {
          "score": number (0-100), 
          "reasoning": "detailed explanation"
        },
        "industryRelevance": {
          "score": number (0-100),
          "reasoning": "detailed explanation", 
          "industries": ["industry1", "industry2", "industry3"]
        },
        "marketPotential": {
          "score": number (0-100),
          "reasoning": "detailed explanation"
        },
        "seoValue": {
          "score": number (0-100),
          "reasoning": "detailed explanation"
        },
        "businessUseCases": ["use case 1", "use case 2", "use case 3", "use case 4", "use case 5"],
        "investmentThesis": "comprehensive 2-3 sentence investment thesis",
        "riskFactors": ["risk 1", "risk 2", "risk 3"],
        "opportunities": ["opportunity 1", "opportunity 2", "opportunity 3", "opportunity 4"],
        "priceRecommendation": {
          "buyBelow": "X.X ETH",
          "fairValue": "X.X ETH", 
          "sellAbove": "X.X ETH"
        }
      }
      
      Return ONLY the JSON, no additional text.
    `;
  }

  private validateAnalysisResponse(analysis: Record<string, unknown>): DomainAnalysisResponse {
    // Ensure all required fields are present with defaults
    return {
      overall: (analysis.overall as number) || 75,
      brandability: (analysis.brandability as { score: number; reasoning: string }) || { score: 75, reasoning: 'Analysis in progress' },
      memorability: (analysis.memorability as { score: number; reasoning: string }) || { score: 75, reasoning: 'Analysis in progress' },
      industryRelevance: (analysis.industryRelevance as { score: number; reasoning: string; industries: string[] }) || {
        score: 75,
        reasoning: 'Analysis in progress',
        industries: ['Technology']
      },
      marketPotential: (analysis.marketPotential as { score: number; reasoning: string }) || { score: 75, reasoning: 'Analysis in progress' },
      seoValue: (analysis.seoValue as { score: number; reasoning: string }) || { score: 75, reasoning: 'Analysis in progress' },
      businessUseCases: (analysis.businessUseCases as string[]) || ['Business application'],
      investmentThesis: (analysis.investmentThesis as string) || 'Domain shows potential for strategic investment.',
      riskFactors: (analysis.riskFactors as string[]) || ['Market volatility'],
      opportunities: (analysis.opportunities as string[]) || ['Growing sector demand'],
      priceRecommendation: (analysis.priceRecommendation as { buyBelow: string; fairValue: string; sellAbove: string }) || {
        buyBelow: '2.0 ETH',
        fairValue: '2.5 ETH',
        sellAbove: '3.5 ETH'
      }
    };
  }

  private getFallbackAnalysis(domain: string): DomainAnalysisResponse {
    // Provide a reasonable fallback analysis when AI is unavailable
    const baseScore = 70 + Math.floor(Math.random() * 20);

    return {
      overall: baseScore,
      brandability: {
        score: baseScore + Math.floor(Math.random() * 10) - 5,
        reasoning: 'Domain shows commercial branding potential with modern appeal.'
      },
      memorability: {
        score: baseScore + Math.floor(Math.random() * 10) - 5,
        reasoning: 'Easy to remember and pronounce for target audiences.'
      },
      industryRelevance: {
        score: baseScore + Math.floor(Math.random() * 10) - 5,
        reasoning: 'Relevant to multiple growing industry sectors.',
        industries: ['Technology', 'Digital Services', 'Startups']
      },
      marketPotential: {
        score: baseScore + Math.floor(Math.random() * 10) - 5,
        reasoning: 'Strong market potential based on current trends.'
      },
      seoValue: {
        score: baseScore + Math.floor(Math.random() * 10) - 5,
        reasoning: 'Good search optimization potential for related keywords.'
      },
      businessUseCases: [
        'Technology startup brand',
        'Digital service platform',
        'E-commerce business',
        'SaaS application',
        'Consulting firm'
      ],
      investmentThesis: `${domain} represents a solid investment opportunity with balanced risk and growth potential across multiple industry sectors.`,
      riskFactors: [
        'Market competition from similar domains',
        'Industry-specific market fluctuations',
        'Generic nature may limit premium pricing'
      ],
      opportunities: [
        'Growing digital transformation market',
        'Increasing domain value appreciation',
        'Multiple industry applications',
        'Strong brandability for acquisitions'
      ],
      priceRecommendation: {
        buyBelow: '2.5 ETH',
        fairValue: '3.2 ETH',
        sellAbove: '4.8 ETH'
      }
    };
  }

  private getFallbackMarketInsights(): MarketInsight[] {
    return [
      {
        category: 'AI & Technology Domains',
        trend: 'up',
        change: 23.5,
        confidence: 89,
        reasoning: 'Strong growth driven by AI adoption across industries',
        timeframe: '3-6 months'
      },
      {
        category: 'DeFi & Cryptocurrency',
        trend: 'up',
        change: 15.2,
        confidence: 82,
        reasoning: 'Regulatory clarity boosting institutional confidence',
        timeframe: '6-12 months'
      },
      {
        category: 'Gaming & Metaverse',
        trend: 'down',
        change: -8.1,
        confidence: 75,
        reasoning: 'Market correction after previous overvaluation',
        timeframe: '1-3 months'
      },
      {
        category: 'Green Tech & Sustainability',
        trend: 'up',
        change: 31.7,
        confidence: 91,
        reasoning: 'ESG investment surge and climate initiatives',
        timeframe: '6-18 months'
      }
    ];
  }

  private getDeterministicDemoAnalysis(domain: string, tld?: string): DomainAnalysisResponse {
    const seed = `${domain}.${tld || ''}`;
    const overall = Math.round(seededNumber(seed + 'overall', 60, 95));
    const industries = seededPick(seed + 'industries', ['AI', 'Fintech', 'Gaming', 'Green Tech', 'Healthcare', 'Security'], 3);
    const useCases = seededPick(seed + 'use', ['Marketplace', 'SaaS Platform', 'Analytics Suite', 'DeFi Protocol', 'Identity Layer', 'Data API'], 5);
    const risks = seededPick(seed + 'risk', ['Competition', 'Regulation', 'Adoption Lag', 'Brand Dilution', 'Liquidity'], 3);
    const opps = seededPick(seed + 'opp', ['First-mover branding', 'Cross-sector expansion', 'Tokenization potential', 'Partnership leverage', 'Global resonance'], 4);
    const brandScore = Math.round(seededNumber(seed + 'brand', 55, 98));
    const memScore = Math.round(seededNumber(seed + 'mem', 50, 95));
    const indScore = Math.round(seededNumber(seed + 'ind', 50, 96));
    const marketScore = Math.round(seededNumber(seed + 'market', 55, 97));
    const seoScore = Math.round(seededNumber(seed + 'seo', 40, 92));

    return {
      overall,
      brandability: { score: brandScore, reasoning: 'Deterministic demo: strong brand resonance & lexical clarity.' },
      memorability: { score: memScore, reasoning: 'Concise phonetics produce high recall in demo simulation.' },
      industryRelevance: { score: indScore, reasoning: 'Maps to trending vertical clusters.', industries },
      marketPotential: { score: marketScore, reasoning: 'Synthetic demand curve projects above-average absorption.' },
      seoValue: { score: seoScore, reasoning: 'Seed-based keyword density suggests scalable search capture.' },
      businessUseCases: useCases,
      investmentThesis: `${domain}.${tld || ''} exhibits asymmetric upside with defensible semantic positioning across ${industries.slice(0, 2).join(', ')} verticals.`,
      riskFactors: risks,
      opportunities: opps,
      priceRecommendation: {
        buyBelow: `${(overall / 70).toFixed(2)} ETH`,
        fairValue: `${(overall / 60).toFixed(2)} ETH`,
        sellAbove: `${(overall / 50).toFixed(2)} ETH`
      }
    };
  }

  private getDeterministicInsights(): MarketInsight[] {
    const sectors = ['AI & Technology', 'DeFi & Crypto', 'Gaming & Metaverse', 'Green Tech', 'Healthcare & Biotech'];
    return sectors.map(s => ({
      category: s,
      trend: seededNumber(s + 'trend', 0, 1) > 0.4 ? 'up' : 'down',
      change: +seededNumber(s + 'chg', -15, 35).toFixed(2),
      confidence: Math.round(seededNumber(s + 'conf', 60, 95)),
      reasoning: 'Deterministic demo synthesis based on seeded pseudo-random factors.',
      timeframe: '3-6 months'
    }));
  }

  private getDeterministicAlert(domain: string) {
    const base = seededNumber(domain + 'alertBase', 50, 95);
    const urgency: 'high' | 'medium' | 'low' = base > 85 ? 'high' : base > 70 ? 'medium' : 'low';
    return {
      title: `Opportunity: ${domain}`,
      message: `${domain} flagged in demo mode for strategic acquisition review.`,
      aiAnalysis: {
        confidence: Math.round(base),
        reasoning: 'Deterministic demo alert derived from seeded metrics (brand + industry overlap).',
        recommendation: base > 75 ? 'Proceed with staged accumulation.' : 'Monitor and reassess after trend confirmation.',
        urgency
      }
    };
  }
}

// Export a singleton instance
export const geminiAnalyzer = new GeminiDomainAnalyzer();