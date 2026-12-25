// Un pincel que modela en vez de copiar: cada figura es una lista de volúmenes con material y luz, y
// de ahí salen los píxeles. Cambiar la pose da otro cuadro de animación sin dibujarlo de nuevo.

/** Del tono más oscuro al más claro. */
export type Rampa = readonly string[];
type Punto = readonly [number, number];
interface Muestra { nx: number; ny: number; dentro: boolean }

const LUZ = (() => { const v = [-0.5, -0.72, 0.48], l = Math.hypot(...v); return v.map((x) => x / l); })();
// Trama 4 × 4 suave: rompe el borde entre dos tonos sin ensuciar.
const TRAMA = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((x) => (x / 15 - 0.5) * 0.09);
export const TINTA = '#0d141c';

const FUERA: Muestra = { nx: 0, ny: 0, dentro: false };
export interface Forma { caja: [number, number, number, number]; mira: (x: number, y: number) => Muestra }

export function elipse(cx: number, cy: number, rx: number, ry: number, giro = 0): Forma {
	const c = Math.cos(giro), s = Math.sin(giro), r = Math.max(rx, ry);
	return {
		caja: [cx - r, cy - r, cx + r, cy + r],
		mira: (x, y) => {
			const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry;
			return { nx: u * c - v * s, ny: u * s + v * c, dentro: u * u + v * v <= 1 };
		}
	};
}
/** Cápsula que se afina: brazos, piernas, cuernos, colas. */
export function hueso(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): Forma {
	const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, r = Math.max(r1, r2);
	return {
		caja: [Math.min(x1, x2) - r, Math.min(y1, y2) - r, Math.max(x1, x2) + r, Math.max(y1, y2) + r],
		mira: (x, y) => {
			const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l2)), q = r1 + (r2 - r1) * t || 0.01;
			const nx = (x - x1 - dx * t) / q, ny = (y - y1 - dy * t) / q;
			return { nx, ny, dentro: nx * nx + ny * ny <= 1 };
		}
	};
}
/** Polígono con el borde redondeado por la luz; `bisel` es qué tan ancho se siente ese borde. */
export function plano(puntos: Punto[], bisel = 4): Forma {
	const xs = puntos.map((p) => p[0]), ys = puntos.map((p) => p[1]);
	let area = 0;
	puntos.forEach(([x, y], i) => { const [a, b] = puntos[(i + 1) % puntos.length]; area += x * b - a * y; });
	const sentido = area > 0 ? 1 : -1;
	const lados = puntos.map(([x, y], i) => {
		const [x0, y0] = puntos[(i || puntos.length) - 1], ex = x - x0, ey = y - y0, l2 = ex * ex + ey * ey || 1, l = Math.sqrt(l2);
		return { x, y, x0, y0, ex, ey, l2, nx: (ey / l) * sentido, ny: (-ex / l) * sentido };
	});
	return {
		caja: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
		mira: (x, y) => {
			let dentro = false, min = bisel, nx = 0, ny = 0;
			for (const l of lados) if (l.y > y !== l.y0 > y && x < ((l.x0 - l.x) * (y - l.y)) / (l.y0 - l.y) + l.x) dentro = !dentro;
			if (!dentro) return FUERA;
			for (const l of lados) {
				// Lejos de la recta no puede estar cerca del borde.
				const recta = Math.abs((x - l.x0) * l.nx + (y - l.y0) * l.ny);
				if (recta >= min) continue;
				const t = Math.max(0, Math.min(1, ((x - l.x0) * l.ex + (y - l.y0) * l.ey) / l.l2));
				const d = Math.hypot(x - l.x0 - l.ex * t, y - l.y0 - l.ey * t);
				if (d < min) { min = d; nx = l.nx; ny = l.ny; }
			}
			const k = Math.max(0, 1 - min / bisel);
			return { nx: nx * k, ny: ny * k, dentro };
		}
	};
}

interface Opciones {
	/** Suma o resta luz a toda la pieza. */
	luz?: number;
	/** Sin sombreado: un solo tono de la rampa. */
	tono?: number;
	/** No marca su contorno sobre lo que tapa. */
	suave?: boolean;
	/** Solo pinta encima de lo ya pintado. */
	encima?: boolean;
}

export class Pincel {
	private color: (string | null)[];
	private pieza: Int16Array;
	private oscuro: string[] = [];
	private n = 0;
	/** `arriba` agrega aire sobre el dibujo para puntas, saltos y alas. */
	constructor(readonly ancho: number, readonly alto: number, private arriba = 0) {
		this.alto = alto += arriba;
		this.color = new Array(ancho * alto).fill(null);
		this.pieza = new Int16Array(ancho * alto).fill(-1);
	}
	pinta(f: Forma, rampa: Rampa, { luz = 0, tono, suave = false, encima = false }: Opciones = {}): this {
		const { ancho, alto } = this;
		const { arriba } = this;
		const [x0, y0, x1, y1] = [f.caja[0], f.caja[1] + arriba, f.caja[2], f.caja[3] + arriba];
		const id = this.n++;
		this.oscuro[id] = rampa[0];
		const puestos: number[] = [];
		for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(alto - 1, Math.ceil(y1)); y++) {
			for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(ancho - 1, Math.ceil(x1)); x++) {
				const i = y * ancho + x;
				if (encima && !this.color[i]) continue;
				const m = f.mira(x + 0.5, y + 0.5 - arriba);
				if (!m.dentro) continue;
				let k = tono ?? -1;
				if (k < 0) {
					const nz = Math.sqrt(Math.max(0, 1 - m.nx * m.nx - m.ny * m.ny));
					const v = (m.nx * LUZ[0] + m.ny * LUZ[1] + nz * LUZ[2]) * 0.52 + 0.36 + luz + TRAMA[(y & 3) * 4 + (x & 3)];
					k = Math.max(0, Math.min(rampa.length - 1, Math.floor(v * rampa.length)));
				}
				puestos.push(i, k);
			}
		}
		const dentro = new Set<number>();
		for (let j = 0; j < puestos.length; j += 2) dentro.add(puestos[j]);
		for (let j = 0; j < puestos.length; j += 2) {
			const i = puestos[j];
			let k = puestos[j + 1];
			// Donde tapa a otra pieza, su borde de abajo y de la derecha se oscurece: separa sin línea negra.
			if (!suave && this.color[i] && (!dentro.has(i + 1) || !dentro.has(i + ancho)) && tono === undefined) k = Math.max(0, k - 2);
			this.color[i] = rampa[k];
		}
		for (let j = 0; j < puestos.length; j += 2) this.pieza[puestos[j]] = id;
		return this;
	}
	/** Píxeles sueltos: ojos, dientes, brillos. */
	punto(x: number, y: number, color: string, w = 1, h = 1): this {
		for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
			const a = Math.round(x) + i, b = Math.round(y) + j + this.arriba;
			if (a >= 0 && b >= 0 && a < this.ancho && b < this.alto) { this.color[b * this.ancho + a] = color; this.pieza[b * this.ancho + a] = this.n; }
		}
		this.oscuro[this.n] = TINTA;
		return this;
	}
	/** Contorno exterior: oscuro, pero teñido por la pieza que rodea. */
	private contorno(): (string | null)[] {
		const { ancho, alto, color, pieza } = this;
		const c = color.slice();
		for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
			const i = y * ancho + x;
			if (color[i]) continue;
			for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
				const a = x + dx, b = y + dy;
				if (a < 0 || b < 0 || a >= ancho || b >= alto) continue;
				const j = b * ancho + a;
				if (color[j]) { c[i] = mezclar(this.oscuro[pieza[j]] ?? TINTA, TINTA, 0.72); break; }
			}
		}
		return c;
	}
	lienzos(): { normal: [HTMLCanvasElement, HTMLCanvasElement]; blanco: [HTMLCanvasElement, HTMLCanvasElement] } {
		const c = this.contorno();
		const hacer = (blanco: boolean, reves: boolean) => {
			const cv = document.createElement('canvas');
			cv.width = this.ancho;
			cv.height = this.alto;
			const x = cv.getContext('2d')!, img = x.createImageData(this.ancho, this.alto);
			c.forEach((col, i) => {
				if (!col) return;
				const px = i % this.ancho, py = (i / this.ancho) | 0, j = (py * this.ancho + (reves ? this.ancho - 1 - px : px)) * 4;
				const [r, g, b] = blanco ? (this.color[i] ? [255, 251, 232] : [255, 211, 120]) : rgb(col);
				img.data.set([r, g, b, 255], j);
			});
			x.putImageData(img, 0, 0);
			return cv;
		};
		return { normal: [hacer(false, false), hacer(false, true)], blanco: [hacer(true, false), hacer(true, true)] };
	}
}

const cache = new Map<string, [number, number, number]>();
export function rgb(h: string): [number, number, number] {
	let v = cache.get(h);
	if (!v) cache.set(h, (v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]));
	return v;
}
export function mezclar(a: string, b: string, t: number): string {
	const x = rgb(a), y = rgb(b);
	return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
