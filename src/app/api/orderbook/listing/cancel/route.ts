import { domaOrderbook } from '@/services/domaOrderbook';
import { jsonOk, toErrorResponse, parseJson, requireFields } from '@/lib/api';

interface CancelBody { orderId: string; signature: string;[key: string]: unknown }

export async function POST(req: Request) {
    try {
        const body = await parseJson<CancelBody>(req);
        requireFields(body, ['orderId', 'signature']);
        const res = await domaOrderbook.cancelListing(body.orderId, body.signature);
        return jsonOk(res);
    } catch (e) {
        return toErrorResponse(e);
    }
}
