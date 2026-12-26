// Armas y botín hechos con el pincel; el suelo se arma con piezas de los escenarios de Arais.
import { ELEMENTOS, RAREZAS, type Elemento, type Pieza, type TipoArma } from '../nucleo/datos';
import { abrir, conTope, estampar, FINO, type Lamina } from './figuras';
import { elipse, hueso, mezclar, Pincel, plano, rgb, type Forma, type Rampa } from './pincel';
import { almacen, type Recorte } from './sprites';

const R = {
	rojo: ['#4a1426', '#8c2f3c', '#c8453f', '#fb7452', '#ffb08a'],
	cuero: ['#3f1b2c', '#5e2e3e', '#8a4a4c', '#a5625f', '#c98d78'],
	oro: ['#7a4326', '#b5742c', '#e39a38', '#f8b94d', '#fde08a'],
	acero: ['#4d4a6b', '#8c93ad', '#bcc6d2', '#e6ebe6', '#ffffff'],
	violeta: ['#3f2a5c', '#6a4590', '#9166b8', '#b795d2', '#e2cdf0'],
	hueso: ['#7a5a52', '#b59478', '#e0c49a', '#f7e2b4', '#fff6dd']
} satisfies Record<string, Rampa>;

const rampaDe = (c: string): Rampa => [mezclar(c, '#10131f', 0.72), mezclar(c, '#10131f', 0.45), mezclar(c, '#10131f', 0.18), mezclar(c, '#ffffff', 0.18), mezclar(c, '#ffffff', 0.68)];
const FILOS = RAREZAS.map((r, i) => (i ? rampaDe(r.color) : R.acero));

const GIROS = 48, LADO = 96, C = LADO / 2;
const armas = almacen<Recorte>();
/** Arma ya girada: se modela en ese ángulo, así que nunca se deshace al rotar. El puño queda en el centro. */
export function armaGirada(tipo: TipoArma, rareza: number, ang: number): Recorte {
	const n = ((Math.round((ang / (Math.PI * 2)) * GIROS) % GIROS) + GIROS) % GIROS;
	const clave = (k: number) => `${tipo}|${rareza}|${(k + GIROS) % GIROS}`, c = armas.get(clave(n));
	if (c) return c;
	// Modelar un giro cuesta: si este cuadro ya trabajó bastante, sirve el vecino más cercano.
	let vecino: Recorte | undefined;
	for (let k = 1; k < 5 && !vecino; k++) vecino = armas.get(clave(n - k)) ?? armas.get(clave(n + k));
	return conTope(clave(n), () => armas.get(clave(n)) ?? modelar(tipo, rareza, n, clave(n)), vecino);
}
function modelar(tipo: TipoArma, rareza: number, n: number, clave: string): Recorte {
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
	} else if (tipo === 'guadana') {
		p.pinta(vara(-18, 30, 1.6), R.cuero).pinta(vara(28, 32, 2.4), R.oro);
		p.pinta(cara([[28, -2], [36, -6], [37, -16], [31, -26], [20, -30], [28, -20], [29, -10], [26, -4]], 2.4), filo);
	} else if (tipo === 'punos') {
		for (const w of [-7, 7]) p.pinta(vara(0, 5, 4.4, 5.2, w), rareza ? filo : R.cuero).pinta(vara(-3, -1, 3.4, 3.4, w), R.rojo).pinta(vara(8, 11, 1.4, 0.9, w - 3), R.hueso).pinta(vara(8, 11, 1.4, 0.9, w + 1), R.hueso);
	} else if (tipo === 'campana') {
		p.pinta(vara(-6, 8, 1.6), R.cuero).pinta(cara([[7, -4], [12, -6], [20, -8], [27, -13], [29, -13], [29, 13], [27, 13], [20, 8], [12, 6], [7, 4]], 4), rareza ? filo : R.oro).pinta(elipse(...X(30), 3, 3), R.acero);
	} else {
		// Arco con cuerda.
		const pts = [-22, -15, -7, 0, 7, 15, 22].map((w) => X(15 - (w * w) / 34, w));
		p.pinta(hueso(...X(0.8, -22), 0.5, ...X(0.8, 22), 0.5), R.hueso, { tono: 3 });
		for (let i = 0; i < pts.length - 1; i++) p.pinta(hueso(...pts[i], i < 1 || i > 4 ? 1.4 : 2.1, ...pts[i + 1], i < 0 || i > 3 ? 1.4 : 2.1), rareza ? filo : R.cuero, { suave: true });
		p.pinta(hueso(...X(14.6, -3), 2.6, ...X(14.6, 3), 2.6), R.rojo);
	}
	const c = p.recorte();
	armas.set(clave, c);
	return c;
}
export const CENTRO_ARMA = C / FINO;

const sueltos = almacen<Recorte>();
const guardar = (k: string, hacer: () => Pincel) => {
	let c = sueltos.get(k);
	if (!c) sueltos.set(k, (c = hacer().recorte()));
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
export const prenda = (k: 'armadura' | 'anillo' | 'collar') => pieza(k);

// ── Suelo ──
type Hacer = Lamina | ((p: Pincel) => void);
interface Zona {
	/** Del claro a la espesura. */
	suelo: string[];
	/** Motas que salpican la espesura. */
	motas: string[];
	brizna: string;
	/** Menudos: sobre el pasto alto. */
	adornos: Hacer[];
	altos: Hacer[];
}
/** Helecho enrollado: el mismo rizo de los cuernos del murmullo. */
const rizo = (r: Rampa) => (p: Pincel) => {
	// Tallo, y arriba una espiral que se cierra.
	p.pinta(hueso(16, 41, 2.6, 11, 22, 2.2), r, { suave: true });
	for (let k = 0; k < 46; k++) {
		const a = Math.PI + k * 0.24, q = 10.5 * (1 - k / 52), g = 2.3 * (1 - k / 110);
		p.pinta(elipse(21.5 + Math.cos(a) * q, 16 + Math.sin(a) * q, g, g), r, { suave: true });
	}
	for (const [x, dx, h] of [[12, -5, 9], [20, 5, 11], [23, 9, 7]] as const) p.pinta(plano([[x - 2, 42], [x + 2, 42], [x + dx, 42 - h]], 1.4), r, { suave: true });
};
const mata = (r: Rampa) => (p: Pincel) => {
	for (const [x, h, i] of [[7, 8, -4], [10, 13, -2], [13, 15, 1], [16, 11, 4], [18, 6, 5]] as const) p.pinta(plano([[x - 1.6, 19], [x + 1.6, 19], [x + i, 19 - h]], 1), r, { luz: i * 0.03, suave: true });
};
const HELECHO: Rampa = ['#23464f', '#2d5a5c', '#356c68', '#458578', '#5c9d86'];
const MATA_ROJA: Rampa = ['#7a2f3f', '#a8433f', '#cf5a47', '#ec7a52', '#f9a266'];
const JUNCO: Rampa = ['#3c4a5c', '#52604f', '#70774f', '#8f9058', '#b0ad72'];
export const ZONAS_ARTE: Zona[] = [
	{ suelo: ['#5d9486', '#588f82', '#4d8276', '#406f6b', '#355d60'], motas: ['#2d5055', '#4d8276'], brizna: '#40706c', adornos: ['flor', mata(HELECHO), 'flor', 'roca', mata(HELECHO), 'flor'], altos: ['arbol', rizo(HELECHO), 'arbol', 'menhir', rizo(HELECHO), 'arbol'] },
	{ suelo: ['#9b6b7d', '#96667b', '#87586f', '#754a65', '#64405b'], motas: ['#cd6a52', '#5a3753'], brizna: '#77506a', adornos: ['hongo', mata(MATA_ROJA), mata(MATA_ROJA), 'hongo', 'roca', mata(MATA_ROJA)], altos: ['arbolRojo', 'tocon', 'arbolRojo', 'rama', 'arbolRojo', 'rama'] },
	{ suelo: ['#7786a9', '#7281a5', '#647297', '#566488', '#4a567a'], motas: ['#a991a4', '#435072'], brizna: '#566488', adornos: ['estrella', 'roca', mata(JUNCO), 'charco', 'roca', 'estrella'], altos: ['penon', 'arco', 'penon', 'lena', 'torre', 'penon'] },
	{ suelo: ['#586b9a', '#536595', '#454f80', '#363c69', '#282c54'], motas: ['#7fd6b0', '#23264a'], brizna: '#454f80', adornos: ['cristal', 'seta', 'guijarro', 'cristal', 'guijarro', 'seta'], altos: ['cristales', 'estalagmitas', 'setas', 'estalagmitas', 'cristales', 'estalagmitas'] },
	{ suelo: ['#738782', '#6b7f7c', '#5b6d70', '#4b5966', '#3b4557'], motas: ['#a37fb4', '#37414f'], brizna: '#556a68', adornos: ['junquitos', 'nenufar', 'junquitos', 'farolito', 'nenufar', 'junquitos'], altos: ['sauce', 'juncos', 'arcoRaices', 'sauce', 'juncos', 'juncos'] },
	{ suelo: ['#6b84b2', '#637caa', '#586e9c', '#4e5f8c', '#454f7c'], motas: ['#d9a56a', '#3f4872'], brizna: '#546894', adornos: ['pasto', 'piedrita', 'pasto', 'pluma', 'pasto', 'piedrita'], altos: ['pino', 'apiladas', 'banderin', 'pino', 'apiladas', 'pino'] },
	// El pueblo: el mismo prado, con la tierra pisada en el centro.
	{ suelo: ['#b7937f', '#ad8877', '#5d9486', '#4d8276', '#406f6b'], motas: ['#4d8276', '#5d9486'], brizna: '#9c7869', adornos: ['flor', mata(HELECHO), 'flor', 'flor', mata(HELECHO), 'roca'], altos: ['arbol', rizo(HELECHO), 'arbol', 'arbol', 'arbol', rizo(HELECHO)] },
	// Adentro de un arma: noche morada y piedras.
	{ suelo: ['#4a4378', '#443d70', '#3d3766', '#342e5a', '#2b264d'], motas: ['#8a6fd0', '#5a50a0'], brizna: '#5a50a0', adornos: ['roca', 'roca', 'estrella', 'roca', 'estrella', 'roca'], altos: ['menhir', 'cristales', 'estalagmitas', 'menhir', 'estalagmitas', 'cristales'] }
];
const sacar = (clave: string, h: Hacer, w: number, a: number) => {
	let c = sueltos.get(clave);
	if (c) return c;
	if (typeof h === 'string') { const d = abrir(h); c = estampar(d.color, d.ancho, d.alto).normal[0]; }
	else { const p = new Pincel(w, a); h(p); c = p.recorte(); }
	sueltos.set(clave, c);
	return c;
};
export const adorno = (z: number, n: number) => sacar(`ad${z}|${n}`, ZONAS_ARTE[z].adornos[n], 26, 22);
export const alto = (z: number, n: number) => sacar(`al${z}|${n}`, ZONAS_ARTE[z].altos[n], 40, 44);

/** Una pieza de Arais tal cual, para el pueblo, los portales y los encuentros. */
export const pieza = (n: Lamina) => sacar(`pieza-${n}`, n, 0, 0);
const VETAS = { madera: 'lena', piedra: 'roca', hierba: null } as const;
export const veta = (k: 'madera' | 'piedra' | 'hierba') => sacar(`veta-${k}`, VETAS[k] ?? ((p: Pincel) => { mata(['#4a7a3a', '#6fa84c', '#8fcf7a', '#b7e89a', '#e0f7c0'])(p); p.punto(6, 8, '#ffd34d', 3, 3).punto(14, 3, '#ffd34d', 3, 3).punto(19, 9, '#ffd34d', 3, 3); }), 26, 22);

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
export const PUEBLO = 6, ADENTRO = 7;
/** Cuánta espesura hay en un punto del mundo: 0 es claro para pelear, 1 es monte cerrado. */
export const espesura = (x: number, y: number, z = 0) => {
	if (z === PUEBLO) return Math.max(0, Math.min(1, (Math.hypot(x, y * 1.25) - 132 + suave(x, y, 30) * 50) / 90));
	const v = suave(x, y * 1.2, 190) * 0.7 + suave(x + 900, y * 1.2, 70) * 0.3;
	// La noche siempre empieza en un claro.
	return Math.max(0, Math.min(1, (v - 0.5) * 4)) * Math.min(1, Math.max(0, (Math.hypot(x, y * 1.3) - 90) / 60));
};
export const LOSA = 32;
/** Pinta en (x0, y0) un pedazo de suelo de 32 × 32 unidades. Sale de su posición, así que siempre encaja con el vecino. */
export function losa(x: CanvasRenderingContext2D, x0: number, y0: number, z: number, i: number, j: number) {
	const n = LOSA * FINO, { suelo, motas, brizna } = ZONAS_ARTE[z];
	const img = x.createImageData(n, n), tonos = suelo.map(rgb), puntos = motas.map(rgb);
	// Celdas de dos píxeles: bordes limpios, no ruido.
	for (let b = 0; b < LOSA; b++) for (let a = 0; a < LOSA; a++) {
		const u = i * LOSA + a, v = j * LOSA + b;
		const e = espesura(u, v, z) + (suave(u, v, 6) - 0.5) * 0.3;
		let t = tonos[e > 0.8 ? 4 : e > 0.5 ? 3 : e > 0.22 ? 2 : suave(u, v * 1.4, 38) > 0.55 ? 0 : 1];
		if (e > 0.2) { const m = ruido(u, v + 5000); if (m > 0.975) t = puntos[0]; else if (m < 0.03) t = puntos[1]; }
		for (let k = 0; k < 4; k++) {
			const d = ((b * 2 + (k >> 1)) * n + a * 2 + (k & 1)) * 4;
			img.data[d] = t[0]; img.data[d + 1] = t[1]; img.data[d + 2] = t[2]; img.data[d + 3] = 255;
		}
	}
	x.putImageData(img, x0, y0);
	// Una matita suelta de vez en cuando, para sentir que se avanza.
	if (ruido(i + 71, j - 13 + z) > 0.45) {
		const a = x0 + 8 + Math.floor(ruido(i, j + 300) * 40), b = y0 + 12 + Math.floor(ruido(i + 300, j) * 40);
		x.fillStyle = brizna;
		for (const [dx, dy, h] of [[0, 0, 2], [1, -2, 3], [4, -4, 6], [6, -1, 3], [8, -3, 5], [11, 0, 2]] as const) x.fillRect(a + dx, b + dy, 1.99 > h ? 1 : 2, h);
	}
}
