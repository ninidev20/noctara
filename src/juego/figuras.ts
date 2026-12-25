// Cada figura es una función de su pose: la misma receta da todos los cuadros.
import type { Especie, Personaje } from '../nucleo/datos';
import { elipse, hueso, Pincel, plano, TINTA, type Rampa } from './pincel';

/** Píxeles finos por unidad del mundo. */
export const FINO = 2;

export const R = {
	rojo: ['#4a1426', '#7d1f2e', '#b53136', '#e4543b', '#ff8a55', '#ffc185'],
	azul: ['#17203f', '#24376a', '#355a93', '#4f86bb', '#83b7d8'],
	cuero: ['#2a1a1c', '#4b2f2a', '#73493a', '#9d6b4c', '#c99567'],
	oro: ['#5a3414', '#93591c', '#cf8a2a', '#f3bd48', '#ffe68e'],
	piel: ['#7a3f3a', '#b3694f', '#dc9a72', '#f5c79c', '#ffe3c2'],
	noche: ['#0f0d1a', '#1b1629', '#2a2138', '#3b2f4b'],
	ciruela: ['#36133d', '#5c2360', '#8a3c86', '#b45fa8', '#d98fc6', '#f3c3e2'],
	cian: ['#173a4d', '#285c72', '#418399', '#68acb8', '#a0d3d2', '#d8f2e6'],
	musgo: ['#23291c', '#3d4530', '#5e6748', '#858d66', '#aeb28a', '#d6d6b4'],
	verde: ['#12331f', '#1f5534', '#33804a', '#58ab5d', '#93d17b', '#cdeea0'],
	brasa: ['#4c1518', '#88281f', '#c9462a', '#f77a3a', '#ffb05c', '#ffe39a'],
	acero: ['#222c3a', '#3d4c5d', '#647789', '#93a7b3', '#c5d3d6', '#f2f8f4'],
	violeta: ['#1f1840', '#362b6a', '#544497', '#7a67c2', '#a997e2', '#d9cdf7'],
	hueso: ['#54443f', '#8a7364', '#bfa88b', '#e5d5b4', '#fff6dd'],
	naranja: ['#5a2812', '#94481b', '#cf7628', '#f0a348', '#ffd083', '#fff0cc'],
	sombra: ['#120f26', '#211b42', '#352b63', '#50438a', '#7767b4'],
	hoja: ['#1a2f22', '#2c5138', '#467a4d', '#6ea263', '#a3c985'],
	polvo: ['#4a4132', '#756a4e', '#a3966e', '#cfc395', '#efe7c0']
} satisfies Record<string, Rampa>;

export interface Pose {
	/** Ciclo de 0 a 1. */
	t: number;
	anda: boolean;
	/** Ataque o aviso, de 0 a 1. */
	a: number;
	ojos: boolean;
}
const TAU = Math.PI * 2;

// ── Héroes: 44 × 46, pies en (22, 42), mirando a la derecha ──
interface Cuerpo { p: Pincel; x: number; y: number; paso: number; bote: number }
function piernas(p: Pincel, q: Pose, tela: Rampa, bota: Rampa, ancho = 3): Cuerpo {
	const s = q.anda ? Math.sin(q.t * TAU) : 0, c = q.anda ? Math.cos(q.t * TAU) : 0;
	const bote = q.anda ? Math.abs(s) * -1.6 : Math.sin(q.t * TAU) * 0.6;
	const x = 22, y = 30 + bote * 0.6;
	const pie = (f: number, alza: number, base: number, lejos: boolean) => {
		const px = x + base + f * 6, py = 41 - Math.max(0, alza) * 3.4;
		p.pinta(hueso(x + base * 0.7, y, 2.7, (x + base + px) / 2 + 0.8, (y + py) / 2, 2.4), tela, { luz: lejos ? -0.18 : 0 });
		p.pinta(hueso((x + base + px) / 2 + 0.8, (y + py) / 2, 2.4, px, py - 2, 2.2), bota, { luz: lejos ? -0.18 : 0 });
		p.pinta(hueso(px - 0.5, py - 0.8, 2, px + 2.4, py - 0.3, 1.6), bota, { luz: lejos ? -0.18 : 0.05 });
	};
	pie(-s, -c, ancho, true);
	pie(s, c, -ancho, false);
	return { p, x, y, paso: s, bote };
}
const aire = (q: Pose) => { const o = Math.sin(q.t * TAU); return { vuela: q.anda ? 1 : 0, o, b: (q.anda ? Math.abs(o) * -1.6 : o * 0.6) + 1 }; };
const ojos = (p: Pincel, x: number, y: number, abierto: boolean, c = '#fff6d0') => {
	if (abierto) p.punto(x, y, c, 2, 3).punto(x + 5, y, c, 2, 3).punto(x + 1, y + 1, TINTA, 1, 2).punto(x + 6, y + 1, TINTA, 1, 2);
	else p.punto(x, y + 1, c, 2, 1).punto(x + 5, y + 1, c, 2, 1);
};

function vera(q: Pose): Pincel {
	const p = new Pincel(44, 46);
	const { vuela, o, b } = aire(q);
	// Capa por detrás, con vuelo.
	p.pinta(plano([[24, 17 + b], [15, 18 + b], [9 - vuela * 3, 30 + b + o], [6 - vuela * 4 + o, 38 + b * 0.5], [11 - vuela * 2, 36 + b], [14, 40 - vuela * 2 + o], [18, 37], [22, 39], [27, 30]], 5), R.rojo, { luz: -0.16 });
	const { y } = piernas(p, q, R.azul, R.cuero);
	// Torso, cinturón y peto.
	p.pinta(plano([[16, 18 + b], [27, 18 + b], [28.5, y + 1], [15, y + 1]], 5), R.azul);
	p.pinta(plano([[20, 19 + b], [27, 19 + b], [28, y - 4], [20, y - 4]], 3), R.cuero, { luz: 0.06 });
	p.pinta(plano([[14.6, y - 3], [28.8, y - 3], [28.8, y], [14.6, y]], 2), R.cuero, { luz: -0.12 });
	p.pinta(plano([[21, y - 4], [25, y - 4], [25, y + 1], [21, y + 1]], 1.6), R.oro);
	// Hombro y broche.
	p.pinta(elipse(15.5, 21 + b, 4.6, 3.8), R.rojo);
	p.pinta(hueso(15.5, 23 + b, 2.2, 15 + q.a * 6, 28 + b - q.a * 3, 2), R.azul);
	p.pinta(elipse(15.2 + q.a * 7, 29.4 + b - q.a * 4, 2.1, 2.1), R.piel);
	// Capucha: punta caída hacia atrás, abertura oscura y borde iluminado.
	p.pinta(plano([[13, 19 + b], [11.5, 11 + b], [15, 5 + b], [21, 1.5 + b], [13 - vuela, -0.5 + b + o * 0.5], [23, 0.5 + b], [29, 4 + b], [32, 10 + b], [31, 18 + b], [26, 21 + b], [18, 21.5 + b]], 7), R.rojo);
	p.pinta(elipse(25, 12.5 + b, 6.8, 6.6), R.rojo, { luz: 0.2 });
	p.pinta(elipse(25.8, 13 + b, 5.6, 5.4), R.noche, { tono: 1 });
	p.pinta(elipse(26.8, 14.4 + b, 4.4, 3.8), R.piel, { luz: -0.3, suave: true });
	p.pinta(plano([[20.6, 8.6 + b], [30.8, 8.6 + b], [31, 11.4 + b], [21, 11.8 + b]], 2), R.noche, { tono: 0, encima: true });
	ojos(p, 23, 12 + b, q.ojos);
	// Bufanda sobre el pecho.
	p.pinta(plano([[17, 18.5 + b], [28.5, 18 + b], [27, 22.5 + b], [19, 22.5 + b]], 2.4), R.rojo, { luz: 0.06 });
	p.pinta(elipse(23, 21 + b, 1.8, 1.8), R.oro, { luz: 0.1 });
	return p;
}

// ── Rey Murmullo: 104 × 92, pies en (52, 88) ──
function rey(q: Pose): Pincel {
	const p = new Pincel(104, 92, 5);
	const o = Math.sin(q.t * TAU), k = o * 1.4 + q.a * -3;
	const cx = 52, base = 86;
	for (const s of [-1, 1]) {
		const alza = q.anda ? Math.max(0, s * o) * -4 : 0;
		p.pinta(elipse(cx + s * 21, base - 3 + alza, 11, 6), R.ciruela, { luz: -0.2 });
		for (let i = 0; i < 3; i++) p.pinta(hueso(cx + s * 21 - 6 + i * 6, base - 1 + alza, 1.6, cx + s * 21 - 6 + i * 6, base + 2.5 + alza, 0.8), R.hueso);
	}
	// Manto real detrás.
	p.pinta(plano([[20, 44 + k], [84, 44 + k], [96 + o * 2, 80], [86, 84], [78, 80], [68, 85], [52, 81], [36, 85], [26, 80], [18, 84], [8 - o * 2, 80]], 9), R.rojo, { luz: -0.18 });
	// Cuerpo en dos masas, con barriga más clara.
	p.pinta(elipse(cx, 60 + k * 0.4, 36, 25 - k * 0.3), R.ciruela);
	p.pinta(elipse(cx, 45 + k, 32, 25), R.ciruela, { suave: true });
	p.pinta(elipse(cx, 70 + k * 0.3, 21, 13), R.ciruela, { luz: 0.16, suave: true });
	// Brazos con garras.
	for (const s of [-1, 1]) {
		const alza = q.a * 16;
		p.pinta(hueso(cx + s * 31, 55 + k, 7.5, cx + s * 40, 68 + k - alza, 6.4), R.ciruela);
		p.pinta(elipse(cx + s * 41, 72 + k - alza, 7, 6.4), R.ciruela, { luz: 0.05 });
		for (let i = -1; i <= 1; i++) p.pinta(hueso(cx + s * 41 + i * 4.4, 76 + k - alza, 1.8, cx + s * 41 + i * 5.2, 81 + k - alza, 0.6), R.hueso);
	}
	// Cuello de armiño.
	for (let i = -5; i <= 5; i++) p.pinta(elipse(cx + i * 6.2, 63 + k * 0.7 - Math.abs(i) * 1.7, 4.4, 4), R.hueso, { luz: 0.08 });
	for (let i = -4; i <= 4; i += 2) p.punto(cx + i * 6.2 - 0.5, 63 + k * 0.7 - Math.abs(i) * 1.7, '#3a1838', 2, 3);
	// Cuernos.
	for (const s of [-1, 1]) {
		p.pinta(hueso(cx + s * 25, 29 + k, 6, cx + s * 34, 19 + k, 4), R.ciruela, { luz: -0.08 });
		p.pinta(hueso(cx + s * 34, 19 + k, 4, cx + s * 33, 8 + k, 1), R.hueso);
	}
	// Boca de lado a lado: labio, encías, dientes y lengua.
	const abre = 5.5 + q.a * 5 + Math.max(0, o) * 0.8;
	p.pinta(elipse(cx, 54 + k, 23, abre + 2.4), R.ciruela, { luz: -0.22 });
	p.pinta(elipse(cx, 54 + k, 20.5, abre), R.noche, { tono: 0 });
	p.pinta(elipse(cx + 2, 57 + k + q.a * 2, 10, abre * 0.5), R.rojo, { encima: true });
	for (let i = -4; i <= 4; i++) {
		const x = cx + i * 4.3, h = (Math.abs(i) === 3 ? 6 : 3.4) * (1 - Math.abs(i) * 0.05), arco = Math.sqrt(1 - (i * 4.3 / 21) ** 2) * abre;
		p.pinta(plano([[x - 1.9, 54 + k - arco], [x + 1.9, 54 + k - arco], [x, 54 + k - arco + h]], 1.4), R.hueso, { luz: 0.1 });
		if (i % 2) p.pinta(plano([[x - 1.6, 54 + k + arco], [x + 1.6, 54 + k + arco], [x, 54 + k + arco - 3]], 1.4), R.hueso);
	}
	// Ojos de distinto humor.
	for (const s of [-1, 1]) {
		const x = cx + s * 13, y = 38 + k;
		p.pinta(elipse(x, y, 9, 8), R.ciruela, { luz: -0.24 });
		if (!q.ojos) { p.punto(x - 7, y + 1, '#36133d', 14, 2); continue; }
		p.pinta(elipse(x, y, 7.4, 6.6), ['#7f8f2c', '#b9cc45', '#e4f26e', '#f8ffb0'], { luz: 0.1 });
		p.pinta(elipse(x + 1.6, y + 0.6, 2.2, 4.6), R.noche, { tono: 0 });
		p.punto(x - 2, y - 4, '#ffffff', 3, 2);
		// Ceja: sube al amenazar.
		p.pinta(hueso(x - s * 8, y - 3 - q.a * 1, 2.6, x + s * 9, y - 9 + q.a * -1, 2), R.ciruela, { luz: -0.06 });
	}
	p.punto(cx - 3, 46 + k, '#5c2360', 2, 2).punto(cx + 1, 46 + k, '#5c2360', 2, 2);
	// Corona ladeada con gemas.
	const cy = 22 + k;
	p.pinta(plano([[31, cy + 2], [28, cy - 15], [38, cy - 6], [43, cy - 19], [51, cy - 7], [59, cy - 20], [64, cy - 7], [75, cy - 16], [73, cy + 2]], 4), R.oro);
	p.pinta(plano([[30, cy - 1], [74, cy - 1], [73, cy + 5], [31, cy + 5]], 2.6), R.oro, { luz: 0.12 });
	for (const [x, r] of [[38, R.cian], [52, R.rojo], [66, R.cian]] as const) p.pinta(elipse(x, cy + 2, 2.8, 2.4), r, { luz: 0.15 });
	for (const [x, y] of [[28, -16], [43, -20], [59, -21], [75, -17]]) p.pinta(elipse(x, cy + y, 2, 2), R.oro, { luz: 0.2 });
	return p;
}


function olmo(q: Pose): Pincel {
	const p = new Pincel(48, 46, 2);
	const { o, b } = aire(q);
	const { y } = piernas(p, q, R.cuero, R.acero, 4.6);
	// Barril de armadura y capa de musgo.
	p.pinta(plano([[10, 19 + b], [31, 18 + b], [34, y + 2], [8, y + 2]], 8), R.verde, { luz: -0.12 });
	p.pinta(elipse(22, 25 + b, 11, 9), R.acero);
	p.pinta(hueso(22, 18 + b, 1, 22, 33 + b, 1), R.acero, { luz: -0.25, encima: true });
	p.pinta(plano([[9, y - 3], [34, y - 3], [34, y + 1], [9, y + 1]], 2), R.cuero);
	p.pinta(elipse(23, y - 1, 3, 3), R.oro);
	for (const [x, g] of [[11, 0], [33, 0.02]] as const) {
		p.pinta(hueso(x, 24 + b, 4, x + (x > 20 ? 1 + q.a * 4 : -1), 31 + b - q.a * 3, 3.4), R.piel, { luz: -0.05 });
		p.pinta(elipse(x + (x > 20 ? 1.4 + q.a * 5 : -1), 32 + b - q.a * 3, 3.4, 3.2), R.cuero);
		p.pinta(elipse(x, 20.5 + b, 6, 5), R.verde, { luz: g + 0.04 });
		p.punto(x - 2, 18 + b, '#cdeea0', 2, 1);
	}
	// Barba trenzada que se mece.
	p.pinta(plano([[14, 15 + b], [31, 15 + b], [30, 24 + b], [25 + o * 0.6, 31 + b], [22, 28 + b], [18 + o * 0.6, 30 + b], [14, 23 + b]], 4), R.hueso);
	p.pinta(elipse(25 + o * 0.6, 29 + b, 1.6, 1.4), R.oro);
	p.pinta(elipse(24, 12 + b, 8.6, 6), R.piel);
	p.pinta(elipse(28, 14.4 + b, 2.4, 2), R.piel, { luz: 0.16 });
	ojos(p, 23, 12 + b, q.ojos, '#ffffff');
	p.pinta(hueso(18, 17 + b, 2, 31, 17 + b, 2), R.hueso, { luz: 0.08 });
	// Casco con cuernos.
	p.pinta(plano([[13, 11 + b], [14, 5 + b], [19, 1.5 + b], [27, 1.5 + b], [32, 5 + b], [33, 10.5 + b]], 6), R.acero, { luz: 0.02 });
	p.pinta(plano([[12.4, 8 + b], [33.4, 8 + b], [33.6, 11 + b], [12.4, 11.6 + b]], 1.8), R.oro);
	p.pinta(hueso(13, 7 + b, 2.6, 7, 4 + b, 2), R.hueso).pinta(hueso(7, 4 + b, 2, 6, 0.6 + b, 0.6), R.hueso);
	p.pinta(hueso(33, 7 + b, 2.6, 39, 4 + b, 2), R.hueso).pinta(hueso(39, 4 + b, 2, 41, 0.6 + b, 0.6), R.hueso);
	return p;
}
function iria(q: Pose): Pincel {
	const p = new Pincel(46, 50, 5);
	const { vuela, o, b: b0 } = aire(q), b = b0 + 4;
	const s = q.anda ? o * 2 : 0;
	// Botitas que asoman bajo la túnica.
	p.pinta(hueso(19 - s, 43.5, 2.2, 22 - s, 44, 1.8), R.cuero, { luz: -0.1 }).pinta(hueso(25 + s, 43.5, 2.2, 28 + s, 44, 1.8), R.cuero);
	// Pelo largo por detrás.
	p.pinta(plano([[14, 14 + b], [24, 13 + b], [23, 28 + b], [15 - vuela * 2, 33 + b + o], [10 - vuela * 3, 31 + b + o]], 4), R.hueso, { luz: -0.12 });
	// Túnica acampanada con ribete.
	p.pinta(plano([[17, 19 + b], [28, 19 + b], [31, 30 + b], [36 - s * 0.4, 42], [30, 43.5], [23, 42], [16, 43.5], [10 - vuela * 2 - s * 0.4, 42], [14, 30 + b]], 7), R.violeta);
	p.pinta(plano([[11 - vuela * 2, 39], [35.4, 39], [36.4, 42.5], [30, 44], [23, 42.6], [16, 44], [9 - vuela * 2, 42.5]], 2), R.oro, { encima: true });
	p.pinta(plano([[21, 20 + b], [26, 20 + b], [28, 38], [20, 38]], 2.4), R.violeta, { luz: 0.18 });
	p.pinta(hueso(15.5, 27.6 + b, 1.5, 30, 27.6 + b, 1.5), R.oro);
	for (const [x, y] of [[23.5, 31 + b], [23, 35]] as const) p.punto(x, y, '#ffe68e', 2, 2);
	// Mangas anchas.
	p.pinta(hueso(17, 21 + b, 2.6, 14.5 + q.a * 9, 28 + b - q.a * 5, 4), R.violeta, { luz: 0.02 });
	p.pinta(elipse(14.4 + q.a * 11, 30.4 + b - q.a * 6, 2, 2), R.piel);
	// Cara y flequillo.
	p.pinta(elipse(24, 14 + b, 6.6, 6), R.piel, { luz: 0.04 });
	p.pinta(plano([[17, 9 + b], [29, 9 + b], [28, 12 + b], [24, 11 + b], [21, 15 + b], [19, 20 + b], [16, 20 + b]], 2.6), R.hueso);
	ojos(p, 23, 12.6 + b, q.ojos, '#ffffff');
	if (q.ojos) p.punto(24, 14 + b, '#362b6a', 1, 2).punto(29, 14 + b, '#362b6a', 1, 2);
	p.punto(26, 17.4 + b, '#b3694f', 2, 1);
	// Sombrero de ala ancha y punta quebrada.
	p.pinta(plano([[16, 9 + b], [18, 1 + b], [21, -4 + b], [16 - vuela + o * 0.6, -4 + b], [13 - vuela + o * 0.6, -1.4 + b], [15 - vuela, -5 + b], [23, -5.6 + b], [28, 1 + b], [30, 9 + b]], 5), R.violeta);
	p.pinta(elipse(23, 9.4 + b, 15.5, 3.6, -0.04), R.violeta, { luz: 0.04 });
	p.pinta(plano([[15.6, 5 + b], [30, 5 + b], [30.6, 8.4 + b], [15, 8.6 + b]], 1.8), R.oro);
	p.pinta(elipse(24, 6.8 + b, 2.2, 2.2), R.cian, { luz: 0.14 });
	return p;
}
function tizo(q: Pose): Pincel {
	const p = new Pincel(48, 46, 2);
	const { vuela, o, b } = aire(q);
	// Cola espesa con punta blanca.
	p.pinta(hueso(17, 30 + b, 3, 8 - vuela * 2, 29 + b + o * 2, 5.4), R.naranja, { luz: -0.06 });
	p.pinta(hueso(8 - vuela * 2, 29 + b + o * 2, 5.4, 4 - vuela, 22 + b + o * 3, 2), R.hueso, { luz: 0.05 });
	const { y } = piernas(p, q, R.noche, R.naranja);
	p.pinta(plano([[17, 19 + b], [28, 19 + b], [29, y + 1], [16, y + 1]], 5), R.noche, { luz: 0.18 });
	p.pinta(plano([[17, 20 + b], [21, 20 + b], [29, y - 3], [26, y]], 2), R.cuero);
	p.pinta(plano([[15.6, y - 3], [29, y - 3], [29, y], [15.6, y]], 1.6), R.cuero, { luz: -0.1 });
	p.pinta(hueso(16.5, 22 + b, 2.6, 15.5 + q.a * 9, 28 + b - q.a * 4, 2.2), R.noche, { luz: 0.2 });
	p.pinta(elipse(15.4 + q.a * 10, 29.6 + b - q.a * 5, 2.4, 2.2), R.naranja);
	// Cabeza de zorro con hocico.
	p.pinta(plano([[15, 8 + b], [13, -0.6 + b], [22, 4 + b]], 3), R.naranja, { luz: -0.12 });
	p.pinta(plano([[16, 6 + b], [15, 2 + b], [19.6, 4.6 + b]], 2), R.noche, { luz: 0.1 });
	p.pinta(elipse(23, 12 + b, 9, 7.6), R.naranja);
	p.pinta(plano([[23, 6 + b], [29, -1 + b], [31, 8 + b]], 3), R.naranja, { luz: 0.05 });
	p.pinta(plano([[25.4, 5 + b], [28.6, 1.6 + b], [29.4, 7 + b]], 2), R.noche, { luz: 0.1 });
	p.pinta(plano([[20, 13 + b], [30, 12 + b], [36.5, 15.6 + b], [31, 19 + b], [22, 19.6 + b]], 3.4), R.hueso, { luz: 0.08 });
	p.pinta(elipse(35.6, 14.8 + b, 1.6, 1.4), R.noche, { tono: 0 });
	p.punto(29, 17.6 + b, '#8a7364', 4, 1);
	if (q.ojos) p.punto(23, 10 + b, '#ffe39a', 3, 3).punto(24, 10 + b, TINTA, 1, 3).punto(29, 10 + b, '#ffe39a', 3, 2).punto(30, 10 + b, TINTA, 1, 2);
	else p.punto(23, 11 + b, '#5a2812', 3, 1).punto(29, 11 + b, '#5a2812', 3, 1);
	// Pañuelo con puntas al viento.
	p.pinta(plano([[17, 20 + b], [8 - vuela * 3, 19 + b + o * 1.4], [10 - vuela * 2, 23 + b + o], [6 - vuela * 3, 26 + b + o * 1.6], [18, 24 + b]], 3), R.rojo, { luz: -0.06 });
	p.pinta(plano([[15.5, 18.6 + b], [30, 18.4 + b], [28.6, 23 + b], [17, 23.4 + b]], 2.6), R.rojo, { luz: 0.05 });
	return p;
}

// ── La horda ──
const brillo = (p: Pincel, x: number, y: number) => p.punto(x, y, '#ffffff', 1, 1);

function murmullo(q: Pose): Pincel {
	const p = new Pincel(34, 32, 2);
	const o = Math.sin(q.t * TAU), s = o * 1.2 + q.a * 3;
	for (const d of [-1, 1]) p.pinta(elipse(17 + d * 6 + (q.anda ? d * o : 0), 27, 3.4, 2.4), R.ciruela, { luz: -0.2 });
	for (const d of [-1, 1]) p.pinta(hueso(17 + d * 8, 11 + s, 3.4, 17 + d * 11.5, 3 + s, 1), R.ciruela, { luz: -0.05 });
	p.pinta(elipse(17, 17.5 + s * 0.6, 12.6 + s * 0.4, 10.6 - s * 0.6), R.ciruela);
	p.pinta(elipse(17, 22 + s * 0.4, 8, 5), R.ciruela, { luz: 0.14, suave: true });
	for (const d of [-1, 1]) p.pinta(hueso(17 + d * 11.6, 18 + s, 2, 17 + d * 13.6, 22 + s - q.a * 7, 1.6), R.ciruela);
	const y = 14 + s;
	for (const d of [-1, 1]) {
		if (!q.ojos) { p.punto(17 + d * 5 - 2, y + 1, '#36133d', 5, 1); continue; }
		p.pinta(elipse(17 + d * 5, y, 3.6, 3.4), ['#8fa22f', '#cfe04f', '#eef77c', '#fbffc4'], { luz: 0.14 });
		p.punto(17 + d * 5 + 0.4, y - 1, TINTA, 2, 3);
		brillo(p, 17 + d * 5 - 2, y - 2);
	}
	p.pinta(elipse(17, 21.4 + s, 6.4, 2.2 + q.a * 1.6), R.noche, { tono: 0 });
	for (const x of [-4.4, -1, 2.4]) p.punto(17 + x, 19.6 + s, '#fff6dd', 2, 2);
	p.punto(15, 22.6 + s, '#e5d5b4', 1, 1).punto(19, 22.6 + s, '#e5d5b4', 1, 1);
	return p;
}
function zarpa(q: Pose): Pincel {
	const p = new Pincel(48, 32);
	const f = q.t * TAU, o = Math.sin(f), e = q.a * 3;
	const pata = (x: number, fase: number, lejos: boolean) => {
		const s = q.anda ? Math.sin(f + fase) * 5 : 0, al = q.anda ? Math.max(0, Math.cos(f + fase)) * 3 : 0, l = { luz: lejos ? -0.2 : 0 };
		p.pinta(hueso(x, 19 + e, 3, x + s * 0.5 - 1, 24, 2), R.cian, l);
		p.pinta(hueso(x + s * 0.5 - 1, 24, 2, x + s, 28 - al, 1.6), R.cian, l);
		p.pinta(hueso(x + s, 28 - al, 1.5, x + s + 2.6, 28.4 - al, 1), R.hueso, l);
	};
	pata(15, Math.PI, true);
	pata(31, 0.4, true);
	p.pinta(hueso(12, 15 + e, 2.6, 4, 9 + o * 2, 1.6), R.cian).pinta(hueso(4, 9 + o * 2, 1.6, 2, 5 + o * 3, 0.7), R.cian);
	p.pinta(hueso(14, 16 + e, 5.4, 31, 15 + e, 6.4), R.cian);
	p.pinta(hueso(16, 19.6 + e, 2.4, 30, 20 + e, 3), R.hueso, { luz: -0.04, encima: true });
	for (let i = 0; i < 5; i++) p.pinta(plano([[14 + i * 4, 12 + e], [15 + i * 4, 6.6 + e + (i % 2)], [18 + i * 4, 11 + e]], 1.6), R.cian, { luz: -0.14 });
	pata(12, 0, false);
	pata(29, Math.PI + 0.4, false);
	// Cabeza larga y dentada.
	const y = 13 + e + o * 0.6;
	p.pinta(plano([[31, y - 3], [30, y - 11], [36, y - 5]], 2), R.cian, { luz: -0.12 }).pinta(plano([[36, y - 4], [37.6, y - 11], [40, y - 3]], 2), R.cian);
	p.pinta(elipse(36, y, 6.6, 5.6), R.cian, { luz: 0.03 });
	p.pinta(plano([[37, y - 3], [46.6, y - 0.4], [46, y + 2], [37, y + 3]], 2.4), R.cian, { luz: 0.06 });
	p.pinta(plano([[36, y + 3], [45, y + 3 + q.a * 2], [43, y + 5.4 + q.a * 3], [35, y + 5.4]], 1.8), R.cian, { luz: -0.12 });
	p.punto(40, y + 2.4, '#fff6dd', 1, 2).punto(43, y + 2, '#fff6dd', 1, 2).punto(45, y + 1, TINTA, 2, 1);
	if (q.ojos) p.punto(37, y - 2, '#ffe14d', 3, 2).punto(39, y - 2, TINTA, 1, 2); else p.punto(37, y - 1, '#173a4d', 3, 1);
	return p;
}
function escupidor(q: Pose): Pincel {
	const p = new Pincel(38, 32);
	const o = Math.sin(q.t * TAU), s = o * 0.9;
	for (const d of [-1, 1]) {
		p.pinta(elipse(19 + d * 10, 23, 5, 5), R.verde, { luz: -0.1 });
		p.pinta(hueso(19 + d * 11, 27, 2, 19 + d * 15, 28, 1.6), R.verde);
	}
	p.pinta(elipse(19, 18 + s * 0.5, 12.6, 9.8), R.verde);
	// Papada que se infla antes de escupir.
	p.pinta(elipse(19, 23 + s * 0.4, 9 + q.a * 2.4, 5 + q.a * 3), ['#7a6a2c', '#b3a34a', '#dcd07a', '#f5f0b8'], { luz: 0.1 });
	for (const [x, y] of [[11, 14], [26, 13], [22, 10], [14, 10]]) p.pinta(elipse(x, y + s * 0.5, 1.6, 1.4), R.verde, { luz: 0.2 });
	for (const d of [-1, 1]) {
		p.pinta(elipse(19 + d * 6.6, 8.6 + s, 4.6, 4.6), R.verde, { luz: 0.04 });
		if (!q.ojos) { p.punto(19 + d * 6.6 - 3, 9 + s, '#12331f', 6, 1); continue; }
		p.pinta(elipse(19 + d * 6.6, 8.4 + s, 3.2, 3.2), R.brasa, { luz: 0.2 });
		p.punto(19 + d * 6.6 - 2.4, 8 + s, TINTA, 5, 1);
	}
	p.pinta(elipse(19, 17.4 + s, 3 + q.a * 1.6, 2 + q.a * 2), R.noche, { tono: 0 });
	if (q.a > 0.3) p.pinta(elipse(19, 17.6 + s, 2.6 * q.a, 2.4 * q.a), R.brasa, { luz: 0.2 });
	return p;
}
function saltarin(q: Pose): Pincel {
	const p = new Pincel(38, 38, 2);
	const o = Math.sin(q.t * TAU), e = q.a * 6 + o * 0.8;
	for (const d of [-1, 1]) {
		p.pinta(hueso(19 + d * 6, 22 + e, 3.6, 19 + d * 14, 19 + e * 1.2, 2.6), R.cian, { luz: -0.08 });
		p.pinta(hueso(19 + d * 14, 19 + e * 1.2, 2.4, 19 + d * 10, 32, 1.8), R.cian);
		p.pinta(hueso(19 + d * 9, 33.4, 2, 19 + d * 15, 34, 1.6), R.cian, { luz: 0.04 });
	}
	for (const d of [-1, 1]) p.pinta(hueso(19 + d * 5, 10 + e, 2.4, 19 + d * 8 + o, 1.4 + e, 1), R.cian, { luz: -0.04 });
	p.pinta(elipse(19, 17 + e, 9.4, 9), R.cian);
	p.pinta(elipse(19, 21 + e, 6, 4.6), R.hueso, { luz: 0.02 });
	if (q.ojos) for (const d of [-1, 1]) {
		p.pinta(elipse(19 + d * 4, 13.6 + e, 3.2, 3.2), R.oro, { luz: 0.18 });
		p.punto(19 + d * 4 - 0.6, 12.6 + e, TINTA, 2, 3);
	} else for (const d of [-1, 1]) p.punto(19 + d * 4 - 2, 14 + e, '#173a4d', 4, 1);
	p.punto(16, 19 + e, TINTA, 7, 1).punto(16, 20 + e, '#fff6dd', 1, 2).punto(22, 20 + e, '#fff6dd', 1, 2);
	return p;
}
function mole(q: Pose): Pincel {
	const p = new Pincel(72, 64, 4);
	const o = Math.sin(q.t * TAU), k = o * 1 - q.a * 3;
	for (const d of [-1, 1]) {
		const s = q.anda ? Math.max(0, d * o) * -4 : 0;
		p.pinta(hueso(36 + d * 11, 48, 7, 36 + d * 12, 57 + s, 6.4), R.musgo, { luz: -0.14 });
		p.pinta(elipse(36 + d * 13, 58.4 + s, 8, 3.6), R.musgo, { luz: -0.04 });
	}
	p.pinta(elipse(36, 36 + k * 0.5, 23, 20), R.musgo);
	// Placas de piedra en la espalda y musgo que cuelga.
	for (const [x, y, r] of [[20, 17, 8], [33, 11, 9.4], [47, 15, 8.4], [27, 22, 6], [42, 22, 6.4]] as const) p.pinta(elipse(x, y + k, r, r * 0.74, x / 60 - 0.6), R.polvo, { luz: -0.06 });
	for (const [x, y] of [[16, 20], [30, 14], [44, 18], [52, 22]] as const) p.pinta(plano([[x, y + k], [x + 9, y + k], [x + 6, y + 6 + k], [x + 3, y + 4 + k], [x + 1, y + 8 + k]], 2), R.hoja, { luz: 0.02 });
	// Brazos que llegan al suelo.
	for (const d of [-1, 1]) {
		const al = q.a * 15 + (q.anda ? d * o * 1.6 : 0);
		p.pinta(hueso(36 + d * 21, 29 + k, 8, 36 + d * 27, 44 + k - al, 6.4), R.musgo);
		p.pinta(elipse(36 + d * 27.6, 50 + k - al * 1.2, 7.6, 7), R.polvo, { luz: -0.02 });
		for (let i = -1; i <= 1; i++) p.pinta(elipse(36 + d * 27.6 + i * 4.6, 55 + k - al * 1.2, 2.4, 2.4), R.musgo);
	}
	// Cara hundida.
	p.pinta(elipse(36, 34 + k, 13, 9.4), R.musgo, { luz: -0.2 });
	p.pinta(hueso(26, 29 + k, 2.6, 46, 29 + k, 2.6), R.polvo, { luz: 0.02 });
	if (q.ojos) for (const d of [-1, 1]) p.pinta(elipse(36 + d * 5.6, 33 + k, 2.8, 2), R.brasa, { luz: 0.28 }); else p.punto(28, 33 + k, '#23291c', 5, 1).punto(39, 33 + k, '#23291c', 5, 1);
	p.pinta(elipse(36, 39 + k, 8, 2.4 + q.a * 2), R.noche, { tono: 0 });
	for (const x of [-6, 4.4]) p.pinta(plano([[36 + x, 41.6 + k], [38 + x, 41.6 + k], [37 + x, 35.4 + k]], 1), R.hueso);
	return p;
}
function hinchado(q: Pose): Pincel {
	const p = new Pincel(42, 42, 4);
	const o = Math.sin(q.t * TAU), i = q.a * 3.4 + o * 0.5;
	for (const d of [-1, 1]) p.pinta(hueso(21 + d * 5, 33, 2, 21 + d * 6 + (q.anda ? d * o * 2 : 0), 37, 1.8), R.brasa, { luz: -0.2 });
	p.pinta(elipse(21, 23, 13 + i, 12 + i * 0.8), R.brasa, { luz: q.a * 0.2 });
	// Costuras a punto de ceder.
	for (const [x, y] of [[10, 18], [30, 27], [14, 30], [29, 15]] as const) p.punto(x, y, '#ffe39a', 3, 1).punto(x + 1, y + 1, '#ffe39a', 1, 2);
	for (const d of [-1, 1]) p.pinta(elipse(21 + d * (12.6 + i), 25, 2.6, 2), R.brasa);
	if (q.ojos) for (const d of [-1, 1]) { p.pinta(elipse(21 + d * 5, 20, 3.4, 3.8), R.hueso, { luz: 0.2 }); p.punto(21 + d * 5 - d * 0.6, 19, TINTA, 2, 3); } else p.punto(13, 20, '#4c1518', 5, 1).punto(24, 20, '#4c1518', 5, 1);
	p.pinta(elipse(21, 28, 6.4, 2.6), R.noche, { tono: 0 });
	for (const x of [-4, -1, 2]) p.punto(21 + x, 26, '#fff6dd', 2, 2);
	// Mecha encendida.
	p.pinta(elipse(21, 11 - i * 0.7, 3.4, 2), R.acero, { luz: -0.06 }).pinta(hueso(21, 10 - i * 0.7, 1.1, 25, 5 - i * 0.6, 0.8), R.hueso);
	p.pinta(elipse(25.6, 3.8 - i * 0.6, 1.8 + Math.abs(o) + q.a, 2 + Math.abs(o)), ['#f77a3a', '#ffb05c', '#fff0b0'], { luz: 0.3 });
	return p;
}
function escudero(q: Pose): Pincel {
	const p = new Pincel(38, 42);
	const o = Math.sin(q.t * TAU), k = o * 0.6 + q.a * 1.6, s = q.anda ? o * 2.4 : 0;
	for (const d of [-1, 1]) p.pinta(hueso(19 + d * 4, 31, 3, 19 + d * 4.4 + d * s, 37, 2.6), R.acero, { luz: d < 0 ? 0 : -0.14 }), p.pinta(elipse(20 + d * 4.4 + d * s, 38, 3.8, 1.8), R.acero, { luz: -0.06 });
	p.pinta(plano([[10, 18 + k], [28, 18 + k], [29, 33], [22, 31], [19, 34], [16, 31], [9, 33]], 5), R.ciruela);
	p.pinta(elipse(19, 21 + k, 8, 5.4), R.acero);
	for (const d of [-1, 1]) p.pinta(elipse(19 + d * 9.6, 19.4 + k, 4, 3.6), R.acero, { luz: 0.05 });
	// Yelmo cerrado con penacho.
	p.pinta(plano([[17, 5 + k], [10, 1 + k], [5 + o, 3 + k], [8 + o, 8 + k], [14, 8 + k]], 3), R.rojo);
	p.pinta(plano([[11, 17 + k], [11, 9 + k], [15, 4.4 + k], [23, 4.4 + k], [27, 9 + k], [27, 17 + k], [22, 20 + k], [16, 20 + k]], 5), R.acero, { luz: 0.02 });
	p.pinta(plano([[13, 10.6 + k], [26.6, 10.6 + k], [26.6, 13.8 + k], [13, 13.8 + k]], 1), R.noche, { tono: 0 });
	if (q.ojos) p.punto(16, 11 + k, '#ffb05c', 3, 2).punto(22, 11 + k, '#ffb05c', 3, 2);
	p.pinta(hueso(19.6, 5 + k, 1.1, 19.6, 19 + k, 1.1), R.oro, { luz: 0.02 });
	return p;
}
function polilla(q: Pose): Pincel {
	const p = new Pincel(50, 36, 9);
	const f = Math.sin(q.t * TAU), al = 0.35 + (f + 1) * 0.34;
	for (const d of [-1, 1]) {
		const X = (x: number) => 25 + d * x * (0.55 + al * 0.5), Y = (y: number) => 17 + (y - 17) * al - f * 3;
		p.pinta(plano([[X(2), 18], [X(13), Y(24)], [X(17), Y(33)], [X(9), Y(33)], [X(2), 24]], 4), R.polvo, { luz: -0.14 });
		p.pinta(plano([[X(2), 13], [X(12), Y(2)], [X(22), Y(3)], [X(21), Y(16)], [X(13), Y(23)], [X(2), 20]], 5), R.polvo);
		p.pinta(elipse(X(14.6), Y(11.4), 4 * (0.6 + al * 0.4), 4 * al), R.brasa, { encima: true });
		p.pinta(elipse(X(14.6), Y(11.4), 1.8, 1.8 * al), R.noche, { tono: 0, encima: true });
	}
	p.pinta(elipse(25, 21, 3.6, 7.6), R.hueso);
	for (const y of [20, 23, 26]) p.punto(22, y, '#8a7364', 6, 1);
	p.pinta(elipse(25, 12, 4.4, 4), R.hueso, { luz: 0.06 });
	for (const d of [-1, 1]) {
		p.pinta(hueso(25 + d * 2, 9, 0.9, 25 + d * 7, 2.6, 0.7), R.polvo);
		if (q.ojos) p.pinta(elipse(25 + d * 2.4, 12.4, 1.9, 2.2), R.rojo, { luz: 0.1 });
	}
	return p;
}
function llamador(q: Pose): Pincel {
	const p = new Pincel(42, 52, 9);
	const o = Math.sin(q.t * TAU), k = o * 1.2 - q.a * 3;
	// Túnica deshilachada que flota.
	p.pinta(plano([[14, 22 + k], [27, 22 + k], [33, 44 + o], [29, 41], [27, 47 - o], [23, 42], [20, 48 + o], [16, 42], [12, 47], [8 + o, 43]], 7), R.violeta, { luz: -0.06 });
	p.pinta(plano([[19, 24 + k], [23, 24 + k], [24.5, 42], [18, 42]], 2), R.violeta, { luz: 0.16 });
	for (const y of [28, 33, 38]) p.punto(20, y + k * 0.6, '#d8f26b', 3, 1).punto(21, y - 1 + k * 0.6, '#d8f26b', 1, 3);
	// Capucha puntiaguda.
	p.pinta(plano([[10, 24 + k], [12, 12 + k], [18, 5 + k], [24 + o * 0.6, 0.6 + k], [25, 6 + k], [30, 13 + k], [32, 24 + k], [21, 28 + k]], 7), R.violeta);
	p.pinta(elipse(21.4, 17 + k, 6.4, 6.6), R.noche, { tono: 0 });
	if (q.ojos) for (const d of [-1, 1]) p.pinta(elipse(21.4 + d * 2.8, 16.4 + k, 1.7, 2 + q.a), ['#cfe04f', '#f6ffb0'], { luz: 0.3 });
	// Vara con cencerro.
	const m = q.a * -7;
	p.pinta(hueso(34, 46 + m, 1.2, 35.4, 11 + m, 1.2), R.cuero).pinta(hueso(35.4, 11 + m, 1.4, 29, 8 + m, 1), R.cuero);
	p.pinta(plano([[27 + o, 10 + m], [31 + o, 10 + m], [33 + o, 17 + m], [25 + o, 17 + m]], 2.4), R.oro).punto(28.4 + o * 2, 17 + m, '#5a3414', 2, 2);
	p.pinta(hueso(26, 26 + k, 3, 33.6, 27 + m * 0.7, 2.6), R.violeta).pinta(elipse(34.4, 27 + m * 0.8, 2.2, 2.2), R.hueso);
	return p;
}
function sombraFig(q: Pose): Pincel {
	const p = new Pincel(40, 44, 3);
	const o = Math.sin(q.t * TAU), c = Math.cos(q.t * TAU), k = o * 1.4;
	p.pinta(plano([[11, 15 + k], [29, 15 + k], [31, 28], [35 + c, 40 + o], [29, 36], [26, 42 - o], [21, 36], [17, 42 + o], [13, 36], [6 - c, 41], [9, 28]], 8), R.sombra);
	for (const d of [-1, 1]) {
		const al = q.a * 12;
		p.pinta(hueso(20 + d * 9, 20 + k, 3.4, 20 + d * 15, 27 + k - al, 2.4), R.sombra, { luz: 0.05 });
		for (let i = -1; i <= 1; i++) p.pinta(hueso(20 + d * 15 + i * 1.6, 28 + k - al, 1.2, 20 + d * (16.4 + i * 0.4) + i * 2.4, 33 + k - al, 0.5), R.sombra, { luz: 0.3 });
	}
	p.pinta(elipse(20, 12.6 + k, 10, 9.6), R.sombra, { luz: 0.02 });
	p.pinta(hueso(14, 6 + k, 2.4, 9 + c, 0.8 + k, 0.7), R.sombra).pinta(hueso(26, 6 + k, 2.4, 31 + c, 0.8 + k, 0.7), R.sombra);
	if (q.ojos) for (const d of [-1, 1]) p.pinta(plano([[20 + d * 1.6, 13 + k], [20 + d * 7.4, 9.4 + k], [20 + d * 6.6, 14.6 + k]], 1.2), ['#c9d8ff', '#ffffff'], { luz: 0.3 });
	p.pinta(plano([[14, 17 + k], [17, 18.6 + k], [20, 17 + k], [23, 18.6 + k], [26, 17 + k], [22, 20.4 + k + q.a * 2], [18, 20.4 + k + q.a * 2]], 1), ['#c9d8ff', '#ffffff']);
	return p;
}

// ── Jefes ──
function madre(q: Pose): Pincel {
	const p = new Pincel(128, 96);
	const f = q.t * TAU, o = Math.sin(f), e = q.a * 7 + o * 0.8;
	const pata = (x: number, fase: number, lejos: boolean, atras: boolean) => {
		const s = q.anda ? Math.sin(f + fase) * 9 : 0, al = q.anda ? Math.max(0, Math.cos(f + fase)) * 6 : 0, l = { luz: lejos ? -0.2 : 0 };
		p.pinta(hueso(x, 58 + e, atras ? 12 : 9, x + s * 0.4 + (atras ? -5 : 0), 73, 6), R.cian, l);
		p.pinta(hueso(x + s * 0.4 + (atras ? -5 : 0), 73, 5.4, x + s + 1, 86 - al, 4.4), R.cian, l);
		p.pinta(elipse(x + s + 4, 88 - al, 7.4, 4), R.cian, { luz: (l.luz ?? 0) + 0.05 });
		for (let i = 0; i < 3; i++) p.pinta(hueso(x + s + 2 + i * 4, 89 - al, 1.6, x + s + 4.6 + i * 4.4, 91.4 - al, 0.6), R.hueso, l);
	};
	pata(38, Math.PI, true, true);
	pata(82, 0.5, true, false);
	// Dos colas.
	for (const [y, g] of [[46, 1], [54, -1]] as const) {
		p.pinta(hueso(26, y + e, 6, 12, y - 12 + o * 3 * g, 4.6), R.cian, { luz: g > 0 ? 0 : -0.12 });
		p.pinta(hueso(12, y - 12 + o * 3 * g, 4.6, 7 + g * 2, y - 28 + o * 5 * g, 1), R.cian, { luz: g > 0 ? 0.04 : -0.1 });
	}
	p.pinta(elipse(36, 52 + e, 19, 16), R.cian);
	p.pinta(elipse(62, 48 + e, 32, 18), R.cian, { suave: true });
	p.pinta(elipse(62, 61 + e, 25, 7), R.hueso, { luz: -0.06, encima: true });
	// Cicatrices y rayas.
	for (const x of [40, 50, 60]) p.pinta(plano([[x, 32 + e], [x + 6, 33 + e], [x + 1, 47 + e], [x - 2, 45 + e]], 2), R.cian, { luz: -0.3, encima: true });
	for (const x of [46, 55]) p.pinta(hueso(x + 9, 50 + e, 0.8, x + 16, 58 + e, 0.8), R.rojo, { luz: 0.1, encima: true });
	// Melena erizada.
	for (let i = 0; i < 9; i++) {
		const a = -2.7 + i * 0.36, x = 84, y = 42 + e;
		p.pinta(plano([[x + Math.cos(a - 0.24) * 17, y + Math.sin(a - 0.24) * 17], [x + Math.cos(a) * (31 + (i % 2) * 5 + o), y + Math.sin(a) * (30 + (i % 2) * 5)], [x + Math.cos(a + 0.24) * 17, y + Math.sin(a + 0.24) * 17]], 3), R.cian, { luz: -0.18 + (i % 2) * 0.08 });
	}
	p.pinta(elipse(83, 47 + e, 19, 19), R.cian, { luz: -0.08 });
	pata(34, 0, false, true);
	pata(76, Math.PI + 0.5, false, false);
	// Cabeza.
	const y = 42 + e * 1.1 - q.a * 3;
	p.pinta(plano([[80, y - 10], [76, y - 31], [91, y - 15]], 4), R.cian).pinta(plano([[81.6, y - 14], [79.4, y - 25], [87, y - 16]], 2.4), R.rojo, { luz: -0.1 });
	p.pinta(plano([[92, y - 13], [97, y - 31], [103, y - 9]], 4), R.cian, { luz: 0.04 }).pinta(plano([[95, y - 14], [97.4, y - 24], [100, y - 11]], 2.4), R.rojo, { luz: -0.08 });
	p.pinta(elipse(92, y, 17, 14.6), R.cian, { luz: 0.02 });
	const abre = 3 + q.a * 6;
	p.pinta(plano([[90, y + 8], [118, y + 8 + abre], [113, y + 14 + abre], [90, y + 16]], 4), R.cian, { luz: -0.14 });
	p.pinta(plano([[92, y + 5], [120, y + 4], [116, y + 9 + abre], [92, y + 12]], 3), R.noche, { tono: 0 });
	p.pinta(plano([[97, y + 9 + abre * 0.4], [113, y + 9 + abre * 0.9], [98, y + 12 + abre * 0.4]], 2), R.rojo, { luz: 0.1 });
	p.pinta(plano([[92, y - 7], [108, y - 6], [122, y - 1], [122, y + 5], [108, y + 7], [92, y + 7]], 5), R.cian, { luz: 0.08 });
	for (const [x, h] of [[98, 5], [104, 4], [111, 8], [117, 5]] as const) p.pinta(plano([[x - 1.8, y + 6], [x + 1.8, y + 5.6], [x, y + 6 + h]], 1.2), R.hueso, { luz: 0.1 });
	for (const [x, h] of [[101, 4], [108, 5], [114, 4]] as const) p.pinta(plano([[x - 1.6, y + 10 + abre], [x + 1.6, y + 10 + abre], [x, y + 10 + abre - h]], 1.2), R.hueso);
	p.pinta(elipse(121, y - 0.4, 3, 2.4), R.noche, { tono: 1 }).punto(120, y - 2, '#93a7b3', 2, 1);
	if (q.ojos) {
		p.pinta(elipse(96, y - 5, 5.4, 4, 0.2), R.oro, { luz: 0.2 }).pinta(elipse(97.4, y - 5, 1.4, 3.6), R.noche, { tono: 0 });
		p.punto(94, y - 8, '#ffffff', 2, 1);
	} else p.punto(91, y - 5, '#173a4d', 11, 2);
	p.pinta(hueso(88, y - 10, 2.6, 103, y - 6.4, 1.8), R.cian, { luz: -0.12 });
	return p;
}
function farero(q: Pose): Pincel {
	const p = new Pincel(108, 112, 4);
	const o = Math.sin(q.t * TAU), k = o * 1.2 - q.a * 3, cx = 54;
	// Manto empapado con algas.
	p.pinta(plano([[34, 48 + k], [74, 48 + k], [88, 80], [93 + o, 107], [84, 103], [76, 108], [66, 103], [54, 108], [43, 103], [33, 108], [24, 103], [15 - o, 107], [20, 80]], 11), R.sombra);
	p.pinta(plano([[46, 52 + k], [62, 52 + k], [68, 102], [40, 102]], 6), R.azul, { luz: -0.12 });
	for (const [x, y, l] of [[24, 74, 16], [82, 70, 20], [34, 88, 12], [72, 86, 14]] as const) for (const j of [0, 3]) p.pinta(hueso(x + j, y, 1.6, x + j + o * 1.4, y + l - j * 2, 0.8), R.hoja);
	for (const y of [62, 74, 86]) p.pinta(elipse(cx, y + k * 0.5, 2.6, 2.6), R.oro);
	// Cadena con ancla.
	for (let i = 0; i < 7; i++) p.pinta(elipse(38 + i * 5.4, 57 + k + Math.sin((i / 6) * Math.PI) * 7, 2.6, 1.8, i % 2 ? 0.6 : -0.4), R.acero);
	// Hombros de roca con percebes.
	for (const d of [-1, 1]) {
		p.pinta(elipse(cx + d * 24, 51 + k, 13, 10.6), R.polvo, { luz: -0.12 });
		for (const [x, y] of [[-5, -4], [3, -6], [5, 1]] as const) p.pinta(elipse(cx + d * 24 + x, 51 + k + y, 2.6, 2.2), R.hueso, { luz: -0.04 }), p.punto(cx + d * 24 + x - 0.5, 51 + k + y - 0.5, '#54443f', 1, 1);
	}
	// Brazo que carga la linterna, brazo que señala.
	const al = q.a * 22;
	p.pinta(hueso(27, 56 + k, 7, 17, 74 + k - al, 6), R.sombra, { luz: 0.05 }).pinta(elipse(16, 79 + k - al, 5, 5), R.piel, { luz: -0.34 });
	p.pinta(hueso(81, 56 + k, 7, 92, 72 + k, 6), R.sombra, { luz: 0.02 });
	p.pinta(hueso(95, 82 + k, 1.4, 95 + o, 78 + k, 1.4), R.acero);
	p.pinta(elipse(93.6, 76 + k, 5, 4.6), R.piel, { luz: -0.34 });
	const lx = 95 + o * 1.6, ly = 90 + k;
	p.pinta(plano([[lx - 6, ly - 7], [lx + 6, ly - 7], [lx + 7, ly + 9], [lx - 7, ly + 9]], 3), R.acero);
	p.pinta(plano([[lx - 4, ly - 5], [lx + 4, ly - 5], [lx + 4.6, ly + 6], [lx - 4.6, ly + 6]], 3), R.brasa, { luz: 0.12 + Math.abs(o) * 0.1 });
	p.pinta(hueso(lx, ly - 6, 0.9, lx, ly + 7, 0.9), R.acero);
	// Cabeza: la cúpula rota de un faro.
	p.pinta(plano([[36, 44 + k], [72, 44 + k], [75, 50 + k], [33, 50 + k]], 3), R.acero, { luz: 0.02 });
	p.pinta(plano([[38, 20 + k], [70, 20 + k], [70, 45 + k], [38, 45 + k]], 4), R.noche, { tono: 1 });
	const luz = q.a * 0.25 + Math.abs(o) * 0.08;
	p.pinta(elipse(cx, 32 + k, 12 + q.a * 2, 10 + q.a * 2), R.violeta, { luz: -0.12 });
	if (q.ojos) p.pinta(elipse(cx, 32 + k, 8 + q.a * 2, 6.4 + q.a * 2), R.brasa, { luz: 0.1 + luz }).pinta(elipse(cx, 32 + k, 2, 5.4), R.noche, { tono: 0 }).punto(cx - 5, 28 + k, '#fffbe8', 3, 2);
	else p.punto(cx - 9, 32 + k, '#c9462a', 18, 2);
	for (const x of [38, 46, 62, 70]) p.pinta(hueso(x, 20 + k, 1.5, x, 45 + k, 1.5), R.acero, { luz: x < cx ? 0.04 : -0.1 });
	p.punto(48, 24 + k, '#93a7b3', 1, 6).punto(49, 29 + k, '#93a7b3', 1, 4).punto(59, 36 + k, '#93a7b3', 1, 6);
	p.pinta(plano([[33, 21 + k], [39, 12 + k], [48, 6 + k], [54, 5 + k], [61, 6.6 + k], [68, 11 + k], [75, 21 + k]], 7), R.rojo, { luz: -0.14 });
	p.pinta(plano([[31, 19 + k], [77, 19 + k], [76, 24 + k], [32, 24 + k]], 2), R.acero);
	p.pinta(hueso(54, 6 + k, 2, 56 + o * 0.6, 0.8, 1), R.acero);
	// Barba de tentáculos.
	for (let i = -3; i <= 3; i++) p.pinta(hueso(cx + i * 5, 49 + k, 3.2, cx + i * 5.6 + Math.sin(q.t * TAU + i) * 2, 62 + k - Math.abs(i) * 2, 1), R.violeta, { luz: i % 2 ? -0.06 : 0.04 });
	return p;
}

export const RECETAS: { [k in Especie | `h-${Personaje}`]: (q: Pose) => Pincel } = {
	'h-brasa': vera, 'h-mole': olmo, 'h-bruja': iria, 'h-zorro': tizo,
	murmullo, zarpa, mole, escupidor, saltarin, hinchado, escudero, polilla, llamador, sombra: sombraFig, rey, madre, farero
};

// ── Cuadros, pintados la primera vez que hacen falta ──
export type Cual = keyof typeof RECETAS;
export type Lienzos = ReturnType<Pincel['lienzos']>;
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
		const l = RECETAS[k]({ t: t / TIEMPOS, anda: q.anda, a: a / 3, ojos: q.ojos }).lienzos();
		hechos.set(clave, l);
		gastado += performance.now() - antes;
		return l;
	};
	// Si este cuadro de pantalla ya pintó bastante, se repite la última pose y esta queda en cola.
	const previo = ultimo.get(k);
	if (previo && gastado > TOPE) {
		if (!enCola.has(clave)) { enCola.add(clave); pendientes.unshift(() => { enCola.delete(clave); hacer(); }); }
		return previo;
	}
	const l = hacer();
	ultimo.set(k, l);
	return l;
}
/** Milisegundos de pintar figuras que se permiten por cuadro de pantalla. */
const TOPE = 3;
let gastado = 0;
const ultimo = new Map<Cual, Lienzos>();
const enCola = new Set<string>();
const pendientes: (() => void)[] = [];
/** Deja en cola los cuadros de lo que está por salir, para no pintarlos en plena pelea. */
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
