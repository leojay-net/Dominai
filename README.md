# dominai

DominAI is a developer-focused web app that helps people discover, evaluate, and monitor valuable blockchain domain names using on-chain data, market signals, and AI-driven analysis.

## Problem

Finding valuable blockchain domain names is difficult and time-consuming. Marketplaces are fragmented, on-chain ownership and transfer history are noisy, and evaluating a domain's future utility or resale potential requires aggregating many signals (ownership provenance, transfer volume, holder profiles, listing history, and social interest). Manual research is slow and often misses important context.

## Solution

DominAI automates discovery and scoring of blockchain domains by combining:

- On-chain data and marketplace feeds from the Doma network to provide authoritative ownership and event history.
- Backend APIs that aggregate, normalize, and enrich signals into a clear domain profile and score.
- Gemini AI to generate concise, human-readable summaries, risk/quality assessments, and suggested next actions.

The app surfaces a numeric score and an AI-written rationale for each domain so users can quickly prioritize opportunities, create alerts, or act on a listing.

## How DominAI uses the Doma network, APIs, and Gemini AI

- Doma network: DominAI queries Doma endpoints to retrieve authoritative on-chain records: owner addresses, transfer history, token metadata, and marketplace events. This is the canonical data source for scoring and provenance checks.
- Internal APIs: The backend consolidates on-chain and off-chain signals (market listings, pricing history, transfer frequency, holder reputation) and exposes endpoints used by the UI for search, domain profiles, scoring, and alert management.
- Gemini AI: For each domain, DominAI passes the aggregated signals to Gemini to produce:
  - A short explanatory summary that explains the score in plain language.
  - Highlighted risks or red flags (low liquidity, trademark overlap, concentrated ownership).
  - Suggested actions and monitoring phrases that can be used to create tailored alerts.

This hybrid approach (deterministic on-chain signals + generative AI) lets DominAI provide both measurable metrics and human-friendly reasoning that speeds decisions.

## Typical user flow

1. Search / Discover: The user searches for a name or browses discovery pages (trending, market insights). Results show domain cards with a score and a short AI summary.
2. Inspect: Clicking a domain opens a detailed profile with ownership history, transfer and listing timelines, holder information, and the AI analysis.
3. Act: From the profile the user can add the domain to a watchlist, create alerts (price, transfer, listing), or follow marketplace links to place a bid.
4. Monitor: DominAI continuously monitors Doma network events and marketplace feeds. When alert conditions are met, the user receives notifications. Gemini can also generate periodic recap summaries for watched domains.

## Who it's for

Domain investors, NFT/project founders, and developers who want a faster, AI-assisted way to find and prioritize blockchain domain names.

## Local development notes

This repository is a Next.js + TypeScript app. Look in `src/` for API routes that integrate with the Doma network and a small service layer that calls Gemini AI for summarization and analysis.

If you want, I can add usage examples, an environment variable reference, or a short architecture diagram to this README.

## Marketplace & Orderbook Integration

DominAI now exposes a thin orderbook layer that combines server API endpoints and the official `@doma-protocol/orderbook-sdk` for future client‑side trade flows. The current server endpoints focus on safe read + basic create/cancel actions while heavier signing logic is expected to happen client‑side via the SDK.

### Server API Endpoints

All routes live under `/api/orderbook` and expect a CAIP-2 chain id (e.g. `eip155:1`). In demo mode they return deterministic mock data.

| Endpoint | Method | Purpose | Body / Query Fields |
|----------|--------|---------|---------------------|
| `/api/orderbook/fees?orderbook=DOMA&chainId=eip155:1&contractAddress=0x...` | GET | Fetch marketplace fee breakdown | query: orderbook, chainId, contractAddress |
| `/api/orderbook/currencies?orderbook=DOMA&chainId=eip155:1&contractAddress=0x...` | GET | List supported settlement currencies | query: orderbook, chainId, contractAddress |
| `/api/orderbook/listing` | POST | Create listing (server passthrough; signing must be client-side) | `{ orderbook?, chainId, parameters, signature }` |
| `/api/orderbook/listing/cancel` | POST | Cancel listing | `{ orderId, signature }` |
| `/api/orderbook/offer` | POST | Create offer | `{ orderbook?, chainId, parameters, signature }` |
| `/api/orderbook/offer/cancel` | POST | Cancel offer | `{ orderId, signature }` |

Notes:
- `parameters` correspond to Seaport order components already signed client-side.
- In demo mode the service returns stable pseudo IDs; no network calls are performed.
- Chain id validation enforces the regex `^eip155:\d+$`.

### Using the Official SDK (Client Side)

Install:

```bash
npm install @doma-protocol/orderbook-sdk viem
```

Example (client component with Wagmi):

```ts
"use client";
import { useWalletClient } from 'wagmi';
import { viemToEthersSigner, createDomaOrderbookClient, OrderbookType } from '@doma-protocol/orderbook-sdk';

const client = createDomaOrderbookClient({
  source: 'dominai-app',
  chains: [], // provide chains as needed (e.g., [mainnet])
  apiClientOptions: { baseUrl: process.env.NEXT_PUBLIC_DOMA_API_URL! }
});

export function CreateListingButton() {
  const { data: walletClient } = useWalletClient();

  const createListing = async () => {
    if (!walletClient) return;
    const signer = viemToEthersSigner(walletClient, 'eip155:1');
    await client.createListing({
      params: {
        items: [{ contract: '0x...', tokenId: '1', price: '1000000000000000000' }],
        orderbook: OrderbookType.DOMA
      },
      signer,
      chainId: 'eip155:1'
    });
  };

  return <button onClick={createListing}>List Domain</button>;
}
```

### Internal Service (`domaOrderbook`)

`src/services/domaOrderbook.ts` wraps SDK calls for: fees (`getFees`) and currencies (`getCurrencies`). Create / cancel routes currently pass through signed Seaport order data; fulfillment helpers are scaffolded for future buy / accept flows.

### Types

Core orderbook types live in `src/types/orderbook.ts` (fees, currencies, order previews). CAIP-2 chain id is enforced in routes; service narrows types internally.

### Next Steps (Not Yet Implemented)

- Server-side aggregation of external marketplace (e.g., Reservoir) with Doma listings into a unified view.
- Fulfillment (buy / accept) helpers invoking Seaport fulfillment route.
- Persisted user orders & activity timeline.
- Royalty enrichment & EIP-2981 validation.

## Environment Variables (Partial)

Add these to your dev `.env.local` as needed:

```
DOMA_BASE_URL=https://api-testnet.doma.xyz
DOMA_API_KEY=your_key_here
GEMINI_API_KEY=your_key_here
NEXT_PUBLIC_DOMA_API_URL=https://api-testnet.doma.xyz
```

## Changelog (Recent)

- Added orderbook API routes (fees, currencies, listing/offer create + cancel).
- Integrated `@doma-protocol/orderbook-sdk` for fee & currency resolution.
- Upgraded TypeScript target to ES2020 to support BigInt in Seaport dependency.
- Added CAIP-2 chain id validation across orderbook endpoints.
- Introduced shared JSON API helpers (`src/lib/api.ts`).

