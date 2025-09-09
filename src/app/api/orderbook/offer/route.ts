import { domaOrderbook } from '@/services/domaOrderbook';
import { jsonOk, toErrorResponse, parseJson, requireFields } from '@/lib/api';
type Caip2ChainId = `${'eip155'}:${number}`;

interface CreateOfferBody {
    orderbook?: 'DOMA' | 'OPENSEA';
    chainId: string;
    parameters: Record<string, unknown>;
    signature: string;
}

export async function POST(req: Request) {
    try {
        const body = await parseJson<CreateOfferBody>(req);
        requireFields<CreateOfferBody & Record<string, unknown>>(body as CreateOfferBody & Record<string, unknown>, ['chainId', 'parameters', 'signature']);
        if (!/^eip155:\d+$/.test(body.chainId)) return toErrorResponse(new Error('Invalid chainId format'));
        const res = await domaOrderbook.createOffer({
            orderbook: body.orderbook || 'DOMA',
            chainId: body.chainId as Caip2ChainId,
            parameters: body.parameters,
            signature: body.signature
        });
        return jsonOk(res);
    } catch (e) {
        return toErrorResponse(e);
    }
}
