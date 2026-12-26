// Sonidos y música hechos con osciladores: no se descarga nada.
import type { Evento } from '../nucleo/simulacion';

let ctx: AudioContext | null = null;
let efectos: GainNode | null = null;
let fondo: GainNode | null = null;
const volumen = { efectos: 0.8, musica: 0.6 };
let paso = 0, siguiente = 0;

/** Los navegadores solo dejan sonar después de un clic o toque. */
export function despertar() {
	try {
		if (!ctx) {
			ctx = new AudioContext();
			efectos = ctx.createGain();
			fondo = ctx.createGain();
			efectos.connect(ctx.destination);
			fondo.connect(ctx.destination);
			ponerVolumen(volumen.efectos, volumen.musica);
			siguiente = ctx.currentTime + 0.1;
		}
		void ctx.resume().catch(() => {});
	} catch {
		ctx = null;
	}
}
export function ponerVolumen(e: number, m: number) {
	volumen.efectos = e;
	volumen.musica = m;
	if (efectos) efectos.gain.value = e * 1.25;
	if (fondo) fondo.gain.value = m * 1.6;
}

function nota(de: number, a: number, dura: number, vol: number, tipo: OscillatorType = 'square', cuando = 0, destino = efectos) {
	if (!ctx || !destino) return;
	const o = ctx.createOscillator(), g = ctx.createGain(), t = cuando || ctx.currentTime;
	o.type = tipo;
	o.frequency.setValueAtTime(de, t);
	o.frequency.exponentialRampToValueAtTime(a, t + dura);
	g.gain.setValueAtTime(vol, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
	o.connect(g).connect(destino);
	o.start(t);
	o.stop(t + dura);
}
const tono = (n: number) => 55 * 2 ** (n / 12);

// Una melodía menor por zona; con jefe, el pulso va al doble.
const BAJOS = [[0, 0, 8, 7], [0, 3, -2, -4], [0, 5, 3, -2], [0, -5, 1, -4], [0, 1, -4, -1], [0, 7, 5, 10]];
const ARPEGIOS = [[24, 27, 31, 36, 31, 27], [24, 31, 34, 27, 36, 34], [24, 29, 31, 34, 31, 29], [24, 25, 31, 36, 32, 25], [24, 27, 30, 33, 30, 27], [24, 31, 36, 38, 36, 31]];
/** Se llama en cada cuadro y agenda lo que toca en el próximo instante. */
export function musica(zona: number, jefe: boolean) {
	if (!ctx || !volumen.musica || ctx.state !== 'running') return;
	if (siguiente < ctx.currentTime - 0.5) siguiente = ctx.currentTime + 0.05;
	const dura = jefe ? 0.13 : 0.19;
	while (siguiente < ctx.currentTime + 0.15) {
		const bajo = BAJOS[zona][Math.floor(paso / 16) % 4];
		if (paso % 4 === 0) nota(tono(bajo), tono(bajo), dura * 3, 0.05, 'triangle', siguiente, fondo);
		if (jefe ? paso % 2 === 0 : paso % 8 === 4) nota(95, 40, 0.09, 0.05, 'square', siguiente, fondo);
		const a = ARPEGIOS[zona][paso % 6];
		if (paso % 16 < 11) nota(tono(a + bajo), tono(a + bajo), dura * 1.6, 0.012, 'square', siguiente, fondo);
		siguiente += dura;
		paso++;
	}
}

/** Un logro: cuatro notas que suben y una que se queda. */
export function fanfarria() {
	if (!ctx || !volumen.efectos) return;
	const t = ctx.currentTime;
	[0, 4, 7, 12].forEach((n, i) => nota(tono(n), tono(n), i === 3 ? 0.5 : 0.14, 0.07, 'square', t + i * 0.09));
	nota(tono(16), tono(16), 0.5, 0.04, 'triangle', t + 0.27);
}
export function sonar(eventos: Evento[], yo: number) {
	if (!ctx || !volumen.efectos) return;
	const ahora = ctx.currentTime;
	const acorde = (l: number[], cada = 0.07, vol = 0.05) => l.forEach((n, i) => nota(tono(n), tono(n), 0.16, vol, 'square', ahora + i * cada));
	// Cada clase suena una vez por tic aunque el golpe toque a veinte.
	const ya = new Set<string>();
	for (const e of eventos) {
		if ('de' in e && e.de !== yo) continue;
		if ((e.tipo === 'pieza' || e.tipo === 'arma' || e.tipo === 'hito' || e.tipo === 'marca' || e.tipo === 'material' || e.tipo === 'hecho' || e.tipo === 'cargado') && e.h !== yo) continue;
		const k = e.tipo === 'golpe' && e.critico ? 'critico' : e.tipo;
		if (ya.has(k)) continue;
		ya.add(k);
		if (e.tipo === 'tajo') {
			// La cadena sube de tono: se oye que viene el tercero.
			const sube = { uno: 1, dos: 1.12, tres: 1.3, carga: 0.7, remate: 1.5 }[e.golpe];
			const largo = e.golpe === 'carga' || e.golpe === 'remate' ? 2.2 : e.golpe === 'tres' ? 1.5 : 1;
			if (e.arma === 'campana') { nota(660 * sube, 650 * sube, 0.5, 0.05, 'sine'); nota(990 * sube, 985 * sube, 0.35, 0.03, 'sine'); }
			else if (e.arma === 'martillo') { nota(150 * sube, 38, 0.2 * largo, 0.1); nota(70, 30, 0.25 * largo, 0.08, 'sawtooth'); }
			else if (e.arma === 'varita') nota(620 * sube, 980 * sube, 0.08 * largo, 0.035, 'sine');
			else if (e.arma === 'arco') nota(900 * sube, 180, 0.09 * largo, 0.045, 'triangle');
			else if (e.arma === 'lanza') nota(380 * sube, 900 * sube, 0.07 * largo, 0.03, 'triangle');
			else nota((e.arma === 'dagas' ? 820 : 520) * sube, 160, 0.07 * largo, 0.03, 'triangle');
			if (largo > 2) nota(90, 34, 0.32, 0.1, 'sawtooth');
		} else if (e.tipo === 'golpe' && !e.critico) {
			const base = { espada: 230, varita: 420, lanza: 300, martillo: 110, dagas: 340, arco: 270, guadana: 190, punos: 150, campana: 520 }[e.arma ?? 'espada'];
			nota(base, base / 3, e.impacto ? 0.14 : 0.07, e.impacto === 2 ? 0.1 : 0.045);
		}
		else if (k === 'critico') nota(420, 60, 0.16, 0.07, 'sawtooth');
		else if (k === 'bloqueo') nota(1400, 1100, 0.06, 0.04);
		else if (k === 'muerte') nota(150, 45, 0.14, 0.045);
		else if (k === 'herida') nota(120, 40, 0.25, 0.11, 'sawtooth');
		else if (k === 'esquive') nota(260, 760, 0.12, 0.04, 'sine');
		else if (k === 'burla') { nota(1400, 240, 0.5, 0.06, 'sine'); acorde([43, 50], 0.05, 0.04); }
		else if (k === 'choque') nota(170, 50, 0.12, 0.09);
		else if (k === 'cargado') acorde([48, 55], 0.05, 0.04);
		else if (k === 'quiebre') { nota(300, 30, 0.6, 0.14, 'sawtooth'); acorde([36, 43, 48], 0.06, 0.06); }
		else if (k === 'estallido') nota(180, 35, 0.3, 0.08, 'sawtooth');
		else if (e.tipo === 'hechizo') nota({ fuego: 220, hielo: 1200, rayo: 800, sombra: 150, luz: 660, agua: 340, viento: 500, piedra: 110, niebla: 260 }[e.hechizo.e], { fuego: 90, hielo: 500, rayo: 120, sombra: 60, luz: 1320, agua: 170, viento: 900, piedra: 40, niebla: 200 }[e.hechizo.e], 0.3, 0.06, e.hechizo.e === 'rayo' ? 'sawtooth' : 'triangle');
		else if (k === 'marca') acorde([36, 40, 43, 48], 0.08, 0.06);
		else if (k === 'hito') acorde([36, 40, 43], 0.06, 0.035);
		else if (k === 'reaccion') { nota(220, 880, 0.18, 0.08, 'sawtooth'); acorde([43, 50, 55], 0.05, 0.05); }
		else if (k === 'pica') nota(520, 210, 0.07, 0.06);
		else if (k === 'material') nota(780, 1180, 0.06, 0.02, 'sine');
		else if (k === 'hecho') { nota(1500, 900, 0.08, 0.05); acorde([36, 43, 48], 0.08, 0.05); }
		else if (k === 'pacto') { nota(90, 45, 0.9, 0.1, 'sawtooth'); acorde([33, 40, 45], 0.12, 0.05); }
		else if (e.tipo === 'piso') acorde(e.bien ? [36, 43, 48, 55] : [36, 33, 29], 0.1, 0.06);
		else if (k === 'amanece') acorde([24, 31, 36, 40, 43, 48, 52, 55], 0.16, 0.08);
		else if (k === 'robo') { nota(900, 300, 0.2, 0.07); nota(1300, 1500, 0.1, 0.04, 'sine'); }
		else if (k === 'encuentro') acorde([38, 45, 44], 0.1, 0.05);
		else if (k === 'rafaga') nota(300, 900, 0.8, 0.03, 'sine');
		else if (k === 'portal') { nota(120, 480, 0.9, 0.05, 'sine'); acorde([40, 47, 52], 0.12, 0.04); }
		else if (k === 'llega') acorde([31, 36, 40, 43], 0.12, 0.045);
		else if (e.tipo === 'cae') { if (e.rareza >= 2) acorde([36, 43, 48, 52, 55].slice(0, e.rareza + 1), 0.08, 0.06); }
		else if (k === 'pieza') acorde([31, 38, 43, 50], 0.09);
		else if (k === 'arma') acorde([31, 36], 0.05);
		else if (k === 'ola') nota(98, 82, 0.6, 0.07, 'sawtooth');
		else if (k === 'jefe') nota(60, 38, 1.4, 0.16, 'sawtooth');
		else if (k === 'jefeCae') acorde([24, 31, 36, 40, 43, 48], 0.1, 0.07);
		else if (k === 'fin') acorde([36, 33, 29, 24], 0.18, 0.06);
	}
}
