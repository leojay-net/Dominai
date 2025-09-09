"use client";
import { useState, useCallback, useEffect } from 'react';
import { SiweMessage } from 'siwe';
import { getAddress } from 'viem';

// Minimal EIP-1193 provider type
interface Eip1193Provider {
    request: <T = unknown>(args: { method: string; params?: unknown[] }) => Promise<T>;
}

interface AuthState {
    address?: string;
    loading: boolean;
    authenticated: boolean;
    error?: string;
}

export function useSiweAuth() {
    const [state, setState] = useState<AuthState>({ loading: false, authenticated: false });

    const refresh = useCallback(async () => {
        try {
            const res = await fetch('/api/auth/me');
            const json = await res.json();
            setState(s => ({ ...s, authenticated: json.authenticated, address: json.address }));
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : 'Unknown error';
            setState(s => ({ ...s, error: msg }));
        }
    }, []);

    useEffect(() => { refresh(); }, [refresh]);

    const getProvider = (): Eip1193Provider => {
        // MetaMask / standard injected providers
        const anyWindow = window as unknown as { ethereum?: Eip1193Provider };
        if (anyWindow.ethereum) return anyWindow.ethereum as Eip1193Provider;
        throw new Error('No EVM wallet detected');
    };

    const requestAddress = async (provider: Eip1193Provider): Promise<string> => {
        const accounts: string[] = await provider.request({ method: 'eth_requestAccounts' });
        if (!accounts || !accounts.length) throw new Error('Wallet did not return an address');
        return accounts[0];
    };

    const personalSign = async (provider: Eip1193Provider, address: string, message: string): Promise<string> => {
        // Some wallets expect params order [message, address]
        try {
            return await provider.request({ method: 'personal_sign', params: [message, address] });
        } catch {
            // Fallback to eth_sign if personal_sign not available (less secure, but keeps UX)
            return await provider.request({ method: 'eth_sign', params: [address, message] });
        }
    };

    const signIn = useCallback(async () => {
        setState(s => ({ ...s, loading: true, error: undefined }));
        try {
            const provider = getProvider();
            const rawAddress = await requestAddress(provider);
            let address: string;
            try {
                address = getAddress(rawAddress); // checksum normalize
            } catch {
                throw new Error('Invalid wallet address returned');
            }

            // detect chain id if available
            let chainId = 1;
            try {
                const chainHex: string = await provider.request({ method: 'eth_chainId' });
                chainId = parseInt(chainHex, 16) || 1;
            } catch {/* ignore and default */ }

            // Get nonce
            const nonceRes = await fetch('/api/auth/nonce');
            const { nonce } = await nonceRes.json();

            const message = new SiweMessage({
                domain: window.location.host,
                address,
                statement: 'Sign in to Dominai',
                uri: window.location.origin,
                version: '1',
                chainId,
                nonce
            });
            const prepared = message.prepareMessage();

            const signature = await personalSign(provider, address, prepared);

            const verifyRes = await fetch('/api/auth/siwe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: prepared, signature })
            });
            if (!verifyRes.ok) throw new Error('SIWE verification failed');

            await refresh();
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : 'Wallet connection failed';
            setState(s => ({ ...s, error: msg }));
        } finally {
            setState(s => ({ ...s, loading: false }));
        }
    }, [refresh]);

    const signOut = useCallback(async () => {
        setState(s => ({ ...s, loading: true }));
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
            await refresh();
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : 'Logout failed';
            setState(s => ({ ...s, error: msg }));
        } finally {
            setState(s => ({ ...s, loading: false }));
        }
    }, [refresh]);

    return { ...state, signIn, signOut };
}
