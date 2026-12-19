import type { WellConfig } from '../catalog/types';
import type { WellState, PhysicsModel } from './PhysicsModel';

export interface Narrative {
    state: 'ok' | 'warning' | 'failed' | 'fixed' | 'info';
    title: string;
    text: string;
}

export function narrateWell(
    well: WellConfig,
    state: WellState,
    physics: PhysicsModel,
): Narrative {
    if (state.down) {
        return {
            state: 'failed',
            title: `${well.name} · cerrado`,
            text: 'La bomba falló y el pozo está fuera de línea. El fluido dejó de producir; se requiere intervención con taladro.',
        };
    }

    if (well.anomaly) {
        if (physics.isOptimised() && state.vib < 0.25) {
            return {
                state: 'fixed',
                title: `${well.name} · optimizado`,
                text: `Frecuencia del VSD reducida y cambio de cojinete agendado. Vibración en ${state.vib.toFixed(2)} in/s. Falla evitada.`,
            };
        }
        if (state.vib > 0.16) {
            const yrs = state.yearsToFailure?.toFixed(1) ?? '?';
            return {
                state: 'warning',
                title: `${well.name} · falla predicha`,
                text: `Vibración ${state.vib.toFixed(2)} in/s y motor a ${Math.round(state.motorTempC)}°C. Falla de cojinete en ≈ ${yrs} años. Aplica la optimización para frenar el desgaste.`,
            };
        }
    }

    if (state.wc > 0.70) {
        return {
            state: 'warning',
            title: `${well.name} · water cut alto`,
            text: `Water cut ${Math.round(state.wc * 100)}%. El frente de agua llegó al pozo. Considerar re-optimización o cierre.`,
        };
    }

    return {
        state: 'ok',
        title: `${well.name} · normal`,
        text: `Produciendo ${Math.round(state.oil).toLocaleString('en-US')} bbl/d con ${Math.round(state.wc * 100)}% de agua.`,
    };
}

export function narrateField(
    wells: WellConfig[],
    physics: PhysicsModel,
    year: number,
): Narrative {
    const failed: string[] = [];
    const warnings: string[] = [];

    for (const w of wells) {
        if (w.lift_type === 'water_injector') continue;
        const s = physics.wellState(w, year);
        if (s.down) failed.push(w.name);
        else if ((w.anomaly && s.vib > 0.16 && !physics.isOptimised()) || s.wc > 0.70) {
            warnings.push(w.name);
        }
    }

    if (failed.length) {
        return {
            state: 'failed',
            title: `Campo · ${failed.length} pozo(s) caído(s)`,
            text: `${failed.join(', ')} fuera de línea. Aplica la optimización para recuperar producción.`,
        };
    }
    if (physics.isOptimised()) {
        return {
            state: 'fixed',
            title: 'Campo · optimización activa',
            text: 'Chokes rebalanceados hacia pozos de bajo water cut, frecuencia del VSD reducida. El aceite del campo está por encima del caso base.',
        };
    }
    if (warnings.length) {
        return {
            state: 'warning',
            title: `Campo · ${warnings.length} pozo(s) requieren atención`,
            text: `${warnings.join(', ')} con señales de alerta. Click en el pozo o aplica la optimización.`,
        };
    }
    return {
        state: 'ok',
        title: 'Campo · operación normal',
        text: `${wells.filter((w) => w.lift_type !== 'water_injector').length} pozos productores + 1 inyector. Sin alertas.`,
    };
}