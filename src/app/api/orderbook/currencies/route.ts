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
        const currencies = await domaOrderbook.getCurrencies(chainId as Caip2ChainId, contractAddress, orderbook);
        return jsonOk(currencies);
    } catch (e) {
        const msg = (e as Error).message || 'Failed to fetch currencies';
        return jsonError(msg, 500);
    }
}
