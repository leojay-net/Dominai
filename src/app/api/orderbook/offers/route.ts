import { NextRequest } from 'next/server';
import { jsonOk, jsonError } from '@/lib/api';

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

        // TODO: Implement actual SDK integration to create offer
        // This is a mock response for now
        console.log('Creating offer:', { chainId, contractAddress, tokenId, price, currency, duration, orderbook });

        // Mock offer creation response
        const newOffer = {
            id: Date.now().toString(),
            tokenId,
            price,
            currency,
            maker: '0x0000000000000000000000000000000000000000', // Would be from wallet
            status: 'active',
            duration: duration || 7,
            orderType: 'offer',
            wethRequired: currency === 'ETH' || currency === 'WETH'
        };

        return jsonOk(newOffer);
    } catch (error: unknown) {
        console.error('Create offer failed:', error);
        const msg = error instanceof Error ? error.message : 'Unknown error';
        return jsonError(`Failed to create offer: ${msg}`, 500);
    }
}
