// Sonidos y música hechos con osciladores: no se descarga nada.
import type { Evento } from '../nucleo/simulacion';

let ctx: AudioContext | null = null;
let salida: GainNode | null = null;
let activo = true;
let paso = 0, siguiente = 0;

/** Los navegadores solo dejan sonar después de un clic o toque. */
export function despertar() {
	try {
		if (!ctx) {
			ctx = new AudioContext();
			salida = ctx.createGain();
			salida.gain.value = activo ? 1 : 0;
			salida.connect(ctx.destination);
			siguiente = ctx.currentTime + 0.1;
		}
		void ctx.resume().catch(() => {});
	} catch {
		ctx = null;
	}
}
export function ponerSonido(si: boolean) {
	activo = si;
	if (salida) salida.gain.value = si ? 1 : 0;
}

function nota(de: number, a: number, dura: number, vol: number, tipo: OscillatorType = 'square', cuando = 0) {
	if (!ctx || !salida) return;
	const o = ctx.createOscillator(), g = ctx.createGain(), t = cuando || ctx.currentTime;
	o.type = tipo;
	o.frequency.setValueAtTime(de, t);
	o.frequency.exponentialRampToValueAtTime(a, t + dura);
	g.gain.setValueAtTime(vol, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
	o.connect(g).connect(salida);
	o.start(t);
	o.stop(t + dura);
}
const tono = (n: number) => 55 * 2 ** (n / 12);

// Una melodía menor por zona; con jefe, el pulso va al doble.
const BAJOS = [[0, 0, 8, 7], [0, 3, -2, -4], [0, 5, 3, -2]];
const ARPEGIOS = [[24, 27, 31, 36, 31, 27], [24, 31, 34, 27, 36, 34], [24, 29, 31, 34, 31, 29]];
/** Se llama en cada cuadro y agenda lo que toca en el próximo instante. */
export function musica(zona: number, jefe: boolean) {
	if (!ctx || !activo || ctx.state !== 'running') return;
	if (siguiente < ctx.currentTime - 0.5) siguiente = ctx.currentTime + 0.05;
	const dura = jefe ? 0.13 : 0.19;
	while (siguiente < ctx.currentTime + 0.15) {
		const bajo = BAJOS[zona][Math.floor(paso / 16) % 4];
		if (paso % 4 === 0) nota(tono(bajo), tono(bajo), dura * 3, 0.05, 'triangle', siguiente);
		if (jefe ? paso % 2 === 0 : paso % 8 === 4) nota(95, 40, 0.09, 0.05, 'square', siguiente);
		const a = ARPEGIOS[zona][paso % 6];
		if (paso % 16 < 11) nota(tono(a + bajo), tono(a + bajo), dura * 1.6, 0.012, 'square', siguiente);
		siguiente += dura;
		paso++;
	}
}

export function sonar(eventos: Evento[], yo: number) {
	if (!ctx || !activo) return;
	const ahora = ctx.currentTime;
	const acorde = (l: number[], cada = 0.07, vol = 0.05) => l.forEach((n, i) => nota(tono(n), tono(n), 0.16, vol, 'square', ahora + i * cada));
	// Cada clase suena una vez por tic aunque el golpe toque a veinte.
	const ya = new Set<string>();
	for (const e of eventos) {
		if ('de' in e && e.de !== yo) continue;
		if ((e.tipo === 'pieza' || e.tipo === 'arma' || e.tipo === 'nivel') && e.h !== yo) continue;
		const k = e.tipo === 'golpe' && e.critico ? 'critico' : e.tipo;
		if (ya.has(k)) continue;
		ya.add(k);
		if (e.tipo === 'tajo') {
			if (e.arma === 'martillo') nota(130, 38, 0.2, 0.1);
			else if (e.arma === 'varita') nota(620, 980, 0.08, 0.03, 'sine');
			else if (e.arma === 'arco') nota(900, 200, 0.09, 0.04, 'triangle');
			else nota(e.arma === 'dagas' ? 760 : 520, 160, 0.07, 0.025, 'triangle');
		} else if (k === 'golpe') nota(210, 70, 0.08, 0.045);
		else if (k === 'critico') nota(420, 60, 0.16, 0.07, 'sawtooth');
		else if (k === 'bloqueo') nota(1400, 1100, 0.06, 0.04);
		else if (k === 'muerte') nota(150, 45, 0.14, 0.045);
		else if (k === 'herida') nota(120, 40, 0.25, 0.11, 'sawtooth');
		else if (k === 'esquive') nota(260, 760, 0.12, 0.04, 'sine');
		else if (k === 'burla') nota(700, 1300, 0.12, 0.05, 'sine');
		else if (k === 'estallido') nota(180, 35, 0.3, 0.08, 'sawtooth');
		else if (e.tipo === 'hechizo') nota({ fuego: 220, hielo: 1200, rayo: 800, sombra: 150, luz: 660 }[e.hechizo.e], { fuego: 90, hielo: 500, rayo: 120, sombra: 60, luz: 1320 }[e.hechizo.e], 0.3, 0.06, e.hechizo.e === 'rayo' ? 'sawtooth' : 'triangle');
		else if (k === 'nivel') acorde([36, 40, 43], 0.06, 0.035);
		else if (e.tipo === 'cae') { if (e.rareza >= 2) acorde([36, 43, 48, 52, 55].slice(0, e.rareza + 1), 0.08, 0.06); }
		else if (k === 'pieza') acorde([31, 38, 43, 50], 0.09);
		else if (k === 'arma') acorde([31, 36], 0.05);
		else if (k === 'ola') nota(98, 82, 0.6, 0.07, 'sawtooth');
		else if (k === 'jefe') nota(60, 38, 1.4, 0.16, 'sawtooth');
		else if (k === 'jefeCae') acorde([24, 31, 36, 40, 43, 48], 0.1, 0.07);
		else if (k === 'fin') acorde([36, 33, 29, 24], 0.18, 0.06);
	}
}
