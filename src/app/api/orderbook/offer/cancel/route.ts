import { domaOrderbook } from '@/services/domaOrderbook';
import { jsonOk, toErrorResponse, parseJson, requireFields } from '@/lib/api';

interface CancelBody { orderId: string; signature: string }

export async function POST(req: Request) {
    try {
        const body = await parseJson<CancelBody>(req);
        requireFields<CancelBody & Record<string, unknown>>(body as CancelBody & Record<string, unknown>, ['orderId', 'signature']);
        const res = await domaOrderbook.cancelOffer(body.orderId, body.signature);
        return jsonOk(res);
    } catch (e) {
        return toErrorResponse(e);
    }
}
