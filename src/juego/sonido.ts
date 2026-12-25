// Sonidos cortos hechos con osciladores: no se descarga nada.
import type { Evento } from '../nucleo/simulacion';

let ctx: AudioContext | null = null;
let activo = true;

/** Los navegadores solo dejan sonar después de un clic o toque. */
export function despertar() {
	try {
		ctx ??= new AudioContext();
		void ctx.resume().catch(() => {});
	} catch {
		ctx = null;
	}
}
export const alternar = () => (activo = !activo);

function nota(de: number, a: number, dura: number, vol: number, tipo: OscillatorType = 'square', espera = 0) {
	if (!ctx) return;
	const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + espera;
	o.type = tipo;
	o.frequency.setValueAtTime(de, t);
	o.frequency.exponentialRampToValueAtTime(a, t + dura);
	g.gain.setValueAtTime(vol, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
	o.connect(g).connect(ctx.destination);
	o.start(t);
	o.stop(t + dura);
}

export function sonar(eventos: Evento[]) {
	if (!ctx || !activo) return;
	// Cada clase suena una vez por tic aunque el tajo toque a veinte.
	const ya = new Set<string>();
	for (const e of eventos) {
		const clave = e.tipo === 'golpe' && e.critico ? 'critico' : e.tipo;
		if (ya.has(clave)) continue;
		ya.add(clave);
		if (clave === 'tajo') nota(520, 160, 0.07, 0.025, 'triangle');
		else if (clave === 'golpe') nota(210, 70, 0.08, 0.05);
		else if (clave === 'critico') nota(420, 60, 0.16, 0.08, 'sawtooth');
		else if (clave === 'muerte') nota(150, 45, 0.14, 0.05);
		else if (clave === 'herida') nota(120, 40, 0.25, 0.11, 'sawtooth');
		else if (clave === 'esquive') nota(260, 760, 0.12, 0.04, 'sine');
		else if (clave === 'burla') nota(700, 1300, 0.12, 0.05, 'sine');
		else if (clave === 'nivel') [440, 554, 659].forEach((f, i) => nota(f, f, 0.12, 0.05, 'square', i * 0.07));
		else if (clave === 'ola') nota(98, 82, 0.6, 0.08, 'sawtooth');
	}
}
