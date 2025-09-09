import { createPublicClient, http, parseAbi, PublicClient } from 'viem';
import { namehash as ensNamehash } from 'viem/ens';
import { mainnet } from 'viem/chains';
import { OnChainDomain, DomainTransaction } from '@/types/domain';
import { isDemo, seededNumber } from '@/lib/runtimeMode';

// ENS Registry Contract ABI (simplified)
const ensRegistryAbi = parseAbi([
  'function owner(bytes32 node) view returns (address)',
  'function resolver(bytes32 node) view returns (address)',
  'function recordExists(bytes32 node) view returns (bool)',
  'event Transfer(bytes32 indexed node, address owner)',
  'event NewOwner(bytes32 indexed node, bytes32 indexed label, address owner)',
]);

// (Resolver ABI omitted; add when resolver lookups implemented)

export class BlockchainService {
  private publicClient: PublicClient;
  private ensRegistryAddress = '0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e';
  // ENS default reverse registrar and resolver placeholders (can be refined later)
  private reverseRegistrar = '0x084b1c3C81545d370f3634392De611CaaBFf8148';

  constructor() {
    this.publicClient = createPublicClient({
      chain: mainnet,
      transport: http(process.env.ETHEREUM_RPC_URL || 'https://eth.llamarpc.com'),
    });
  }

  // Convert domain name to ENS namehash
  private namehash(name: string): `0x${string}` {
    return ensNamehash(name) as `0x${string}`;
  }

  async getDomainInfo(domainName: string): Promise<OnChainDomain | null> {
    try {
      const node = this.namehash(domainName);

      // const ensRegistry = getContract({
      //   address: this.ensRegistryAddress as `0x${string}`,
      //   abi: ensRegistryAbi,
      //   client: this.publicClient,
      // }); // reserved for future extended reads

      // Check if domain exists
      const recordExists = await this.publicClient.readContract({
        address: this.ensRegistryAddress as `0x${string}`,
        abi: ensRegistryAbi,
        functionName: 'recordExists',
        args: [node]
      });
      if (!recordExists) return null;
      const owner = await this.publicClient.readContract({
        address: this.ensRegistryAddress as `0x${string}`,
        abi: ensRegistryAbi,
        functionName: 'owner',
        args: [node]
      });

      // Parse domain name and TLD
      const parts = domainName.split('.');
      const name = parts[0];
      const tld = parts.slice(1).join('.');

      return {
        name,
        tld,
        owner: owner as string,
        currency: 'ETH',
        isForSale: false, // Would need to check marketplace contracts
        transactionHistory: [], // Would need to fetch from events
      };
    } catch (error) {
      console.error('Error fetching domain info:', error);
      return null;
    }
  }

  async getRecentTransactions(): Promise<DomainTransaction[]> {
    try {
      // This would typically involve querying marketplace contract events
      // For now, returning mock data structure
      // const latestBlock = await this.publicClient.getBlockNumber();
      // const fromBlock = latestBlock - BigInt(1000); // reserved for future event range query

      // In a real implementation, you'd query specific marketplace contracts
      // like OpenSea, LooksRare, or custom ENS marketplaces

      return []; // Placeholder
    } catch (error) {
      console.error('Error fetching transactions:', error);
      return [];
    }
  }

  async monitorDomainEvents(callback: (transaction: DomainTransaction) => void) {
    try {
      // Set up event listeners for domain-related events
      const unwatch = this.publicClient.watchContractEvent({
        address: this.ensRegistryAddress as `0x${string}`,
        abi: ensRegistryAbi,
        eventName: 'Transfer',
        onLogs: (logs) => {
          logs.forEach(log => {
            // Process each transfer event
            const transaction: DomainTransaction = {
              type: 'sale',
              currency: 'ETH',
              timestamp: new Date(),
              transactionHash: log.transactionHash,
              // Parse additional details from log
            };
            callback(transaction);
          });
        },
      });

      return unwatch;
    } catch (error) {
      console.error('Error setting up event monitoring:', error);
      return () => { };
    }
  }

  // Marketplace listings
  async getMarketplaceListings(): Promise<OnChainDomain[]> {
    if (isDemo()) {
      // Deterministic synthetic listings for demo UX
      const seeds = ['quantumcoffee.eth', 'cryptoguild.xyz', 'datapulse.eth'];
      return seeds.map(s => {
        const [name, tld] = s.split('.');
        const price = +seededNumber(s + 'price', 0.3, 4.2).toFixed(2);
        return {
          name,
          tld,
          owner: '0x' + Math.abs(Math.imul(31, s.length)).toString(16).padStart(40, '0').slice(0, 40),
          price,
          currency: 'ETH',
          isForSale: true,
          transactionHistory: [],
        } as OnChainDomain;
      });
    }
    // LIVE mode: integrate Reservoir API if key present, else return empty (explicit stub)
    const reservoirKey = process.env.RESERVOIR_API_KEY;
    if (!reservoirKey) return [];
    try {
      // Reservoir ENS listings endpoint (example: top floor listings for ENS namespace)
      const url = 'https://api.reservoir.tools/orders/asks/v5?contracts=0x57f1887a8bf19b14fc0df6fd9b2acc9af147ea85&limit=20&status=active';
      const res = await fetch(url, {
        headers: {
          'x-api-key': reservoirKey,
          'accept': 'application/json'
        },
        next: { revalidate: 30 }
      });
      if (!res.ok) {
        console.error('Reservoir listings fetch failed', res.status);
        return [];
      }
      interface ReservoirOrderPricing { price?: { amount?: { decimal?: number } } }
      interface ReservoirOrder { tokenSetId?: string; maker?: string; pricing?: ReservoirOrderPricing }
      interface ReservoirResponse { orders?: ReservoirOrder[] }
      const json: ReservoirResponse = await res.json();
      if (!json || !json.orders) return [];
      // Map Reservoir orders to OnChainDomain (limited fields). ENS name extraction requires separate token metadata call.
      // We'll keep name as tokenId placeholder until future reverse resolution.
      const mapped: OnChainDomain[] = json.orders.map((o) => {
        const tokenId = o.tokenSetId?.split(':').pop() || o.tokenSetId || 'unknown';
        const priceEth = o.pricing?.price?.amount?.decimal ? Number(o.pricing.price.amount.decimal) : undefined;
        return {
          name: tokenId, // placeholder (future: decode labelhash -> name via subgraph)
          tld: 'eth',
          owner: o.maker || '0x0000000000000000000000000000000000000000',
          price: priceEth,
          currency: 'ETH',
          isForSale: true,
          transactionHistory: [],
          doma: {
            tokenIds: [tokenId],
            network: 'ethereum'
          }
        } as OnChainDomain;
      });
      return mapped;
    } catch (error) {
      console.error('Error integrating Reservoir listings:', error);
      return [];
    }
  }

  async getDomainPrice(domainName: string): Promise<number | null> {
    try {
      if (isDemo()) {
        return +seededNumber(domainName + 'price', 0.2, 5.0).toFixed(2);
      }
      // LIVE: requires marketplace integration (stub returns null)
      return null;
    } catch (error) {
      console.error('Error fetching domain price:', error);
      return null;
    }
  }

  async getExpirationDate(domainName: string): Promise<Date | null> {
    try {
      if (isDemo()) {
        const base = new Date();
        base.setDate(base.getDate() + Math.floor(seededNumber(domainName + 'exp', 20, 400)));
        return base;
      }
      // LIVE: TODO implement ENS registrar expiry
      return null;
    } catch (error) {
      console.error('Error fetching expiration date:', error);
      return null;
    }
  }

  /**
   * Attempt reverse ENS resolution of an address to a primary ENS name.
   * Demo mode returns a deterministic synthetic name for UX continuity.
   * Live mode performs a best-effort lookup; currently a placeholder until full resolver integration.
   */
  async reverseResolve(address: string): Promise<string | null> {
    try {
      if (!address) return null;
      if (isDemo()) {
        const seed = address.slice(2, 6);
        return `user-${seed}.eth`;
      }
      // LIVE: Placeholder for full ENS reverse resolution via resolver contract calls.
      // Implementation requires calling the ENS universal resolver or constructing the reverse node:
      // const reverseNode = namehash(`${address.toLowerCase().substring(2)}.addr.reverse`);
      // Then query resolver.name(reverseNode) -> bytes / string.
      // For now, explicitly return null to avoid implying functionality.
      return null;
    } catch (error) {
      console.error('Reverse ENS resolution failed:', error);
      return null;
    }
  }
}