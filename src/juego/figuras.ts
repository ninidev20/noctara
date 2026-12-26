// Los personajes son los dibujos de Arais, píxel por píxel. Aquí se mueven como títeres: las patas se
// separan, y lo demás (rizos, colas, alas) se desplaza por filas y columnas sin perder ni un color.
import type { Especie, Personaje } from '../nucleo/datos';
import { LAMINAS, type Lamina as Primera } from './laminas';
import type { LAMINAS2 } from './laminas2';
import { aliviar, almacen, apartar, type Recorte } from './sprites';

/** Píxeles finos por unidad del mundo. */
export const FINO = 2;

export interface Pose {
	/** Ciclo de 0 a 1. */
	t: number;
	anda: boolean;
	/** Ataque o aviso, de 0 a 1. */
	a: number;
	ojos: boolean;
}
export type Lamina = Primera | keyof typeof LAMINAS2;
type Hoja = readonly [string, number, string];
/**
 * La segunda entrega se descarga cuando el juego ya se puede usar. Entrar a una partida la espera;
 * mientras no esté, `hay` dice que no y nadie la dibuja.
 */
let segunda: Record<string, Hoja> | null = null;
export const arteListo = import('./laminas2').then((m) => { segunda = m.LAMINAS2; }, () => {});
export const hay = (n: string) => n in LAMINAS || !!segunda;
type Forma = `${'humano' | 'elfo' | 'brotal' | 'nacaro'}${2 | 3}`;
export type Cual = Especie | Personaje | Forma;
/** Las cuatro primeras razas cambian de aspecto con la «???»; las demás, solo de halo. */
export const figuraDe = (raza: Personaje, forma: number): Cual => { const k = `${raza}${forma + 1}`; return forma && k in TITERES ? (k as Forma) : raza; };
interface Par { readonly 0: Recorte; readonly 1: Recorte }
export interface Lienzos { normal: Par; blanco: Par }

type Caja = readonly [x0: number, y0: number, x1: number, y1: number];
interface Pata { caja: Caja; /** Desfase en el paso, de 0 a 1. */ fase: number }
interface Titere {
	/** Columna del dibujo que cae sobre la posición del personaje. */
	centro: number;
	patas?: Pata[];
	/** Largo y alto del paso. */
	zancada?: number;
	ojos?: Caja;
	/** Cuánto se corre cada punto, según la pose. `s` y `c` son el seno y coseno del ciclo. */
	mueve?: (x: number, y: number, q: Pose, s: number, c: number) => readonly [number, number];
	/** Se balancea menos o nada al estar quieto. */
	respira?: number;
}
const TAU = Math.PI * 2;
/** De 0 a 1 entre dos valores. */
const entre = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
/** Inclina todo hacia adelante, más mientras más alto. */
const inclina = (y: number, alto: number, cuanto: number) => cuanto * (1 - y / alto);

const heroe = (centro: number, cadera: number, corte: number, ojos: Caja, izq: number, der: number, mueve?: Titere['mueve']): Titere => ({
	centro, ojos, zancada: 4,
	patas: [{ caja: [izq, cadera, corte, 99], fase: 0 }, { caja: [corte, cadera, der, 99], fase: 0.5 }],
	mueve: (x, y, q, s, c) => {
		const [dx, dy] = mueve?.(x, y, q, s, c) ?? [0, 0];
		return [dx + inclina(y, 44, q.a * 3 + (q.anda ? 1.4 : 0)), dy];
	}
});

const TITERES: Record<Cual, Titere> = {
	// El mechón y la mochila van con retraso.
	humano: heroe(15, 39, 14, [16, 15, 25, 19], 7, 22, (x, y, _q, s, c) => [y < 6 ? s * 1.2 : 0, x < 8 && y > 20 ? c * 0.8 : 0]),
	elfo: heroe(19, 34, 18, [20, 10, 29, 15], 12, 25, (x, _y, _q, s, c) => [0, x < 9 ? s * (9 - x) * 0.18 : x < 13 ? c * 0.6 : 0]),
	brotal: heroe(17, 41, 15, [17, 19, 28, 23], 8, 25, (x, y, q, s) => [y < 13 ? s * 0.8 : 0, y < 13 ? Math.abs(x - 18) * (s * 0.09 - q.a * 0.08) : 0]),
	nacaro: heroe(24, 38, 23, [22, 12, 36, 16], 15, 31, (x, y, _q, s, c) => [x < 17 && y < 19 ? s * 0.8 : 0, x < 16 && y < 19 ? c * (16 - x) * 0.09 : x < 14 && y > 23 ? s * (14 - x) * 0.16 : 0]),

	murmullo: { centro: 24, zancada: 3, patas: [{ caja: [17, 30, 24, 99], fase: 0 }, { caja: [24, 30, 34, 99], fase: 0.5 }], ojos: [19, 17, 37, 23],
		mueve: (x, y, q, s) => { const w = entre(24 - x, 0, 10) * entre(24 - y, 0, 8); return [inclina(y, 32, q.a * 4) * (1 - w) - w * q.a, w * (s * entre(20 - x, 0, 20) * 2.4 - q.a * 2) + q.a * 1.6 * (1 - w) * (1 - y / 32)]; } },
	zarpa: { centro: 25, zancada: 7, patas: [{ caja: [4, 23, 11, 99], fase: 0 }, { caja: [11, 23, 19, 99], fase: 0.35 }, { caja: [25, 21, 34, 99], fase: 0.55 }, { caja: [38, 21, 50, 99], fase: 0.85 }], ojos: [29, 11, 42, 17],
		mueve: (x, y, q, s, c) => [q.a * 3 * entre(x, 8, 36), (x < 9 ? c * (9 - x) * 0.2 : 0) + (q.anda ? s * 1.4 * (x / 48 - 0.5) : 0) + (y < 11 && x > 12 && x < 36 ? Math.round(Math.sin(x * 0.7 + s * 3) * 0.6) : 0) + q.a * 2.4 * entre(x, 12, 30)] },
	escupidor: { centro: 17, zancada: 3, patas: [{ caja: [6, 31, 15, 99], fase: 0 }, { caja: [15, 31, 28, 99], fase: 0.5 }], ojos: [14, 19, 29, 24],
		mueve: (x, y, q, s) => { const w = entre(x, 14, 30) * entre(22 - y, 0, 8), h = entre(20 - x, 0, 6) * entre(9 - y, 0, 4); return [inclina(y, 34, q.a * -3) - w * q.a * 2 + h * s * 0.9, w * (s * 0.6 - q.a * 3) + q.a * 1.6 * (1 - w) * (1 - y / 34)]; } },
	saltarin: { centro: 29, zancada: 3, ojos: [22, 14, 36, 21],
		mueve: (x, y, q, s, c) => { const baja = q.a * 6 * (1 - y / 31); return y < 9 && x > 30 ? [c, baja + s * 0.6] : [0, baja + (q.anda ? Math.abs(s) * -1.4 * (1 - y / 31) : 0)]; } },
	mole: { centro: 33, zancada: 4, patas: [{ caja: [0, 43, 15, 99], fase: 0.5 }], ojos: [36, 22, 58, 26],
		mueve: (x, y, q, s) => [inclina(y, 48, q.a * 5 + (q.anda ? s * 1.2 : 0)), x > 14 && y > 26 ? (q.anda ? Math.max(0, x < 42 ? s : -s) * -3 : 0) - q.a * 7 * entre(y, 26, 32) : q.a * -1.5 * (1 - y / 48)] },
	hinchado: { centro: 17, zancada: 3, patas: [{ caja: [5, 40, 17, 99], fase: 0 }, { caja: [17, 40, 30, 99], fase: 0.5 }], ojos: [12, 10, 26, 15],
		mueve: (x, y, _q, s, c) => y < 9 ? [c, 0] : [0, y < 18 ? s * 0.7 : 0] },
	escudero: { centro: 14, zancada: 3, patas: [{ caja: [0, 34, 9, 99], fase: 0 }],
		mueve: (x, y, q, s) => { const w = entre(x, 8, 20); return [q.a * 4 * w + (y < 9 ? s * 0.6 * (1 - w) : 0), w * (s * 0.7 - q.a * 1.6)]; } },
	polilla: { centro: 27, ojos: [23, 13, 35, 17],
		mueve: (x, _y, q, s) => { const f = s * 0.55 - q.a * 0.35; return x < 20 ? [(20 - x) * Math.abs(f) * 0.22, (20 - x) * f * 0.8] : x > 35 ? [(35 - x) * Math.abs(f) * 0.22, (x - 35) * f * 0.8] : [0, s * -1.2]; } },
	llamador: { centro: 14, zancada: 3, patas: [{ caja: [5, 38, 14, 99], fase: 0 }, { caja: [14, 38, 23, 99], fase: 0.5 }], ojos: [11, 20, 23, 25],
		mueve: (x, y, q, s, c) => { const w = entre(x, 15, 34) * entre(y, 14, 22), h = entre(11 - y, 0, 8); return [inclina(y, 42, q.a * -2) * (1 - w) + h * c, h * s * 0.6 - w * q.a * 4]; } },
	sombra: { centro: 32, ojos: [29, 13, 44, 19],
		mueve: (x, y, q) => { const k = entre(26 - x, 0, 26), w = entre(x, 22, 34) * entre(y, 20, 32); return [q.a * 3 * entre(x, 14, 40), Math.sin(q.t * TAU + x * 0.35) * k * 3 - w * q.a * 3]; } },

	rey: { centro: 45, zancada: 4, patas: [{ caja: [30, 87, 45, 99], fase: 0 }, { caja: [45, 87, 64, 99], fase: 0.5 }], ojos: [40, 28, 74, 47],
		mueve: (x, y, q, s, c) => {
			const cuernos = entre(46 - x, 0, 40) * entre(44 - y, 0, 14), capa = entre(30 - x, 0, 28) * entre(y, 58, 74);
			const brazo = entre(y, 50, 64) * entre(90 - y, 0, 10) * Math.max(entre(x, 64, 80), entre(x, 28, 38) * entre(56 - x, 0, 8));
			return [inclina(y, 92, q.a * 6) + cuernos * c * 1.4 + capa * s * 2.4, cuernos * s * 3 - brazo * q.a * 5 + entre(70 - y, 0, 30) * (s * 0.9 - q.a * 3)];
		} },
	madre: { centro: 55, zancada: 6, patas: [{ caja: [0, 74, 27, 99], fase: 0 }, { caja: [29, 74, 50, 99], fase: 0.5 }, { caja: [52, 76, 77, 99], fase: 0.6 }, { caja: [77, 72, 110, 99], fase: 0.1 }], ojos: [68, 53, 96, 66],
		mueve: (x, y, q, s, c) => {
			const cola = entre(62 - x, 0, 12) * entre(50 - y, 0, 50);
			return [cola * c * 4 + q.a * 6 * entre(x, 20, 70), cola * s * 2 + q.a * 6 * entre(x, 30, 64) * (1 - y / 88) + (y > 24 && y < 56 && x > 40 && x < 72 ? Math.round(Math.sin(y * 0.4 + q.t * TAU) * 0.7) : 0)];
		} },
	farero: { centro: 50, ojos: [38, 22, 58, 30],
		mueve: (x, y, q, s, c) => {
			const brazo = entre(x, 58, 92) * entre(y, 26, 40) * entre(72 - y, 0, 14);
			const barba = entre(x, 30, 38) * entre(70 - x, 0, 8) * entre(y, 34, 64) * entre(76 - y, 0, 10), farol = entre(x, 14, 20) * entre(42 - x, 0, 6) * entre(y, 60, 84) * entre(94 - y, 0, 6);
			return [inclina(y, 106, q.a * 4) + Math.sin(q.t * TAU + y * 0.22) * barba * 2.4 + farol * c * 1.7 + (y > 92 ? Math.sin(q.t * TAU + x * 0.2) * 0.8 : 0), brazo * (s * 0.7 - q.a * 8) + entre(90 - y, 0, 40) * s * 0.8];
		} },

	// ── Segunda entrega ──
	rata: heroe(16, 35, 16, [14, 8, 24, 15], 9, 24, (x, y, _q, s, c) => [0, x < 9 && y > 30 ? s * (9 - x) * 0.3 : y < 9 && (x < 9 || x > 20) ? c * 0.7 : 0]),
	petreo: heroe(22, 44, 23, [16, 11, 34, 17], 7, 38, (x, y, q, s) => [x < 14 && y > 26 ? s * 0.8 : 0, x > 34 && y > 26 ? -s * 0.9 - q.a * 3 : y < 8 ? s * 0.6 : 0]),
	ave: heroe(20, 36, 19, [19, 9, 26, 16], 12, 28, (x, y, q, s, c) => [y < 16 && x < 18 ? s * 0.8 : 0, x < 16 && y > 17 && y < 30 ? (s * 1.4 - q.a * 3) * entre(16 - x, 0, 10) : x < 11 && y > 29 ? c : 0]),
	humo: { centro: 15, ojos: [14, 13, 26, 20], mueve: (x, y, q, s, c) => [Math.sin(q.t * TAU + y * 0.28) * entre(y, 26, 46) * 2.6 + inclina(y, 46, q.a * 3 + (q.anda ? 2 : 0)) + (y < 8 ? c * 0.8 : 0), s * 1.2 - 1] },
	humano2: heroe(15, 40, 13, [13, 14, 25, 20], 5, 22, (x, y, _q, s, c) => [y < 6 ? s * 1.2 : 0, x < 8 && y > 20 ? c * 0.8 : 0]),
	elfo2: heroe(17, 36, 17, [18, 9, 28, 16], 9, 25, (x, _y, _q, s) => [0, x < 9 ? s * (9 - x) * 0.18 : 0]),
	brotal2: heroe(15, 41, 16, [14, 17, 26, 24], 7, 25, (x, y, q, s) => [y < 12 ? s * 0.8 : 0, y < 12 ? Math.abs(x - 16) * (s * 0.09 - q.a * 0.08) : 0]),
	nacaro2: heroe(22, 38, 21, [18, 10, 34, 17], 14, 31, (x, y, _q, s, c) => [x < 15 && y < 19 ? s * 0.8 : 0, x < 14 && y < 19 ? c * (14 - x) * 0.09 : x < 13 && y > 23 ? s * (13 - x) * 0.16 : 0]),
	humano3: heroe(16, 42, 15, [14, 14, 26, 20], 7, 24, (x, y, _q, s, c) => [y < 6 ? s * 1.2 : y > 24 && y < 42 ? s * entre(y, 24, 42) * (x < 15 ? 1.6 : -1.2) : 0, x < 9 && y > 20 && y < 26 ? c * 0.8 : 0]),
	elfo3: heroe(17, 37, 17, [19, 9, 28, 16], 10, 24, (x, y, _q, s) => [y > 20 && y < 37 ? s * entre(y, 20, 37) * (x < 16 ? 1.6 : -1.2) : 0, x < 9 && y < 16 ? s * (9 - x) * 0.18 : 0]),
	brotal3: heroe(16, 42, 16, [15, 17, 27, 24], 9, 24, (x, y, q, s) => [y < 12 ? s * 0.8 : y > 26 && y < 42 ? s * entre(y, 26, 42) * (x < 16 ? 1.5 : -1.2) : 0, y < 12 ? Math.abs(x - 17) * (s * 0.09 - q.a * 0.08) : 0]),
	nacaro3: heroe(23, 39, 23, [20, 10, 34, 17], 16, 31, (x, y, _q, s, c) => [x < 16 && y < 19 ? s * 0.8 : 0, x < 15 && y < 19 ? c * (15 - x) * 0.09 : x < 11 && y > 23 ? s * (11 - x) * 0.18 : 0]),

	topo: { centro: 27, zancada: 5, patas: [{ caja: [19, 26, 33, 99], fase: 0 }, { caja: [39, 24, 55, 99], fase: 0.5 }], ojos: [28, 13, 42, 24], mueve: (x, y, q, s) => [q.a * 3 * entre(x, 10, 40), (q.anda ? s * 1.2 * (x / 54 - 0.5) : 0) + q.a * -4 * entre(x, 20, 44) * entre(34 - y, 0, 20)] },
	bostezo: { centro: 22, zancada: 3, patas: [{ caja: [4, 37, 16, 99], fase: 0 }, { caja: [16, 38, 26, 99], fase: 0.5 }], ojos: [12, 27, 24, 34], mueve: (x, y, q, s, c) => { const w = entre(x, 22, 32); return [w * q.a * 4 + (y < 11 ? c * entre(11 - y, 0, 8) * 1.4 : 0), w * (y - 24) * -(q.a * 0.14 + s * 0.02)]; } },
	tejedor: { centro: 25, zancada: 4, patas: [{ caja: [0, 26, 7, 99], fase: 0 }, { caja: [7, 28, 14, 99], fase: 0.5 }, { caja: [15, 29, 24, 99], fase: 0.2 }, { caja: [38, 27, 44, 99], fase: 0.7 }, { caja: [44, 24, 52, 99], fase: 0.35 }], ojos: [26, 17, 40, 25], mueve: (x, y, q, s) => [y < 13 && x > 34 ? s * 1.2 : 0, (x < 30 && y < 20 ? s * 0.8 : 0) + q.a * 3 * entre(30 - y, 0, 20)] },
	copion: { centro: 26, zancada: 3, patas: [{ caja: [8, 37, 18, 99], fase: 0 }, { caja: [18, 37, 27, 99], fase: 0.5 }, { caja: [27, 37, 40, 99], fase: 0 }], ojos: [22, 19, 38, 29], mueve: (x, y, q, s, c) => { const e = entre(x, 14, 24); return [inclina(y, 41, q.a * 5) * e + (x < 13 ? c * 0.8 : 0), e * s * 0.7 + (x < 13 ? s * (13 - x) * 0.18 : 0)]; } },
	racimo: { centro: 20, zancada: 3, patas: [{ caja: [3, 38, 12, 99], fase: 0 }, { caja: [12, 38, 20, 99], fase: 0.5 }, { caja: [20, 38, 29, 99], fase: 0 }, { caja: [29, 38, 40, 99], fase: 0.5 }], ojos: [9, 15, 38, 35], mueve: (x, y, q, s, c) => { const alto = entre(26 - y, 0, 6); return [alto * (c * 1 + q.a * 3), alto * s * 1 + (1 - alto) * (x < 20 ? s : -s) * 0.8]; } },
	campanero: { centro: 30, zancada: 3, patas: [{ caja: [16, 37, 26, 99], fase: 0 }, { caja: [26, 37, 40, 99], fase: 0.5 }], ojos: [26, 26, 41, 35], mueve: (x, y, q, s, c) => [inclina(y, 40, Math.sin(q.t * TAU * 2) * q.a * 5 + c * 1.2) + (x < 18 ? c * entre(18 - x, 0, 18) * 1.4 : 0), x < 20 && y < 28 ? s * entre(20 - x, 0, 20) * 2.6 : 0] },
	ladron: { centro: 24, zancada: 6, patas: [{ caja: [8, 31, 16, 99], fase: 0 }, { caja: [16, 31, 24, 99], fase: 0.5 }, { caja: [25, 30, 33, 99], fase: 0.2 }, { caja: [36, 29, 47, 99], fase: 0.7 }], ojos: [28, 18, 43, 27], mueve: (x, _y, q, s, c) => { const saco = entre(22 - x, 0, 12); return [q.a * 4 * entre(x, 14, 34) + saco * c, saco * s * 1.4]; } },
	cangrejo: { centro: 25, zancada: 4, patas: [{ caja: [0, 26, 7, 99], fase: 0 }, { caja: [7, 27, 14, 99], fase: 0.5 }, { caja: [35, 27, 43, 99], fase: 0 }, { caja: [43, 26, 52, 99], fase: 0.5 }], ojos: [22, 24, 36, 32], mueve: (x, y, q, s, c) => { const izq = entre(18 - x, 0, 10) * entre(24 - y, 0, 8), der = entre(x, 33, 42) * entre(24 - y, 0, 8); return [izq * q.a * 6 - der * q.a * 6, izq * (s * 1.4 - q.a * 3) + der * (c * 1.4 - q.a * 3)]; } },
	medusa: { centro: 20, ojos: [17, 18, 32, 24], mueve: (x, y, q, s) => [Math.sin(q.t * TAU + y * 0.3) * entre(y, 24, 42) * 1.8, s * 1.6 * entre(26 - y, 0, 14) - (y > 24 ? s * 1.2 : 0)] },
	curandero: { centro: 23, zancada: 3, patas: [{ caja: [9, 40, 20, 99], fase: 0 }, { caja: [20, 40, 34, 99], fase: 0.5 }], ojos: [21, 20, 35, 26], mueve: (x, y, q, s, c) => [y < 12 && x < 18 ? c : 0, (y < 26 ? s * 0.8 - q.a * 3 : 0) + (y > 28 && (x < 14 || x > 28) ? -q.a * 4 : 0)] },
	erizo: { centro: 18, zancada: 3, patas: [{ caja: [3, 27, 14, 99], fase: 0 }, { caja: [14, 27, 30, 99], fase: 0.5 }], ojos: [19, 16, 33, 25], mueve: (x, y, q, s) => [q.a * -2 * entre(24 - x, 0, 20), (x < 20 ? s * 0.6 : 0) + q.a * 3 * (1 - y / 31)] },
	vela: { centro: 16, zancada: 3, patas: [{ caja: [4, 36, 12, 99], fase: 0 }, { caja: [12, 36, 20, 99], fase: 0.5 }, { caja: [20, 36, 30, 99], fase: 0 }], ojos: [16, 25, 29, 33], mueve: (_x, y, q, s, c) => { const f = entre(15 - y, 0, 12); return [f * c * 2.2 + inclina(y, 40, q.a * 3), f * s * 1.6 - f * q.a * 3]; } },
	cometa: { centro: 25, ojos: [28, 24, 41, 32], mueve: (x, y, q, s, c) => [q.a * 3, (y < 34 && x > 26 && y < 20 ? s * 3.4 * entre(24 - y, 0, 14) : 0) + (x < 22 && y > 17 ? -s * 3 * entre(24 - x, 0, 16) : 0) + (x < 18 && y < 15 ? c * 2 * entre(18 - x, 0, 18) : 0)] },
	cascara: { centro: 24, zancada: 4, patas: [{ caja: [3, 32, 14, 99], fase: 0 }, { caja: [33, 32, 45, 99], fase: 0.5 }], ojos: [19, 21, 36, 28], mueve: (x, y, q, s, c) => [inclina(y, 42, q.a * 5) + (x < 18 && y < 16 ? c * 1.4 : 0), (x < 18 && y < 16 ? s * 1.4 : 0) + s * 0.5] },

	reina: { centro: 62, zancada: 6, patas: [{ caja: [42, 78, 78, 99], fase: 0 }, { caja: [88, 78, 121, 99], fase: 0.5 }], mueve: (x, y, q, s, c) => {
		const cabeza = entre(x, 48, 76) * entre(58 - y, 0, 20), capa = entre(34 - x, 0, 30) * entre(y, 44, 60) * entre(86 - y, 0, 8), farol = entre(x, 82, 86) * entre(98 - x, 0, 4) * entre(y, 15, 22) * entre(36 - y, 0, 4);
		return [capa * c * 1.8 + cabeza * q.a * 5 + farol * c * 1.6, cabeza * (s * 1.2 - q.a * 5)];
	} },
	sapo: { centro: 54, ojos: [56, 40, 88, 52], mueve: (x, y, q, s, c) => {
		const buche = entre(x, 32, 48) * entre(y, 46, 58) * entre(92 - y, 0, 12), junco = entre(34 - y, 0, 30);
		return [junco * c * 2 + buche * (x - 68) * (s * 0.02 + q.a * 0.08), buche * (y - 72) * (s * 0.02 + q.a * 0.08) + (y < 58 ? q.a * 2 - s * 0.8 : 0)];
	} },
	abuela: { centro: 70, mueve: (x, y, q, s, c) => {
		const izq = entre(58 - x, 0, 50), der = entre(x, 86, 116) * entre(80 - y, 0, 30), falda = entre(y, 84, 104);
		return [izq * (Math.sin(q.t * TAU + y * 0.08) * 3.4 - q.a * 3) + der * (c * 3 + q.a * 3) + falda * s, (1 - falda) * s * 1.4 + izq * Math.cos(q.t * TAU + x * 0.07) * 2.2 - der * q.a * 4];
	} },
	relojero: { centro: 72, zancada: 5, patas: [{ caja: [46, 90, 76, 110], fase: 0 }, { caja: [82, 90, 112, 110], fase: 0.5 }], mueve: (x, y, q, s, c) => {
		const ala = entre(54 - x, 0, 30) * entre(96 - y, 0, 14), otra = entre(x, 94, 108) * entre(92 - y, 0, 14), pend = entre(x, 75, 80) * entre(88 - x, 0, 4) * entre(y, 56, 74) * entre(84 - y, 0, 4), cab = entre(x, 54, 66) * entre(100 - x, 0, 8) * entre(52 - y, 0, 10);
		return [pend * c * 3 + cab * q.a * 3, ala * (s * 1.8 - q.a * 7) + otra * (s * 1.8 - q.a * 7) + cab * (s * 0.9 - q.a * 2)];
	} },
	noche: { centro: 98, zancada: 6, patas: [{ caja: [46, 118, 74, 140], fase: 0 }, { caja: [82, 116, 118, 140], fase: 0.5 }, { caja: [144, 116, 180, 140], fase: 0.2 }], ojos: [118, 58, 142, 72], mueve: (x, y, q, s, c) => {
		const capa = entre(60 - x, 0, 50) * entre(y, 70, 124), cab = entre(x, 84, 100) * entre(158 - x, 0, 12) * entre(108 - y, 0, 24), luna = entre(48 - y, 0, 40) * entre(92 - x, 0, 20), tent = entre(x, 114, 120) * entre(142 - x, 0, 6) * entre(y, 74, 98) * entre(112 - y, 0, 8);
		return [capa * Math.sin(q.t * TAU + y * 0.09) * 4 + cab * q.a * 6 + luna * c * 1.2 + tent * Math.sin(q.t * TAU + y * 0.25) * 1.8, cab * (s * 1.4 - q.a * 4) + luna * s];
	} }
};

interface Dibujo { ancho: number; alto: number; color: Int32Array; tinta: number }
const abiertos = new Map<Lamina, Dibujo>();
/** Colores 0xRRGGBB por píxel; -1 es vacío. */
export function abrir(n: Lamina): Dibujo {
	let d = abiertos.get(n);
	if (d) return d;
	const [pal, ancho, texto] = ((LAMINAS as Record<string, Hoja>)[n] ?? segunda?.[n] ?? LAMINAS.murmullo) as Hoja, filas = texto.split('/');
	const paleta = pal.match(/.{6}/g)!.map((h) => parseInt(h, 16));
	const color = new Int32Array(ancho * filas.length).fill(-1);
	filas.forEach((f, y) => [...f].forEach((ch, x) => { if (ch !== '.') color[y * ancho + x] = paleta[LETRAS.indexOf(ch)]; }));
	abiertos.set(n, (d = { ancho, alto: filas.length, color, tinta: paleta.reduce((a, b) => (luz(b) < luz(a) ? b : a)) }));
	return d;
}
const LETRAS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const luz = (c: number) => (c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;

/** Aire alrededor del dibujo para que quepan los movimientos. */
const AIRE = 10, PIE = 4;
function posar(k: Cual, q: Pose): Lienzos {
	const m = TITERES[k], d = abrir(k), medio = Math.ceil(Math.max(m.centro, d.ancho - m.centro)) + AIRE;
	const W = medio * 2, H = d.alto + AIRE + PIE, s = Math.sin(q.t * TAU), c = Math.cos(q.t * TAU);
	const sale = new Int32Array(W * H).fill(-1);
	const bote = q.anda ? Math.round(Math.abs(s) * -1.5) : Math.round(s * 0.5 - 0.5);
	const color = q.ojos || !m.ojos ? d.color : cerrar(d, m.ojos);
	const pon = (x: number, y: number, v: number) => { if (x >= 0 && y >= 0 && x < W && y < H) sale[y * W + x] = v; };
	const enPata = (x: number, y: number) => m.patas?.findIndex((p) => x >= p.caja[0] && x < p.caja[2] && y >= p.caja[1] && y < p.caja[3]) ?? -1;
	const X = medio - m.centro;
	// Primero las patas, para que el cuerpo tape la unión.
	m.patas?.forEach((p) => {
		const f = (q.t + p.fase) * TAU, z = m.zancada ?? 3;
		const dx = q.anda ? Math.round(Math.sin(f) * z * 0.5) : 0, dy = q.anda ? -Math.round(Math.max(0, Math.cos(f)) * z * 0.45) : 0;
		for (let y = Math.max(0, p.caja[1] - 2); y < d.alto; y++) for (let x = p.caja[0]; x < Math.min(d.ancho, p.caja[2]); x++) {
			const v = color[y * d.ancho + x];
			if (v >= 0) pon(X + x + (y < p.caja[1] ? 0 : dx), AIRE + y + (y < p.caja[1] ? 0 : dy), v);
		}
	});
	// El resto se busca al revés (de dónde viene cada píxel), así no quedan huecos.
	const alcance = AIRE;
	for (let y = -alcance; y < d.alto + 2; y++) for (let x = -alcance; x < d.ancho + alcance; x++) {
		let ox = x, oy = y - bote;
		for (let n = 0; n < 2; n++) {
			const [dx, dy] = m.mueve?.(ox, oy, q, s, c) ?? [0, 0];
			ox = Math.round(x - dx);
			oy = Math.round(y - bote - dy);
		}
		if (ox < 0 || oy < 0 || ox >= d.ancho || oy >= d.alto || enPata(ox, oy) >= 0) continue;
		const v = color[oy * d.ancho + ox];
		if (v >= 0) pon(X + x, AIRE + y, v);
	}
	// Al mover una pata queda a veces una rendija donde antes había cuerpo: se cierra con el contorno.
	if (m.patas && q.anda) for (let y = Math.min(...m.patas.map((p) => p.caja[1])); y < d.alto; y++) for (let x = 0; x < d.ancho; x++) {
		const i = (AIRE + y) * W + X + x;
		if (sale[i] >= 0 || color[y * d.ancho + x] < 0) continue;
		let izq = false, der = false;
		for (let k = 1; k < 6; k++) { izq ||= sale[i - k] >= 0; der ||= sale[i + k] >= 0; }
		if (izq && der && sale[i - W] >= 0) sale[i] = d.tinta;
	}
	return estampar(sale, W, H, d.tinta);
}
/** Ojos cerrados: de cada ojo queda solo la línea de abajo. */
function cerrar(d: Dibujo, [x0, y0, x1, y1]: Caja): Int32Array {
	const c = d.color.slice(), claros = luz(d.tinta) < 60 && cuerpoOscuro(d, x0, y0, x1, y1);
	const esOjo = (v: number) => v >= 0 && (claros ? luz(v) > 150 : luz(v) < 60);
	for (let y = y0; y < Math.min(d.alto, y1); y++) for (let x = x0; x < Math.min(d.ancho, x1); x++) {
		const i = y * d.ancho + x;
		if (!esOjo(d.color[i]) || !esOjo(d.color[i + d.ancho])) continue;
		// Se pinta con lo que tiene al lado.
		let v = d.tinta;
		for (let k = 1; k < 5; k++) { const o = d.color[i - k]; if (o >= 0 && !esOjo(o)) { v = o; break; } }
		c[i] = v;
	}
	return c;
}
function cuerpoOscuro(d: Dibujo, x0: number, y0: number, x1: number, y1: number) {
	let oscuros = 0, n = 0;
	for (let y = y0; y < Math.min(d.alto, y1); y++) for (let x = x0; x < Math.min(d.ancho, x1); x++) { const v = d.color[y * d.ancho + x]; if (v >= 0) { n++; if (luz(v) < 130) oscuros++; } }
	return oscuros > n * 0.5;
}
export function estampar(datos: Int32Array, W: number, H: number, tinta = -1): Lienzos {
	const hacer = (blanco: boolean, reves: boolean): Recorte => {
		const [r, x] = apartar(W, H), img = x.createImageData(W, H);
		for (let i = 0; i < datos.length; i++) {
			let v = datos[i];
			if (v < 0) continue;
			if (blanco) v = v === tinta && !lleno(datos, W, i) ? 0xffc46b : 0xfffbe8;
			const px = i % W, j = ((i - px) + (reves ? W - 1 - px : px)) * 4;
			img.data[j] = v >> 16; img.data[j + 1] = (v >> 8) & 255; img.data[j + 2] = v & 255; img.data[j + 3] = 255;
		}
		x.putImageData(img, r.sx, r.sy);
		return r;
	};
	// Cada lado se pinta cuando alguien lo pide: la mayoría no se llega a ver.
	const par = (blanco: boolean): Par => {
		let a: Recorte | undefined, b: Recorte | undefined;
		return { get 0() { return (a ??= hacer(blanco, false)); }, get 1() { return (b ??= hacer(blanco, true)); } };
	};
	return { normal: par(false), blanco: par(true) };
}
/** ¿Este píxel está rodeado? Sirve para que el destello conserve la silueta. */
const lleno = (d: Int32Array, W: number, i: number) => d[i - 1] >= 0 && d[i + 1] >= 0 && d[i - W] >= 0 && d[i + W] >= 0;

// ── Cuadros, armados la primera vez que hacen falta ──
const hechos = almacen<Lienzos>();
const TIEMPOS = 8;
export function cuadro(k: Cual, q: Pose): Lienzos {
	if (!hay(k)) k = 'murmullo';
	const t = ((Math.floor(q.t * TIEMPOS) % TIEMPOS) + TIEMPOS) % TIEMPOS, a = Math.round(q.a * 3);
	const clave = `${k}|${t}|${+q.anda}|${a}|${+q.ojos}`;
	const c = hechos.get(clave);
	if (c) { ultimo.set(k, c); return c; }
	const hacer = () => {
		if (hechos.has(clave)) return hechos.get(clave)!;
		const l = posar(k, { t: t / TIEMPOS, anda: q.anda, a: a / 3, ojos: q.ojos });
		hechos.set(clave, l);
		return l;
	};
	const previo = ultimo.get(k), l = conTope(clave, hacer, previo);
	if (l !== previo) ultimo.set(k, l);
	return l;
}
/** Si este cuadro de pantalla ya armó bastante, se usa `previo` y lo nuevo queda en cola. */
export function conTope<T>(clave: string, hacer: () => T, previo: T | undefined): T {
	const armar = () => { const antes = performance.now(), l = hacer(); gastado += performance.now() - antes; return l; };
	if (previo === undefined || gastado <= TOPE) return armar();
	if (!enCola.has(clave)) { enCola.add(clave); pendientes.unshift(() => { enCola.delete(clave); armar(); }); }
	return previo;
}
/** Milisegundos de armar figuras que se permiten por cuadro de pantalla. */
const TOPE = 3;
let gastado = 0;
const ultimo = almacen<Lienzos>();
const enCola = new Set<string>();
const pendientes: (() => void)[] = [];
/** Deja en cola los cuadros de lo que está por salir, para no armarlos en plena pelea. */
export function precalentar(cuales: Cual[]) {
	for (const k of new Set(cuales)) {
		if (!hay(k)) continue;
		for (let t = 0; t < TIEMPOS; t++) pendientes.push(() => void cuadro(k, { t: t / TIEMPOS, anda: true, a: 0, ojos: true }));
		for (let a = 1; a <= 3; a++) pendientes.push(() => void cuadro(k, { t: 0, anda: false, a: a / 3, ojos: true }));
	}
}
/** Al empezar cada cuadro de pantalla: adelanta trabajo sin pasarse del tope. */
export function avanzarCola() {
	gastado = 0;
	aliviar();
	while (pendientes.length && gastado < TOPE * 0.6) { const n = gastado; pendientes.shift()!(); if (gastado > n) break; }
}
