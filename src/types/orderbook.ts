export interface MarketplaceFeeItem {
    receiver: string;
    bps: number; // basis points
    label?: string;
}

export interface RoyaltyInfoItem {
    receiver: string;
    bps: number;
}

export interface OrderbookFeeInfo {
    protocolFees: MarketplaceFeeItem[]; // doma + external marketplace fees
    royalties: RoyaltyInfoItem[];
    totalBps: number; // convenience aggregate
}

export interface SupportedCurrency {
    symbol: string;
    address?: string; // undefined for native gas token
    decimals?: number;
    chainId: string; // eip155:... style
    orderbook: 'DOMA' | 'OPENSEA';
}

export interface RawOrderParameters {
    [key: string]: unknown;
}

export interface OrderPreview {
    id?: string;
    orderbook: 'DOMA' | 'OPENSEA';
    chainId: string;
    contractAddress: string;
    tokenId?: string;
    side: 'LISTING' | 'OFFER';
    maker: string;
    price: string; // string to avoid float issues (ETH or token units)
    currency: string; // symbol or address
    validFrom: number;
    validUntil: number;
    protocol: 'SEAPORT';
    status?: 'PENDING' | 'ACTIVE' | 'CANCELLED' | 'FULFILLED' | 'EXPIRED';
}

export interface Listing extends OrderPreview {
    side: 'LISTING';
}

export interface Offer extends OrderPreview {
    side: 'OFFER';
}

export interface OrderCreateResult {
    orderId: string;
}
