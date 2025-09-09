import { domaOrderbook } from '@/services/domaOrderbook';
import { jsonOk, toErrorResponse, parseJson, requireFields } from '@/lib/api';

interface CreateListingBody {
    orderbook?: 'DOMA' | 'OPENSEA';
    chainId: string;
    parameters: Record<string, unknown>;
    signature: string;
    [key: string]: unknown;
}

export async function POST(req: Request) {
    try {
        const body = await parseJson<CreateListingBody>(req);
        requireFields(body, ['chainId', 'parameters', 'signature']);

        // Ensure chainId is in CAIP-2 format (eip155:chainId)
        const formattedChainId = body.chainId.startsWith('eip155:')
            ? body.chainId as `eip155:${number}`
            : `eip155:${body.chainId}` as `eip155:${number}`;

        const res = await domaOrderbook.createListing({
            orderbook: body.orderbook || 'DOMA',
            chainId: formattedChainId,
            parameters: body.parameters,
            signature: body.signature
        });
        return jsonOk(res);
    } catch (e) {
        return toErrorResponse(e);
    }
}
