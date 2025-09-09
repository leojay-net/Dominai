'use client';

import { useState, useEffect } from 'react';
import { Coins, Percent, RefreshCw, Info, Plus, ShoppingCart, Tag, Eye } from 'lucide-react';

interface FeeItem { receiver: string; bps: number; label?: string }
interface FeesResponse { protocolFees: FeeItem[]; royalties: FeeItem[]; totalBps: number }
interface Currency { symbol: string; address?: string; decimals?: number; chainId: string; orderbook: string; name?: string; }
interface Listing { id: string; tokenId: string; price: string; currency: string; maker: string; status: string; duration?: number; orderType?: string; }
interface CreateListingRequest { chainId: string; contractAddress: string; tokenId: string; price: string; currency: string; duration: number; orderbook: string; }

export default function MarketplacePage() {
    const [chainId, setChainId] = useState('eip155:7895'); // Doma Testnet as default
    const [contractAddress, setContractAddress] = useState(''); // Empty by default - user needs to input
    const [orderbook, setOrderbook] = useState('DOMA');
    const [fees, setFees] = useState<FeesResponse | null>(null);
    const [currencies, setCurrencies] = useState<Currency[]>([]);
    const [listings, setListings] = useState<Listing[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'browse' | 'create-listing' | 'create-offer'>('browse');

    // Form states
    const [listingForm, setListingForm] = useState({ tokenId: '', price: '', currency: 'ETH', duration: 30 });
    const [offerForm, setOfferForm] = useState({ tokenId: '', price: '', currency: 'ETH', duration: 7 });

    async function loadData() {
        setLoading(true); setError(null);
        try {
            const q = `?chainId=${encodeURIComponent(chainId)}&contractAddress=${encodeURIComponent(contractAddress)}&orderbook=${orderbook}`;
            const [feesRes, curRes, listingsRes] = await Promise.all([
                fetch(`/api/orderbook/fees${q}`),
                fetch(`/api/orderbook/currencies${q}`),
                fetch(`/api/orderbook/listings${q}`)
            ]);
            if (!feesRes.ok) throw new Error('Fees fetch failed');
            if (!curRes.ok) throw new Error('Currencies fetch failed');

            const feesJson = await feesRes.json();
            const currenciesJson = await curRes.json();
            const feeData = (feesJson?.data || feesJson) as FeesResponse;
            const currencyData = (currenciesJson?.data || currenciesJson) as Currency[];
            setFees(feeData);
            setCurrencies(Array.isArray(currencyData) ? currencyData : []);

            if (listingsRes.ok) {
                const listingsJson = await listingsRes.json();
                const listingsData = (listingsJson?.data || listingsJson) as Listing[];
                setListings(Array.isArray(listingsData) ? listingsData : []);
            }
        } catch (e: unknown) {
            const err = e as Error;
            setError(err.message || 'Failed to load marketplace data');
        } finally { setLoading(false); }
    }

    async function createListing() {
        if (!listingForm.tokenId || !listingForm.price) return;
        setLoading(true);
        try {
            const req: CreateListingRequest = { chainId, contractAddress, orderbook, ...listingForm };
            const res = await fetch('/api/orderbook/listing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(req)
            });
            if (!res.ok) throw new Error('Create listing failed');
            await loadData(); // refresh
            setListingForm({ tokenId: '', price: '', currency: 'ETH', duration: 30 });
            setActiveTab('browse');
        } catch (e: unknown) {
            const err = e as Error;
            setError(err.message);
        } finally { setLoading(false); }
    }

    async function createOffer() {
        if (!offerForm.tokenId || !offerForm.price) return;
        setLoading(true);
        try {
            const req: CreateListingRequest = { chainId, contractAddress, orderbook, ...offerForm };
            const res = await fetch('/api/orderbook/offers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(req)
            });
            if (!res.ok) throw new Error('Create offer failed');
            await loadData();
            setOfferForm({ tokenId: '', price: '', currency: 'ETH', duration: 7 });
            setActiveTab('browse');
        } catch (e: unknown) {
            const err = e as Error;
            setError(err.message);
        } finally { setLoading(false); }
    }

    useEffect(() => { loadData(); /* initial */ }, []); // eslint-disable-line

    const DOMA_PROTOCOL_FEE = { receiver: '0x2E7cC63800e77BB8c662c45Ef33D1cCc23861532', bps: 50 };
    const WETH_ADDRESSES: Record<string, string> = {
        'doma-testnet': '0x6f898cd313dcEe4D28A87F675BD93C471868B0Ac', // Doma Testnet WETH - primary
        'sepolia': '0x7b79995e5f793a07bc00c21412e50ecae098e7f9',
        'base-sepolia': '0x4200000000000000000000000000000000000006'
    };
    const SUPPORTED_TESTNETS = [
        { chain: 'Doma Testnet', currencies: [{ symbol: 'ETH (gas)' }, { symbol: 'WETH', address: '0x6f898cd313dcEe4D28A87F675BD93C471868B0Ac' }, { symbol: 'USDC', address: '0x2f3463756C59387D6Cd55b034100caf7ECfc757b' }] },
        { chain: 'Sepolia', currencies: [{ symbol: 'ETH (gas)' }, { symbol: 'USDC', address: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' }] },
        { chain: 'Base Sepolia', currencies: [{ symbol: 'ETH (gas)' }, { symbol: 'USDC', address: '0x036CbD53842c5426634e7929541eC2318f3dCF7e' }] }
    ];

    // Example contract addresses for different chains
    const EXAMPLE_CONTRACTS = {
        'eip155:7895': '0x1234567890123456789012345678901234567890', // Doma Testnet domains - main focus
        'eip155:1': '0x57f1887a8BF19b14fC0dF6Fd9B2acc9Af147eA85', // ENS Domains on Mainnet
        'eip155:11155111': '0x0000000000000000000000000000000000000000', // Sepolia testnet
        'eip155:8453': '0x0000000000000000000000000000000000000000', // Base mainnet
        'eip155:84532': '0x0000000000000000000000000000000000000000' // Base Sepolia
    };

    const CHAIN_NAMES = {
        'eip155:7895': 'Doma Testnet',
        'eip155:1': 'Ethereum Mainnet',
        'eip155:11155111': 'Sepolia Testnet',
        'eip155:8453': 'Base Mainnet',
        'eip155:84532': 'Base Sepolia Testnet'
    };

    return (
        <div className="space-y-10">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Marketplace</h1>
                    <p className="text-muted-foreground mt-2">Trade tokenized domains and NFTs using the Doma Protocol</p>
                </div>
                <div className="text-right text-sm text-muted-foreground">
                    <div className="font-medium">Powered by</div>
                    <div>Doma Orderbook SDK</div>
                </div>
            </div>

            {/* Capabilities Overview */}
            <div className="grid md:grid-cols-4 gap-4">
                <div className="bg-card rounded-lg border border-border p-4 text-center">
                    <Eye className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                    <div className="font-medium">Browse</div>
                    <div className="text-xs text-muted-foreground mt-1">View active listings</div>
                </div>
                <div className="bg-card rounded-lg border border-border p-4 text-center">
                    <ShoppingCart className="w-8 h-8 text-green-500 mx-auto mb-2" />
                    <div className="font-medium">Buy</div>
                    <div className="text-xs text-muted-foreground mt-1">Purchase NFTs instantly</div>
                </div>
                <div className="bg-card rounded-lg border border-border p-4 text-center">
                    <Tag className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                    <div className="font-medium">List</div>
                    <div className="text-xs text-muted-foreground mt-1">Sell your NFTs</div>
                </div>
                <div className="bg-card rounded-lg border border-border p-4 text-center">
                    <Plus className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                    <div className="font-medium">Offer</div>
                    <div className="text-xs text-muted-foreground mt-1">Make collection offers</div>
                </div>
            </div>

            {/* Specification Overview */}
            {/* <div className="bg-card rounded-xl border border-border p-6 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                    <Info className="w-4 h-4 text-primary" />
                    <h2 className="text-lg font-semibold text-foreground">Doma Marketplace Components</h2>
                </div>
                <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                    <li><span className="text-foreground font-medium">Orderbook REST API</span> for creating / cancelling Seaport listings & offers (DOMA & syndicated OpenSea).</li>
                    <li><span className="text-foreground font-medium">Poll API</span> for marketplace-related events (stream consumption TBD in UI).</li>
                    <li><span className="text-foreground font-medium">Subgraph</span> exposing listings, offers, fills, cancellations.</li>
                    <li><span className="text-foreground font-medium">Syndication</span> of OpenSea orders (ensure OpenSea fees merged correctly).</li>
                    <li><span className="text-foreground font-medium">@doma-protocol/orderbook-sdk</span> abstracts Seaport order building, approvals & fees.</li>
                </ul>
                <div className="text-xs text-muted-foreground">This page surfaces fee + currency info; full create/fulfill flows will use the SDK.</div>
            </div> */}

            <div className="bg-card rounded-xl border border-border p-6 space-y-4">
                <div className="flex items-center gap-2 mb-4">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <h2 className="text-lg font-semibold">Marketplace Configuration</h2>
                </div>
                <div className="grid md:grid-cols-4 gap-4">
                    <div>
                        <label className="block text-xs mb-1 text-muted-foreground">Chain</label>
                        <select
                            value={chainId}
                            onChange={e => {
                                setChainId(e.target.value);
                                setContractAddress(EXAMPLE_CONTRACTS[e.target.value as keyof typeof EXAMPLE_CONTRACTS] || '');
                            }}
                            className="w-full px-3 py-2 bg-input border border-input-border rounded"
                        >
                            {Object.entries(CHAIN_NAMES).map(([id, name]) => (
                                <option key={id} value={id}>{name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-xs mb-1 text-muted-foreground">NFT Contract Address</label>
                        <input
                            value={contractAddress}
                            onChange={e => setContractAddress(e.target.value)}
                            className="w-full px-3 py-2 bg-input border border-input-border rounded"
                            placeholder="Enter NFT contract address..."
                        />
                    </div>
                    <div>
                        <label className="block text-xs mb-1 text-muted-foreground">Orderbook</label>
                        <select value={orderbook} onChange={e => setOrderbook(e.target.value)} className="w-full px-3 py-2 bg-input border border-input-border rounded">
                            <option value="DOMA">DOMA</option>
                            <option value="OPENSEA">OpenSea</option>
                        </select>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button onClick={loadData} disabled={loading || !contractAddress} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg disabled:opacity-50">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Load Marketplace Data
                    </button>
                    {chainId === 'eip155:1' && (
                        <button
                            onClick={() => setContractAddress('0x57f1887a8BF19b14fC0dF6Fd9B2acc9Af147eA85')}
                            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80"
                        >
                            Use ENS Domains
                        </button>
                    )}
                    {chainId === 'eip155:7895' && (
                        <button
                            onClick={() => setContractAddress('0x1234567890123456789012345678901234567890')}
                            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80"
                        >
                            Use Doma Domains
                        </button>
                    )}
                </div>
                {error && <div className="text-sm text-destructive bg-destructive/10 p-3 rounded border border-destructive/20">{error}</div>}
                {!contractAddress && (
                    <div className="text-sm text-orange-600 bg-orange-50 dark:bg-orange-950/50 p-3 rounded border border-orange-200 dark:border-orange-800">
                        � <strong>Doma Hackathon:</strong> Enter a Doma domain contract address to browse its marketplace listings and create offers. Default chain is Doma Testnet for hackathon development.
                    </div>
                )}
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-2 p-1 bg-background border border-border rounded-lg">
                {[
                    { id: 'browse' as const, label: 'Browse', icon: Eye },
                    { id: 'create-listing' as const, label: 'Create Listing', icon: Tag },
                    { id: 'create-offer' as const, label: 'Create Offer', icon: ShoppingCart }
                ].map(tab => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all ${activeTab === tab.id
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground hover:bg-nav-hover'
                                }`}
                        >
                            <Icon className="w-4 h-4" />
                            <span className="text-sm font-medium">{tab.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* Tab Content */}
            {activeTab === 'browse' && (
                <div className="space-y-6">
                    <div>
                        <h3 className="text-lg font-medium mb-4">Active Listings</h3>
                        {listings.length > 0 ? (
                            <div className="grid gap-4">
                                {listings.map((listing, index) => (
                                    <div key={index} className="bg-card border border-border rounded-xl p-6 hover:shadow-lg transition-shadow">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <div className="text-xl font-bold text-foreground">{listing.tokenId}</div>
                                                <div className="text-sm text-muted-foreground">Token ID</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-2xl font-bold text-primary">{listing.price} {listing.currency}</div>
                                                <div className="text-sm text-muted-foreground">Price</div>
                                            </div>
                                        </div>
                                        <div className="grid md:grid-cols-3 gap-4 text-sm text-muted-foreground mb-4">
                                            <div>
                                                <span className="font-medium">Duration:</span> {listing.duration || 'N/A'} days
                                            </div>
                                            <div>
                                                <span className="font-medium">Type:</span> {listing.orderType || 'listing'}
                                            </div>
                                            <div>
                                                <span className="font-medium">Status:</span>
                                                <span className="ml-1 px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded text-xs">
                                                    {listing.status || 'active'}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                                                onClick={() => alert(`Buy ${listing.tokenId} for ${listing.price} ${listing.currency}\n\n⚠️ Wallet connection required for actual purchases`)}
                                            >
                                                <ShoppingCart className="w-4 h-4" />
                                                Buy Now
                                            </button>
                                            <button
                                                className="flex items-center justify-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition-colors"
                                                onClick={() => {
                                                    setOfferForm(prev => ({ ...prev, tokenId: listing.tokenId }));
                                                    setActiveTab('create-offer');
                                                }}
                                            >
                                                <Tag className="w-4 h-4" />
                                                Make Offer
                                            </button>
                                        </div>
                                        <div className="mt-3 pt-3 border-t border-border text-xs text-muted-foreground">
                                            <div>Seller: <span className="font-mono">{listing.maker?.slice(0, 6)}...{listing.maker?.slice(-4)}</span></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-12 text-muted-foreground">
                                <Eye className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                <p>No listings available</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'create-listing' && (
                <div className="space-y-6">
                    <div>
                        <h3 className="text-lg font-medium mb-4">Create New Listing</h3>
                        <form onSubmit={e => { e.preventDefault(); createListing(); }} className="space-y-4">
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-2">Token ID</label>
                                    <input
                                        type="text"
                                        value={listingForm.tokenId}
                                        onChange={e => setListingForm(prev => ({ ...prev, tokenId: e.target.value }))}
                                        className="w-full px-3 py-2 bg-input border border-input-border rounded-lg"
                                        placeholder="e.g., example.eth"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-2">Price</label>
                                    <input
                                        type="number"
                                        step="0.001"
                                        value={listingForm.price}
                                        onChange={e => setListingForm(prev => ({ ...prev, price: e.target.value }))}
                                        className="w-full px-3 py-2 bg-input border border-input-border rounded-lg"
                                        placeholder="0.1"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-2">Currency</label>
                                    <select
                                        value={listingForm.currency}
                                        onChange={e => setListingForm(prev => ({ ...prev, currency: e.target.value }))}
                                        className="w-full px-3 py-2 bg-input border border-input-border rounded-lg"
                                        required
                                    >
                                        <option value="">Select currency</option>
                                        {currencies?.map(currency => (
                                            <option key={currency.address} value={currency.symbol}>
                                                {currency.symbol} - {currency.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-2">Duration (days)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="365"
                                        value={listingForm.duration}
                                        onChange={e => setListingForm(prev => ({ ...prev, duration: parseInt(e.target.value) || 30 }))}
                                        className="w-full px-3 py-2 bg-input border border-input-border rounded-lg"
                                        placeholder="30"
                                        required
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
                            >
                                <Tag className="w-4 h-4" />
                                Create Listing
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {activeTab === 'create-offer' && (
                <div className="space-y-6">
                    <div>
                        <h3 className="text-lg font-medium mb-4">Create New Offer</h3>
                        <form onSubmit={e => { e.preventDefault(); createOffer(); }} className="space-y-4">
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-2">Token ID</label>
                                    <input
                                        type="text"
                                        value={offerForm.tokenId}
                                        onChange={e => setOfferForm(prev => ({ ...prev, tokenId: e.target.value }))}
                                        className="w-full px-3 py-2 bg-input border border-input-border rounded-lg"
                                        placeholder="e.g., example.eth"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-2">Offer Price</label>
                                    <input
                                        type="number"
                                        step="0.001"
                                        value={offerForm.price}
                                        onChange={e => setOfferForm(prev => ({ ...prev, price: e.target.value }))}
                                        className="w-full px-3 py-2 bg-input border border-input-border rounded-lg"
                                        placeholder="0.05"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-2">Currency</label>
                                    <select
                                        value={offerForm.currency}
                                        onChange={e => setOfferForm(prev => ({ ...prev, currency: e.target.value }))}
                                        className="w-full px-3 py-2 bg-input border border-input-border rounded-lg"
                                        required
                                    >
                                        <option value="">Select currency</option>
                                        {currencies?.map(currency => (
                                            <option key={currency.address} value={currency.symbol}>
                                                {currency.symbol} - {currency.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-2">Duration (days)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="365"
                                        value={offerForm.duration}
                                        onChange={e => setOfferForm(prev => ({ ...prev, duration: parseInt(e.target.value) || 7 }))}
                                        className="w-full px-3 py-2 bg-input border border-input-border rounded-lg"
                                        placeholder="7"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                                <p className="text-sm text-blue-700 dark:text-blue-300">
                                    <strong>Note:</strong> Offers require wETH (wrapped ETH). If you&apos;re using ETH, it will be automatically wrapped during the transaction.
                                </p>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
                            >
                                <ShoppingCart className="w-4 h-4" />
                                Create Offer
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Percent className="w-4 h-4 text-primary" />
                        <h2 className="text-lg font-semibold text-foreground">Fees</h2>
                    </div>
                    {!fees && !loading && <div className="text-muted-foreground text-sm">No data</div>}
                    {fees && (
                        <div className="space-y-3">
                            <div className="text-sm text-muted-foreground">Total: {fees.totalBps} bps ({(fees.totalBps / 100).toFixed(2)}%)</div>
                            <div className="text-xs text-info">Protocol fee auto-included by SDK: {DOMA_PROTOCOL_FEE.bps} bps → {DOMA_PROTOCOL_FEE.receiver.slice(0, 6)}…{DOMA_PROTOCOL_FEE.receiver.slice(-4)}</div>
                            <div className="space-y-2">
                                {(fees.protocolFees || []).map((f, i) => (
                                    <div key={i} className="flex justify-between text-sm">
                                        <span className="text-foreground">{f.label || 'protocol'} → <span className="font-mono text-muted-foreground">{f.receiver.slice(0, 6)}…{f.receiver.slice(-4)}</span></span>
                                        <span className="text-foreground font-medium">{f.bps} bps</span>
                                    </div>
                                ))}
                                {(fees.royalties || []).length === 0 && <div className="text-xs text-muted-foreground">No royalty info</div>}
                            </div>
                            <div className="text-xs text-muted-foreground leading-relaxed">
                                Royalty items (EIP-2981) fetched via contract <code className="font-mono">royaltyInfo</code> and merged. When using OpenSea orderbook, remove duplicate royalty lines before signing.
                            </div>
                        </div>
                    )}
                </div>
                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Coins className="w-4 h-4 text-primary" />
                        <h2 className="text-lg font-semibold text-foreground">Supported Currencies</h2>
                    </div>
                    {currencies.length === 0 && !loading && <div className="text-muted-foreground text-sm">None</div>}
                    <div className="space-y-2">
                        {currencies.map((c, i) => (
                            <div key={i} className="flex justify-between text-sm">
                                <span className="text-foreground font-medium">{c.symbol}</span>
                                <span className="text-muted-foreground font-mono">{c.address ? `${c.address.slice(0, 6)}…${c.address.slice(-4)}` : 'native'}</span>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 text-xs text-muted-foreground space-y-2">
                        <div className="font-medium text-foreground">Testnet Reference</div>
                        {SUPPORTED_TESTNETS.map(net => (
                            <div key={net.chain} className="space-y-1">
                                <div className="text-foreground text-xs">{net.chain}</div>
                                {net.currencies.map(c => (
                                    <div key={c.symbol} className="flex justify-between text-[10px] font-mono">
                                        <span>{c.symbol}</span>
                                        <span>{c.address ? `${c.address.slice(0, 10)}…` : '—'}</span>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
                <div className="bg-card rounded-xl border border-border p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Info className="w-4 h-4 text-primary" />
                        <h2 className="text-lg font-semibold text-foreground">wETH / Offers</h2>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-3">
                        <p>Seaport cannot take native ETH for offers. Wrap ETH to wETH on each chain before creating an offer.</p>
                        <div className="space-y-2">
                            {Object.entries(WETH_ADDRESSES).map(([k, addr]) => (
                                <div key={k} className="flex justify-between text-xs font-mono">
                                    <span>{k}</span>
                                    <span>{addr.slice(0, 10)}…{addr.slice(-4)}</span>
                                </div>
                            ))}
                        </div>
                        <p className="text-xs">SDK helpers will surface approvals &amp; wrapping guidance automatically.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
