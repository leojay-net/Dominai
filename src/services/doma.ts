import 'server-only';
import { isDemo, seededNumber } from '@/lib/runtimeMode';

interface GraphQLRequest {
    query: string;
    variables?: Record<string, unknown>;
}

const SUBGRAPH_URL = process.env.DOMA_SUBGRAPH_URL || 'https://api-testnet.doma.xyz/graphql';

async function gql<T>(body: GraphQLRequest): Promise<T> {
    const res = await fetch(SUBGRAPH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        // Avoid caching for fresh data
        next: { revalidate: 0 }
    });
    if (!res.ok) throw new Error('Doma subgraph request failed');
    const json = await res.json();
    if (json.errors) throw new Error(json.errors[0]?.message || 'Doma subgraph error');
    return json.data as T;
}

// Basic queries (adjust fields when schema known)
export async function fetchTokenizedNames(params: { skip?: number; take?: number; tlds?: string[] } = {}) {
    const { skip = 0, take = 20, tlds } = params;
    if (isDemo()) {
        // Deterministic synthetic set
        const base = ['alpha.eth', 'beta.eth', 'gamma.xyz', 'delta.eth', 'omega.xyz'];
        const items = base.slice(skip, skip + take).map(name => ({ name }));
        return { items, total: base.length };
    }
    const query = `
    query Names($skip: Int, $take: Int, $tlds: [String!]) {
      names(skip: $skip, take: $take, tlds: $tlds) {
        items {
          name
        }
        total
      }
    }
  `;
    const data = await gql<{ names: unknown }>({ query, variables: { skip, take, tlds } });
    return data.names;
}

export async function fetchNameDetails(name: string) {
    if (isDemo()) {
        const count = Math.round(seededNumber(name + 'tokencount', 0, 5));
        const tokens = Array.from({ length: count }, (_, i) => ({ id: `demo-${name}-${i}` }));
        return { name, tokens };
    }
    const query = `
    query Name($name: String!) {
      name(name: $name) {
        name
        tokens { id }
      }
    }
  `;
    const data = await gql<{ name: unknown }>({ query, variables: { name } });
    return data.name;
}
