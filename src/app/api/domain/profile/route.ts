import { NextRequest, NextResponse } from 'next/server';
import { geminiAnalyzer } from '@/services/gemini';

export async function POST(request: NextRequest) {
  try {
    const { domainName, tld, currentPrice } = await request.json();

    if (!domainName || !tld) {
      return NextResponse.json(
        { error: 'Domain name and TLD are required' },
        { status: 400 }
      );
    }

    const analysis = await geminiAnalyzer.analyzeDomain({
      domain: domainName,
      tld,
      currentPrice
    });
    const investmentThesis = analysis.investmentThesis;

    return NextResponse.json({ investmentThesis });
  } catch (error) {
    console.error('Error generating domain profile:', error);
    return NextResponse.json(
      { error: 'Failed to generate domain profile' },
      { status: 500 }
    );
  }
}