import { NextRequest } from 'next/server';
import { jsonOk, jsonError } from '@/lib/api';
import { domaOrderbook } from '@/services/domaOrderbook';

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const chainId = searchParams.get('chainId') || 'eip155:1';
    const contractAddress = searchParams.get('contractAddress') || '';
    const orderbook = searchParams.get('orderbook') || 'DOMA';

    // Validate chainId format
    if (!/^eip155:\d+$/.test(chainId)) {
        return jsonError('Invalid chainId format. Expected format: eip155:1');
    }

    try {
        const listings = await domaOrderbook.getListings(
            chainId as `${'eip155'}:${number}`,
            contractAddress || undefined,
            orderbook
        );
        return jsonOk(listings);
    } catch (error: unknown) {
        console.error('Listings fetch failed:', error);
        const msg = error instanceof Error ? error.message : 'Unknown error';
        return jsonError(`Failed to fetch listings: ${msg}`, 500);
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { chainId, contractAddress, tokenId, price, currency, duration, orderbook } = body;

        // Validate required fields
        if (!chainId || !contractAddress || !tokenId || !price || !currency) {
            return jsonError('Missing required fields: chainId, contractAddress, tokenId, price, currency');
        }

        if (!/^eip155:\d+$/.test(chainId)) {
            return jsonError('Invalid chainId format. Expected format: eip155:1');
        }

        // For now, return a mock response since we need wallet integration for actual SDK calls
        // TODO: Implement actual SDK createListing call with wallet signer
        console.log('Creating listing:', { chainId, contractAddress, tokenId, price, currency, duration, orderbook });

        const newListing = {
            id: Date.now().toString(),
            tokenId,
            price,
            currency,
            maker: '0x0000000000000000000000000000000000000000', // Would be from wallet
            status: 'pending', // Would be 'active' after blockchain confirmation
            duration: duration || 30,
            orderType: 'listing'
        };

        return jsonOk(newListing);
    } catch (error: unknown) {
        console.error('Create listing failed:', error);
        const msg = error instanceof Error ? error.message : 'Unknown error';
        return jsonError(`Failed to create listing: ${msg}`, 500);
    }
}
