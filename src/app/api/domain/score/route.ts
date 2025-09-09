import { NextRequest, NextResponse } from 'next/server';
import { geminiAnalyzer } from '@/services/gemini';

export async function POST(request: NextRequest) {
  try {
    const { domainName } = await request.json();

    if (!domainName) {
      return NextResponse.json(
        { error: 'Domain name is required' },
        { status: 400 }
      );
    }

    // Using unified geminiAnalyzer; for backward compatibility mapping simple score
    const analysis = await geminiAnalyzer.analyzeDomain({ domain: domainName });
    const score = analysis.overall;

    return NextResponse.json({ score });
  } catch (error) {
    console.error('Error scoring domain:', error);
    return NextResponse.json(
      { error: 'Failed to score domain' },
      { status: 500 }
    );
  }
}