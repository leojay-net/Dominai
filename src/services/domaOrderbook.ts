import { isDemo, seededNumber } from '@/lib/runtimeMode';
import type { OrderCreateResult, OrderbookFeeInfo, SupportedCurrency } from '@/types/orderbook';
import { createDomaOrderbookClient, getDomaOrderbookClient, OrderbookType } from '@doma-protocol/orderbook-sdk';
import { mainnet } from 'viem/chains';


const BASE_URL = process.env.DOMA_BASE_URL || 'https://api-testnet.doma.xyz';
const API_KEY = process.env.DOMA_API_KEY;

let sdkInit = false;
function ensureSdk() {
    if (sdkInit) return getDomaOrderbookClient();
    createDomaOrderbookClient({
        source: 'dominai-app',
        chains: [mainnet],
        apiClientOptions: {
            baseUrl: BASE_URL.replace('-testnet', ''),
            defaultHeaders: API_KEY ? { 'Api-Key': API_KEY } : undefined
        }
    });
    sdkInit = true;
    return getDomaOrderbookClient();
}

type Caip2ChainId = `${'eip155'}:${number}`;

export interface ListingItem {
    id: string;
    tokenId: string;
    price: string;
    currency: string;
    maker: string;
    status: string;
    duration?: number;
    orderType?: string;
}

interface CreateOrderParams {
    orderbook: 'OPENSEA' | 'DOMA';
    chainId: Caip2ChainId; // eip155:1 style
    parameters: Record<string, unknown>; // raw seaport parameters (offer, consideration, etc.)
    signature: string; // seaport order signature
}

interface FulfillmentData {
    parameters: Record<string, unknown>;
    signature: string;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
    if (isDemo()) {
        // Demo mode never hits network
        throw new Error('Network disabled in demo mode');
    }
    if (!API_KEY) throw new Error('DOMA_API_KEY missing');
    const res = await fetch(`${BASE_URL}${path}`, {
        ...init,
        headers: {
            'Api-Key': API_KEY,
            'Accept': '*/*',
            'Content-Type': 'application/json',
            ...(init?.headers || {})
        }
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Doma orderbook error ${res.status}: ${text}`);
    }
    return res.json() as Promise<T>;
}

// Demo deterministic order id
function demoOrderId(seed: string) {
    return seed.replace(/[^a-z0-9]/gi, '').slice(0, 4) + '-' + Math.floor(seededNumber(seed, 1000, 9999));
}

export class DomaOrderbookService {
    async createListing(params: CreateOrderParams): Promise<OrderCreateResult> {
        if (isDemo()) {
            return { orderId: demoOrderId(params.signature) };
        }
        return apiFetch<OrderCreateResult>('/v1/orderbook/list', {
            method: 'POST',
            body: JSON.stringify(params)
        });
    }

    async createOffer(params: CreateOrderParams): Promise<OrderCreateResult> {
        if (isDemo()) {
            return { orderId: demoOrderId(params.signature + 'offer') };
        }
        return apiFetch<OrderCreateResult>('/v1/orderbook/offer', {
            method: 'POST',
            body: JSON.stringify(params)
        });
    }

    async getListingFulfillment(orderId: string, buyer: string): Promise<FulfillmentData> {
        if (isDemo()) {
            return { parameters: { orderId, buyer, demo: true }, signature: '0xdemo' };
        }
        return apiFetch<FulfillmentData>(`/v1/orderbook/listing/${orderId}/${buyer}`);
    }

    async getOfferFulfillment(orderId: string, fulfiller: string): Promise<FulfillmentData> {
        if (isDemo()) {
            return { parameters: { orderId, fulfiller, demo: true }, signature: '0xdemo' };
        }
        return apiFetch<FulfillmentData>(`/v1/orderbook/offer/${orderId}/${fulfiller}`);
    }

    async cancelListing(orderId: string, signature: string): Promise<OrderCreateResult> {
        if (isDemo()) {
            return { orderId };
        }
        return apiFetch<OrderCreateResult>('/v1/orderbook/listing/cancel', {
            method: 'POST',
            body: JSON.stringify({ orderId, signature })
        });
    }

    async cancelOffer(orderId: string, signature: string): Promise<OrderCreateResult> {
        if (isDemo()) {
            return { orderId };
        }
        return apiFetch<OrderCreateResult>('/v1/orderbook/offer/cancel', {
            method: 'POST',
            body: JSON.stringify({ orderId, signature })
        });
    }

    async getFees(orderbook: string, chainId: Caip2ChainId, contractAddress: string): Promise<OrderbookFeeInfo> {
        if (isDemo()) {
            return {
                protocolFees: [{ receiver: '0xfeedfeedfeedfeedfeedfeedfeedfeedfeedfeed', bps: 50, label: 'protocol' }],
                royalties: [{ receiver: '0xroyaltyroyaltyroyaltyroyaltyroyalty0', bps: 50 }],
                totalBps: 100
            };
        }
        try {
            const client = ensureSdk();
            const resp = await client.getOrderbookFee({
                contractAddress,
                orderbook: orderbook === 'OPENSEA' ? OrderbookType.OPENSEA : OrderbookType.DOMA,
                chainId
            });
            const protocolFees = (resp.marketplaceFees || []).map(f => ({
                receiver: f.recipient,
                bps: f.basisPoints,
                label: f.feeType || 'protocol'
            }));
            return { protocolFees, royalties: [], totalBps: protocolFees.reduce((a, f) => a + f.bps, 0) };
        } catch {
            // fallback to empty to avoid hard failure
            return { protocolFees: [], royalties: [], totalBps: 0 };
        }
    }

    async getCurrencies(chainId: Caip2ChainId, contractAddress: string, orderbook: string): Promise<SupportedCurrency[]> {
        if (isDemo()) {
            return [
                { symbol: 'ETH', chainId: 'eip155:1', orderbook: 'DOMA' },
                { symbol: 'WETH', address: '0xC02aaA39b223FE8D0A0E5C4F27eAD9083C756Cc2', chainId: 'eip155:1', orderbook: 'DOMA' }
            ];
        }
        try {
            const client = ensureSdk();
            const resp = await client.getSupportedCurrencies({
                contractAddress,
                orderbook: orderbook === 'OPENSEA' ? OrderbookType.OPENSEA : OrderbookType.DOMA,
                chainId
            });
            return (resp.currencies || []).map(c => ({
                symbol: c.symbol,
                address: c.contractAddress,
                decimals: c.decimals,
                chainId,
                orderbook: orderbook === 'OPENSEA' ? 'OPENSEA' : 'DOMA'
            }));
        } catch {
            return [];
        }
    }

    async getListings(chainId: Caip2ChainId, contractAddress?: string, orderbook?: string): Promise<ListingItem[]> {
        if (isDemo()) {
            // Return demo listings
            return [
                {
                    id: 'demo-listing-1',
                    tokenId: 'example.eth',
                    price: '0.1',
                    currency: 'ETH',
                    maker: '0x1234567890123456789012345678901234567890',
                    status: 'active',
                    duration: 30,
                    orderType: 'listing'
                },
                {
                    id: 'demo-listing-2',
                    tokenId: 'test.eth',
                    price: '0.05',
                    currency: 'WETH',
                    maker: '0x0987654321098765432109876543210987654321',
                    status: 'active',
                    duration: 7,
                    orderType: 'listing'
                }
            ];
        }
        try {
            // Try to fetch from API - this endpoint may need to be confirmed with Doma API docs
            const params = new URLSearchParams();
            if (contractAddress) params.append('contractAddress', contractAddress);
            if (orderbook) params.append('orderbook', orderbook);
            params.append('chainId', chainId);

            const listings = await apiFetch<ListingItem[]>(`/v1/orderbook/listings?${params.toString()}`);
            return listings || [];
        } catch (error) {
            console.warn('Failed to fetch listings from Doma API:', error);
            // Return empty array instead of failing
            return [];
        }
    }
}

export const domaOrderbook = new DomaOrderbookService();
