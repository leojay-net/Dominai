// Central runtime mode utilities
// DEMO_MODE=1 enables deterministic mock data across services.

export type RuntimeMode = 'demo' | 'live';

export function isDemo(): boolean {
    return process.env.DEMO_MODE === '1';
}

export function currentMode(): RuntimeMode {
    return isDemo() ? 'demo' : 'live';
}

// Deterministic pseudo-random number from string seed
export function seededNumber(seed: string, min = 0, max = 100): number {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = Math.imul(31, h) + seed.charCodeAt(i) | 0;
    const normalized = (h >>> 0) / 0xffffffff; // 0..1
    return +(min + (max - min) * normalized).toFixed(2);
}

export function seededPick<T>(seed: string, arr: T[], count = 3): T[] {
    if (arr.length === 0) return [];
    const picked: T[] = [];
    let localSeed = seed;
    for (let i = 0; i < count && i < arr.length; i++) {
        const idx = Math.floor(seededNumber(localSeed, 0, arr.length - 1));
        picked.push(arr[idx]);
        localSeed = localSeed + i.toString();
    }
    return Array.from(new Set(picked));
}
