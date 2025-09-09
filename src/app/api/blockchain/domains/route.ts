import { NextRequest, NextResponse } from 'next/server';
import { BlockchainService } from '@/services/blockchain';

const blockchainService = new BlockchainService();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const domainName = searchParams.get('domain');

    if (domainName) {
      // Get specific domain info
      const domainInfo = await blockchainService.getDomainInfo(domainName);
      
      if (!domainInfo) {
        return NextResponse.json(
          { error: 'Domain not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ domain: domainInfo });
    } else {
      // Get marketplace listings
      const listings = await blockchainService.getMarketplaceListings();
      return NextResponse.json({ domains: listings });
    }
  } catch (error) {
    console.error('Error fetching domain data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch domain data' },
      { status: 500 }
    );
  }
}