import { domaOrderbook } from '@/services/domaOrderbook';
import { jsonOk, jsonError } from '@/lib/api';
type Caip2ChainId = `${'eip155'}:${number}`;

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const orderbook = searchParams.get('orderbook') || 'DOMA';
    const chainId = searchParams.get('chainId');
    const contractAddress = searchParams.get('contractAddress');
    if (!chainId || !contractAddress) return jsonError('Missing chainId or contractAddress');
    if (!/^eip155:\d+$/.test(chainId)) return jsonError('Invalid chainId format');
    try {
        const fees = await domaOrderbook.getFees(orderbook, chainId as Caip2ChainId, contractAddress);
        return jsonOk(fees);
    } catch (e) {
        const msg = (e as Error).message || 'Failed to fetch fees';
        return jsonError(msg, 500);
    }
}
