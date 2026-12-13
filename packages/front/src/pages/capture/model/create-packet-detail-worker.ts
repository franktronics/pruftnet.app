// The worker URL must stay relative: Vite's worker resolver does not support `#front/*` subpath imports.
export function createPacketDetailWorker() {
    return new Worker(new URL('./packet-detail.worker.ts', import.meta.url), { type: 'module' })
}
