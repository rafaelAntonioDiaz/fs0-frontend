import type { FrameSeries } from './api/client';

declare global {
    interface Window {
        __fs0_decodeArrow?: (buf: ArrayBuffer) => Promise<FrameSeries[]>;
    }
}

export function installE2EHooks(): void {
    window.__fs0_decodeArrow = async (buf: ArrayBuffer) => {
        const { decodeArrowSeries } = await import('./api/arrow');
        return decodeArrowSeries(buf);
    };
}