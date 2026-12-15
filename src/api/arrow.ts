import { tableFromIPC } from 'apache-arrow';
import type { FramePoint, FrameSeries } from './client';

export function decodeArrowSeries(buf: ArrayBuffer): FrameSeries[] {
    const table = tableFromIPC(new Uint8Array(buf));

    const wellIdCol   = table.getChild('well_id')!;
    const wellNameCol = table.getChild('well_name')!;
    const metricCol   = table.getChild('metric')!;
    const unitCol     = table.getChild('unit')!;
    const tsCol       = table.getChild('ts')!;
    const valueCol    = table.getChild('value')!;

    const grouped = new Map<string, FrameSeries>();

    for (let i = 0; i < table.numRows; i++) {
        const wellId   = String(wellIdCol.get(i));
        const wellName = String(wellNameCol.get(i));
        const metric   = String(metricCol.get(i));
        const unit     = String(unitCol.get(i));
        const key = `${wellId}|${metric}`;

        let series = grouped.get(key);
        if (!series) {
            series = { wellId, wellName, metric, unit, points: [] };
            grouped.set(key, series);
        }

        const point: FramePoint = {
            ts: Number(tsCol.get(i)),
            value: Number(valueCol.get(i)),
        };
        series.points.push(point);
    }

    const result = Array.from(grouped.values());
    for (const s of result) {
        s.points.sort((a, b) => a.ts - b.ts);
    }
    return result;
}