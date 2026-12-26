// Los personajes son los dibujos de Arais, píxel por píxel. Aquí se mueven como títeres: las patas se
// separan, y lo demás (rizos, colas, alas) se desplaza por filas y columnas sin perder ni un color.
import type { Especie, Personaje } from '../nucleo/datos';
import { LAMINAS, type Lamina } from './laminas';
import { lienzo } from './sprites';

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
export type Cual = Especie | Personaje;
export interface Lienzos { normal: [HTMLCanvasElement, HTMLCanvasElement]; blanco: [HTMLCanvasElement, HTMLCanvasElement] }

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
		} }
};

interface Dibujo { ancho: number; alto: number; color: Int32Array; tinta: number }
const abiertos = new Map<Lamina, Dibujo>();
/** Colores 0xRRGGBB por píxel; -1 es vacío. */
export function abrir(n: Lamina): Dibujo {
	let d = abiertos.get(n);
	if (d) return d;
	const [pal, ancho, texto] = LAMINAS[n], filas = texto.split('/');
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
	const hacer = (blanco: boolean, reves: boolean) => {
		const [cv, x] = lienzo(W, H), img = x.createImageData(W, H);
		for (let i = 0; i < datos.length; i++) {
			let v = datos[i];
			if (v < 0) continue;
			if (blanco) v = v === tinta && !lleno(datos, W, i) ? 0xffc46b : 0xfffbe8;
			const px = i % W, j = ((i - px) + (reves ? W - 1 - px : px)) * 4;
			img.data[j] = v >> 16; img.data[j + 1] = (v >> 8) & 255; img.data[j + 2] = v & 255; img.data[j + 3] = 255;
		}
		x.putImageData(img, 0, 0);
		return cv;
	};
	return { normal: [hacer(false, false), hacer(false, true)], blanco: [hacer(true, false), hacer(true, true)] };
}
/** ¿Este píxel está rodeado? Sirve para que el destello conserve la silueta. */
const lleno = (d: Int32Array, W: number, i: number) => d[i - 1] >= 0 && d[i + 1] >= 0 && d[i - W] >= 0 && d[i + W] >= 0;

// ── Cuadros, armados la primera vez que hacen falta ──
const hechos = new Map<string, Lienzos>();
const TIEMPOS = 8;
export function cuadro(k: Cual, q: Pose): Lienzos {
	const t = ((Math.floor(q.t * TIEMPOS) % TIEMPOS) + TIEMPOS) % TIEMPOS, a = Math.round(q.a * 3);
	const clave = `${k}|${t}|${+q.anda}|${a}|${+q.ojos}`;
	const c = hechos.get(clave);
	if (c) { ultimo.set(k, c); return c; }
	const hacer = () => {
		if (hechos.has(clave)) return hechos.get(clave)!;
		const antes = performance.now();
		const l = posar(k, { t: t / TIEMPOS, anda: q.anda, a: a / 3, ojos: q.ojos });
		hechos.set(clave, l);
		gastado += performance.now() - antes;
		return l;
	};
	// Si este cuadro de pantalla ya armó bastante, se repite la última pose y esta queda en cola.
	const previo = ultimo.get(k);
	if (previo && gastado > TOPE) {
		if (!enCola.has(clave)) { enCola.add(clave); pendientes.unshift(() => { enCola.delete(clave); hacer(); }); }
		return previo;
	}
	const l = hacer();
	ultimo.set(k, l);
	return l;
}
/** Milisegundos de armar figuras que se permiten por cuadro de pantalla. */
const TOPE = 3;
let gastado = 0;
const ultimo = new Map<Cual, Lienzos>();
const enCola = new Set<string>();
const pendientes: (() => void)[] = [];
/** Deja en cola los cuadros de lo que está por salir, para no armarlos en plena pelea. */
export function precalentar(cuales: Cual[]) {
	for (const k of new Set(cuales)) {
		for (let t = 0; t < TIEMPOS; t++) pendientes.push(() => void cuadro(k, { t: t / TIEMPOS, anda: true, a: 0, ojos: true }));
		for (let a = 1; a <= 3; a++) pendientes.push(() => void cuadro(k, { t: 0, anda: false, a: a / 3, ojos: true }));
	}
}
/** Al empezar cada cuadro de pantalla: adelanta trabajo sin pasarse del tope. */
export function avanzarCola() {
	gastado = 0;
	while (pendientes.length && gastado < TOPE * 0.6) { const n = gastado; pendientes.shift()!(); if (gastado > n) break; }
}
