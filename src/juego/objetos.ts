// Armas, botín y adornos del suelo, con el mismo pincel que los personajes.
import { ELEMENTOS, RAREZAS, type Elemento, type Pieza, type TipoArma } from '../nucleo/datos';
import { FINO, R } from './figuras';
import { elipse, hueso, mezclar, Pincel, plano, type Forma, type Rampa } from './pincel';
import { lienzo } from './sprites';

const rampaDe = (c: string): Rampa => [mezclar(c, '#10131f', 0.72), mezclar(c, '#10131f', 0.45), mezclar(c, '#10131f', 0.18), mezclar(c, '#ffffff', 0.18), mezclar(c, '#ffffff', 0.68)];
const FILOS = RAREZAS.map((r, i) => (i ? rampaDe(r.color) : R.acero));

const GIROS = 48, LADO = 96, C = LADO / 2;
const armas = new Map<string, HTMLCanvasElement>();
/** Arma ya girada: se modela en ese ángulo, así que nunca se deshace al rotar. El puño queda en el centro. */
export function armaGirada(tipo: TipoArma, rareza: number, ang: number, blanca = false): HTMLCanvasElement {
	const n = ((Math.round((ang / (Math.PI * 2)) * GIROS) % GIROS) + GIROS) % GIROS;
	const clave = `${tipo}|${rareza}|${n}|${+blanca}`;
	let c = armas.get(clave);
	if (c) return c;
	const a = (n / GIROS) * Math.PI * 2, co = Math.cos(a), si = Math.sin(a);
	// Coordenadas del arma: l a lo largo, w a lo ancho.
	const X = (l: number, w = 0): [number, number] => [C + co * l - si * w, C + si * l + co * w];
	const vara = (l1: number, l2: number, r: number, r2 = r, w = 0): Forma => hueso(...X(l1, w), r, ...X(l2, w), r2);
	const cara = (pts: [number, number][], b = 2) => plano(pts.map(([l, w]) => X(l, w)), b);
	const p = new Pincel(LADO, LADO), filo = FILOS[rareza];
	if (tipo === 'espada') {
		p.pinta(vara(-5, 5, 1.7), R.cuero).pinta(elipse(...X(-6), 2.4, 2.4), R.oro);
		p.pinta(cara([[7, -3], [32, -2.6], [38, 0], [32, 2.6], [7, 3]], 2.4), filo).pinta(vara(8, 30, 0.7), filo, { luz: -0.24, encima: true });
		p.pinta(vara(6.4, 6.4, 0.1), R.oro).pinta(hueso(...X(6, -6), 1.7, ...X(6, 6), 1.7), R.oro).pinta(elipse(...X(6), 2.2, 2.2), R.rojo, { luz: 0.1 });
	} else if (tipo === 'dagas') {
		for (const w of [-3, 3]) p.pinta(vara(-2, 4, 1.4, 1.4, w), R.cuero).pinta(cara([[5, w - 2], [15, w - 1.6], [20, w + 0.6], [14, w + 1.8], [5, w + 2]], 1.8), filo).pinta(hueso(...X(4.6, w - 3), 1, ...X(4.6, w + 3), 1), R.oro);
	} else if (tipo === 'lanza') {
		p.pinta(vara(-22, 36, 1.4), R.cuero).pinta(cara([[36, -4.4], [42, -4], [54, 0], [42, 4], [36, 4.4], [39, 0]], 2.4), filo);
		p.pinta(vara(33, 37, 2.4), R.oro).pinta(cara([[33, 1], [24, 5], [27, 2], [21, 1.6], [33, -1]], 1.6), R.rojo).pinta(vara(-23, -20, 1.9), R.oro);
	} else if (tipo === 'varita') {
		p.pinta(vara(-7, 22, 1.5, 1.3), R.cuero).pinta(vara(6, 9, 2.2), R.oro);
		p.pinta(hueso(...X(20, 0), 1.4, ...X(27, -6), 1), R.cuero).pinta(hueso(...X(20, 0), 1.4, ...X(27, 6), 1), R.cuero);
		p.pinta(elipse(...X(28), 5.2, 5.2), rareza ? filo : R.violeta, { luz: 0.08 }).punto(X(28)[0] - 2, X(28)[1] - 3, '#ffffff', 2, 2);
	} else if (tipo === 'martillo') {
		p.pinta(vara(-9, 27, 1.9), R.cuero).pinta(vara(-10, -7, 2.4), R.oro);
		p.pinta(cara([[24, -12], [38, -12], [38, 12], [24, 12]], 4), R.acero);
		p.pinta(cara([[22.6, -14], [39.4, -14], [39.4, -9], [22.6, -9]], 2.2), rareza ? filo : R.oro).pinta(cara([[22.6, 9], [39.4, 9], [39.4, 14], [22.6, 14]], 2.2), rareza ? filo : R.oro);
		p.pinta(elipse(...X(31), 3.4, 3.4), R.rojo, { luz: 0.1 });
	} else {
		// Arco con cuerda.
		const pts = [-22, -15, -7, 0, 7, 15, 22].map((w) => X(15 - (w * w) / 34, w));
		p.pinta(hueso(...X(0.8, -22), 0.5, ...X(0.8, 22), 0.5), R.hueso, { tono: 3 });
		for (let i = 0; i < pts.length - 1; i++) p.pinta(hueso(...pts[i], i < 1 || i > 4 ? 1.4 : 2.1, ...pts[i + 1], i < 0 || i > 3 ? 1.4 : 2.1), rareza ? filo : R.cuero, { suave: true });
		p.pinta(hueso(...X(14.6, -3), 2.6, ...X(14.6, 3), 2.6), R.rojo);
	}
	const l = p.lienzos();
	armas.set(clave, (c = blanca ? l.blanco[0] : l.normal[0]));
	return c;
}
export const CENTRO_ARMA = C / FINO;

const sueltos = new Map<string, HTMLCanvasElement>();
const guardar = (k: string, hacer: () => Pincel) => {
	let c = sueltos.get(k);
	if (!c) sueltos.set(k, (c = hacer().lienzos().normal[0]));
	return c;
};
export const corazon = () => guardar('corazon', () => {
	const p = new Pincel(22, 20);
	p.pinta(plano([[2, 8], [11, 17.6], [20, 8], [15, 5], [7, 5]], 4), R.rojo).pinta(elipse(6.8, 7, 5, 4.8), R.rojo, { suave: true }).pinta(elipse(15.2, 7, 5, 4.8), R.rojo, { suave: true });
	return p.punto(5, 4, '#ffe8d8', 3, 2);
});
export const gema = (x: Pieza) => guardar(`gema${x}`, () => {
	const r = rampaDe(x in ELEMENTOS ? ELEMENTOS[x as Elemento].color : '#d57bf5');
	const p = new Pincel(22, 26);
	p.pinta(plano([[11, 1], [20, 10], [11, 25], [2, 10]], 3), r).pinta(plano([[11, 1], [15, 10], [11, 24], [7, 10]], 2), r, { luz: 0.16, suave: true });
	return p.pinta(plano([[2, 10], [20, 10], [15, 11.6], [7, 11.6]], 1), r, { luz: 0.3, suave: true }).punto(8, 5, '#ffffff', 2, 2);
});
export const escudo = (fr: number, blanco: boolean) => guardar(`esc${fr}${+blanco}`, () => {
	const w = 5 + fr * 3, p = new Pincel(26, 30);
	const m: Rampa = blanco ? ['#ffd88a', '#fff3c0', '#fffbe8'] : R.oro;
	p.pinta(plano([[13 - w, 4], [13, 2], [13 + w, 4], [13 + w * 0.9, 18], [13, 27], [13 - w * 0.9, 18]], 3), m);
	return p.pinta(plano([[13 - w * 0.62, 7], [13 + w * 0.62, 7], [13 + w * 0.5, 17], [13, 22], [13 - w * 0.5, 17]], 2.4), blanco ? m : R.rojo).pinta(elipse(13, 12.6, Math.max(1.4, w * 0.24), 2.6), m, { luz: 0.1 });
});

// ── Suelo ──
interface Zona { suelo: Rampa; mancha: Rampa; adornos: ((p: Pincel) => void)[]; altos: ((p: Pincel) => void)[] }
const mata = (r: Rampa, flor?: Rampa) => (p: Pincel) => {
	for (const [x, h, i] of [[6, 7, -2], [9, 11, -1], [12, 13, 0.4], [15, 10, 1.6], [18, 6, 2.6]] as const) p.pinta(plano([[x - 1.2, 19], [x + 1.2, 19], [x + i, 19 - h]], 1), r, { luz: i * 0.03, suave: true });
	if (flor) for (const [x, y] of [[8, 7], [13, 4], [17, 9]] as const) p.pinta(elipse(x, y, 2, 2), flor, { luz: 0.12 }).punto(x - 0.5, y - 0.5, '#f3bd48', 1, 1);
};
const piedras = (r: Rampa, musgo?: Rampa) => (p: Pincel) => {
	p.pinta(elipse(9, 14, 7, 5), r).pinta(elipse(17, 16, 4.4, 3.2), r, { luz: -0.06 });
	if (musgo) p.pinta(elipse(8, 11, 4.4, 1.8), musgo, { luz: 0.04 });
};
const hongos = (r: Rampa) => (p: Pincel) => {
	for (const [x, y, s] of [[8, 11, 1], [16, 14, 0.7]] as const) p.pinta(hueso(x, y, 1.6 * s, x, 19, 1.8 * s), R.hueso).pinta(plano([[x - 6 * s, y + 1], [x - 4 * s, y - 4 * s], [x, y - 5.6 * s], [x + 4 * s, y - 4 * s], [x + 6 * s, y + 1]], 2.4), r).punto(x - 2, y - 3 * s, '#fff6dd', 2, 1).punto(x + 1, y - 1, '#fff6dd', 1, 1);
};
const huesos = (p: Pincel) => { p.pinta(hueso(5, 17, 1.4, 17, 13, 1.4), R.hueso).pinta(elipse(5, 16, 2, 2), R.hueso).pinta(elipse(17.6, 12.4, 2, 2), R.hueso).pinta(elipse(17, 17, 4, 3.4), R.hueso).punto(15, 16, '#2a2138', 2, 2).punto(18, 16, '#2a2138', 2, 2); };
const brasas = (p: Pincel) => { p.pinta(elipse(11, 15, 8, 4), R.noche, { luz: 0.1 }); for (const [x, y] of [[7, 14], [11, 16], [14, 13], [10, 12]] as const) p.pinta(elipse(x, y, 1.8, 1.3), R.brasa, { luz: 0.16 }); };
const caracola = (p: Pincel) => { p.pinta(elipse(10, 14, 5.4, 4.4), R.hueso).pinta(hueso(13, 12, 3, 19, 8, 0.8), R.hueso, { luz: 0.05 }).pinta(elipse(8, 15, 2.4, 2), R.rojo, { luz: 0.2 }); };
const charco = (p: Pincel) => { p.pinta(elipse(12, 14, 11, 5), R.azul, { luz: -0.12 }).pinta(elipse(12, 13.4, 9, 3.6), R.azul, { luz: 0.02, suave: true }).punto(7, 12, '#d8f2e6', 5, 1).punto(14, 14, '#83b7d8', 4, 1); };
const arbusto = (r: Rampa, fruta?: Rampa) => (p: Pincel) => {
	for (const [x, y, q] of [[13, 32, 10], [31, 32, 11], [22, 25, 12], [15, 23, 8], [30, 23, 8], [22, 33, 9]] as const) p.pinta(elipse(x, y, q, q * 0.82), r, { luz: (y - 28) * -0.012 });
	if (fruta) for (const [x, y] of [[14, 26], [25, 20], [31, 29], [20, 33]] as const) p.pinta(elipse(x, y, 2.2, 2.2), fruta, { luz: 0.1 });
};
const tocon = (r: Rampa, brasa: boolean) => (p: Pincel) => {
	p.pinta(plano([[10, 24], [32, 24], [36, 40], [28, 38], [22, 41], [15, 38], [6, 40]], 5), r).pinta(elipse(21, 23, 11, 5), r, { luz: 0.2 }).pinta(elipse(21, 23, 6, 2.6), r, { luz: -0.05 });
	if (brasa) p.pinta(plano([[17, 28], [20, 27], [19, 36], [16, 37]], 1.4), R.brasa, { luz: 0.1 }).pinta(plano([[26, 27], [28, 28], [28, 33]], 1.4), R.brasa, { luz: 0.1 });
	else p.pinta(elipse(12, 27, 4, 2.4), R.verde);
};
const tronco = (p: Pincel) => {
	p.pinta(hueso(22, 40, 4.6, 21, 18, 3), R.noche, { luz: 0.2 }).pinta(hueso(21, 22, 2.4, 9, 9, 1), R.noche, { luz: 0.18 }).pinta(hueso(21, 19, 2.6, 30, 5, 0.9), R.noche, { luz: 0.22 }).pinta(hueso(14, 14, 1.2, 16, 5, 0.6), R.noche, { luz: 0.2 }).pinta(hueso(26, 11, 1.2, 35, 10, 0.6), R.noche, { luz: 0.2 });
	p.pinta(plano([[19, 26], [22, 24], [22, 35], [20, 36]], 1.2), R.brasa, { luz: 0.05 });
};
const poste = (p: Pincel) => {
	p.pinta(hueso(20, 41, 2.6, 20, 9, 2), R.cuero, { luz: -0.06 }).pinta(hueso(20, 12, 1.4, 29, 11, 1.2), R.cuero).pinta(plano([[26, 13], [32, 13], [33, 22], [25, 22]], 2), R.acero).pinta(plano([[27, 15], [31, 15], [31.6, 20], [26.4, 20]], 2), R.brasa, { luz: 0.24 });
	for (const y of [28, 33]) p.pinta(hueso(17.6, y, 1.2, 22.6, y - 1, 1.2), R.hueso);
};
const roca = (r: Rampa, extra: Rampa) => (p: Pincel) => { p.pinta(elipse(17, 31, 13, 10), r).pinta(elipse(30, 35, 9, 6), r, { luz: -0.05 }).pinta(elipse(13, 25, 7, 3), extra, { luz: 0.04 }).pinta(plano([[20, 24], [22, 23], [24, 34], [21, 32]], 1), r, { luz: -0.24, encima: true }); };
const PRADO: Rampa = ['#1c3d3c', '#224745', '#28514c', '#315d53', '#3d6c5b'];
const CENIZA: Rampa = ['#33272b', '#3e3033', '#4a3a3b', '#574542', '#665049'];
const PLAYA: Rampa = ['#283c4b', '#304857', '#3a5564', '#476472', '#587784'];
export const ZONAS_ARTE: Zona[] = [
	{ suelo: PRADO, mancha: R.hoja, adornos: [mata(R.hoja), mata(R.hoja), mata(R.hoja, R.hueso), piedras(R.acero, R.verde), hongos(R.rojo), mata(R.hoja, R.ciruela)], altos: [arbusto(R.hoja), arbusto(R.hoja, R.rojo), tocon(R.cuero, false), roca(R.acero, R.verde)] },
	{ suelo: CENIZA, mancha: R.brasa, adornos: [mata(R.polvo), piedras(R.noche), brasas, huesos, mata(R.cuero), hongos(R.brasa)], altos: [tronco, tocon(R.noche, true), tronco, roca(R.noche, R.brasa)] },
	{ suelo: PLAYA, mancha: R.cian, adornos: [caracola, piedras(R.polvo), charco, mata(R.cian), mata(R.hoja), piedras(R.polvo, R.hoja)], altos: [poste, roca(R.polvo, R.hoja), arbusto(R.cian), roca(R.acero, R.hoja)] }
];
export const adorno = (z: number, n: number) => guardar(`ad${z}|${n}`, () => { const p = new Pincel(26, 22); ZONAS_ARTE[z].adornos[n](p); return p; });
export const alto = (z: number, n: number) => guardar(`al${z}|${n}`, () => { const p = new Pincel(44, 44); ZONAS_ARTE[z].altos[n](p); return p; });

export const ruido = (x: number, y: number) => {
	let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
	n = Math.imul(n ^ (n >>> 13), 1274126177);
	return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const suave = (x: number, y: number, s: number) => {
	const u = x / s, v = y / s, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g);
	const p = ruido(i + s * 77, j), q = ruido(i + 1 + s * 77, j), r = ruido(i + s * 77, j + 1), t = ruido(i + 1 + s * 77, j + 1);
	return (p + (q - p) * a) * (1 - b) + (r + (t - r) * a) * b;
};
export const LOSA = 32;
const losas = new Map<string, HTMLCanvasElement>();
const TRAMA2 = [0, 0.5, 0.75, 0.25];
/** Un pedazo de suelo de 32 × 32 unidades. El dibujo sale de su posición, así que siempre encaja con el vecino. */
export function losa(z: number, i: number, j: number): HTMLCanvasElement {
	const k = `${z}|${i}|${j}`;
	let c = losas.get(k);
	if (c) return c;
	if (losas.size > 260) losas.clear();
	const n = LOSA * FINO, r = ZONAS_ARTE[z].suelo;
	const [cv, x] = lienzo(n, n), img = x.createImageData(n, n), tonos = r.map((h) => [1, 3, 5].map((q) => parseInt(h.slice(q, q + 2), 16)));
	for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
		const gx = i * n + a, gy = j * n + b;
		let v = suave(gx, gy * 1.35, 88) * 0.62 + suave(gx, gy * 1.35, 27) * 0.3 + suave(gx, gy, 7) * 0.16;
		v = v * 4.6 - 0.45 + (TRAMA2[(gy & 1) * 2 + (gx & 1)] - 0.4) * 0.5;
		const m = ruido(gx, gy + 5000);
		if (m > 0.985) v += 1; else if (m < 0.012) v -= 1;
		const t = tonos[Math.max(0, Math.min(4, Math.floor(v)))], d = (b * n + a) * 4;
		img.data[d] = t[0]; img.data[d + 1] = t[1]; img.data[d + 2] = t[2]; img.data[d + 3] = 255;
	}
	x.putImageData(img, 0, 0);
	losas.set(k, (c = cv));
	return c;
}
