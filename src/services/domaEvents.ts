import { isDemo, seededNumber } from '@/lib/runtimeMode';
import { DomainTransaction } from '@/types/domain';

const BASE_URL = process.env.DOMA_BASE_URL || 'https://api-testnet.doma.xyz';
const API_KEY = process.env.DOMA_API_KEY;
const POLL_INTERVAL = parseInt(process.env.DOMA_POLL_INTERVAL_MS || '15000', 10);
const POLL_LIMIT = parseInt(process.env.DOMA_POLL_LIMIT || '25', 10);

export interface DomaRawEventData {
    txHash?: string;
    [key: string]: unknown;
}
export interface DomaRawEvent {
    id: number;
    name?: string; // domain name
    tokenId?: string;
    type: string; // e.g. NAME_TOKEN_MINTED
    uniqueId: string;
    eventData?: DomaRawEventData;
}

interface PollResponse {
    events: DomaRawEvent[];
    lastId: number;
    hasMoreEvents: boolean;
}

async function pollApi(limit: number): Promise<PollResponse> {
    if (isDemo()) throw new Error('pollApi network disabled in demo mode');
    if (!API_KEY) throw new Error('DOMA_API_KEY missing');
    const url = new URL(`${BASE_URL}/v1/poll`);
    url.searchParams.set('limit', String(limit));
    const res = await fetch(url.toString(), { headers: { 'Api-Key': API_KEY, Accept: '*/*' } });
    if (!res.ok) throw new Error(`Poll error ${res.status}`);
    return res.json();
}

async function ackApi(lastId: number) {
    if (isDemo()) return;
    if (!API_KEY) throw new Error('DOMA_API_KEY missing');
    const res = await fetch(`${BASE_URL}/v1/poll/ack/${lastId}`, { method: 'POST', headers: { 'Api-Key': API_KEY } });
    if (!res.ok) throw new Error(`Ack error ${res.status}`);
}

export type EventCallback = (tx: DomainTransaction) => Promise<void> | void;

export class DomaEventsService {
    private running = false;
    private cursor: number | null = null;
    private seen = new Set<string>();

    async start(callback: EventCallback) {
        if (this.running) return;
        this.running = true;
        if (isDemo()) {
            this.demoLoop(callback);
        } else {
            this.liveLoop(callback);
        }
    }

    stop() { this.running = false; }

    private async liveLoop(callback: EventCallback) {
        while (this.running) {
            try {
                const batch = await pollApi(POLL_LIMIT);
                for (const ev of batch.events) {
                    if (this.seen.has(ev.uniqueId)) continue;
                    this.seen.add(ev.uniqueId);
                    const tx = this.mapEvent(ev);
                    if (tx) await callback(tx);
                }
                if (batch.lastId) {
                    await ackApi(batch.lastId);
                    this.cursor = batch.lastId;
                }
                if (!batch.hasMoreEvents) {
                    await new Promise(r => setTimeout(r, POLL_INTERVAL));
                }
            } catch (e) {
                // Log and backoff
                console.error('[DomaEvents] error', e);
                await new Promise(r => setTimeout(r, POLL_INTERVAL * 2));
            }
        }
    }

    private async demoLoop(callback: EventCallback) {
        while (this.running) {
            const seeds = ['alpha.eth', 'beta.eth', 'gamma.xyz'];
            for (const name of seeds) {
                const base = seededNumber(name + Date.now().toString(), 0, 1);
                if (base > 0.6) {
                    const tx: DomainTransaction = {
                        type: 'listing',
                        currency: 'ETH',
                        timestamp: new Date(),
                        transactionHash: '0xdemo' + Math.random().toString(16).slice(2),
                        price: +seededNumber(name + 'p', 0.2, 3.5).toFixed(3),
                    };
                    await callback(tx);
                }
            }
            await new Promise(r => setTimeout(r, POLL_INTERVAL));
        }
    }

    private mapEvent(ev: DomaRawEvent): DomainTransaction | null {
        const base: Partial<DomainTransaction> = {
            currency: 'ETH',
            timestamp: new Date(),
            transactionHash: ev.eventData?.txHash || `doma-${ev.id}`,
        };
        switch (ev.type) {
            case 'NAME_TOKEN_MINTED':
                return { ...base, type: 'listing' } as DomainTransaction; // treat mint as new listing signal
            case 'NAME_TOKEN_TRANSFERRED':
                return { ...base, type: 'sale' } as DomainTransaction;
            case 'NAME_TOKEN_EXPIRING':
                return { ...base, type: 'expiration' } as DomainTransaction;
            case 'NAME_TOKEN_PRICE_CHANGED':
                return { ...base, type: 'price_change' } as DomainTransaction;
            default:
                return null;
        }
    }
}

export const domaEvents = new DomaEventsService();
