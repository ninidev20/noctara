// Letras de 3 × 5 y un par de utilidades de lienzo.
import { TINTA } from './pincel';

export function lienzo(ancho: number, alto: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
	const c = document.createElement('canvas');
	c.width = ancho;
	c.height = alto;
	return [c, c.getContext('2d')!];
}

// ── Hojas compartidas ──
// Un teléfono sufre con miles de lienzos sueltos: cada uno es una textura aparte y acaban con su memoria.
// Todo lo que se estampa vive recortado en unas pocas hojas, que se vacían si crecen demasiado.
export interface Recorte { cv: HTMLCanvasElement; sx: number; sy: number; width: number; height: number }
interface Franja { cv: HTMLCanvasElement; x: CanvasRenderingContext2D; y: number; alto: number; usado: number }
const HOJA = 512, TOPE_HOJAS = 32;
let franjas: Franja[] = [], hojas: HTMLCanvasElement[] = [], libre = HOJA;
const olvidar: (() => void)[] = [];
/** Un almacén de recortes que se borra junto con las hojas. */
export function almacen<T>(): Map<string, T> {
	const m = new Map<string, T>();
	olvidar.push(() => m.clear());
	return m;
}
/** Aparta un pedazo de hoja del tamaño pedido y dice dónde pintar. */
export function apartar(w: number, h: number): [Recorte, CanvasRenderingContext2D] {
	if (w > HOJA || h > HOJA) {
		const [cv, x] = lienzo(w, h);
		hojas.push(cv);
		return [{ cv, sx: 0, sy: 0, width: w, height: h }, x];
	}
	let f = franjas.find((q) => q.alto >= h && q.alto <= h * 1.25 + 4 && q.usado + w <= HOJA);
	if (!f) {
		const alto = Math.min(HOJA, h + 3), ultima = franjas.at(-1);
		let cv = ultima?.cv, x = ultima?.x;
		if (!cv || !x || libre + alto > HOJA) { [cv, x] = lienzo(HOJA, HOJA); hojas.push(cv); libre = 0; }
		franjas.push((f = { cv, x, y: libre, alto, usado: 0 }));
		libre += alto + 1;
	}
	const r = { cv: f.cv, sx: f.usado, sy: f.y, width: w, height: h };
	f.usado += w + 1;
	return [r, f.x];
}
/** Se llama entre un cuadro y otro: nadie guarda recortes de una vuelta a la siguiente. */
export function aliviar() {
	if (hojas.length <= TOPE_HOJAS) return;
	for (const c of hojas) c.width = c.height = 0;
	hojas = [];
	franjas = [];
	libre = HOJA;
	olvidar.forEach((f) => f());
}
export const pegar = (ctx: CanvasRenderingContext2D, r: Recorte, x: number, y: number, w: number, h: number) => ctx.drawImage(r.cv, r.sx, r.sy, r.width, r.height, x, y, w, h);

const GLIFOS: Record<string, string[]> = Object.fromEntries(
	Object.entries({
		0: '###|#.#|#.#|#.#|###', 1: '.#.|##.|.#.|.#.|###', 2: '###|..#|###|#..|###', 3: '###|..#|.##|..#|###',
		4: '#.#|#.#|###|..#|..#', 5: '###|#..|###|..#|###', 6: '###|#..|###|#.#|###', 7: '###|..#|.#.|.#.|.#.',
		8: '###|#.#|###|#.#|###', 9: '###|#.#|###|..#|###', '.': '...|...|...|...|.#.', '-': '...|...|###|...|...',
		K: '#.#|#.#|##.|#.#|#.#', M: '#.#|###|###|#.#|#.#', B: '##.|#.#|##.|#.#|##.', T: '###|.#.|.#.|.#.|.#.',
		Q: '###|#.#|#.#|###|..#', A: '.#.|#.#|###|#.#|#.#', I: '###|.#.|.#.|.#.|###', S: '###|#..|###|..#|###',
		R: '##.|#.#|##.|#.#|#.#', X: '#.#|#.#|.#.|#.#|#.#', P: '###|#.#|###|#..|#..', O: '###|#.#|#.#|#.#|###', C: '###|#..|#..|#..|###',
		N: '##.|#.#|#.#|#.#|#.#', D: '##.|#.#|#.#|#.#|##.', E: '###|#..|##.|#..|###',
		F: '###|#..|##.|#..|#..', G: '###|#..|#.#|#.#|###', H: '#.#|#.#|###|#.#|#.#', J: '..#|..#|..#|#.#|###', L: '#..|#..|#..|#..|###',
		U: '#.#|#.#|#.#|#.#|###', V: '#.#|#.#|#.#|#.#|.#.', Y: '#.#|#.#|.#.|.#.|.#.', Z: '###|..#|.#.|#..|###'
	}).map(([k, v]) => [k, v.split('|')])
);

const letras = almacen<Recorte>();
/** Cada letra se pinta una vez por color y tamaño; `orla` es su borde oscuro. */
function letra(c: string, color: string, tam: number, orla: number): Recorte | null {
	const g = GLIFOS[c];
	if (!g) return null;
	const k = `${c}|${color}|${tam}|${orla}`;
	let r = letras.get(k);
	if (r) return r;
	const F = 2, [q, x] = apartar(Math.ceil((3 * tam + orla * 2) * F), Math.ceil((5 * tam + orla * 2) * F));
	x.fillStyle = color;
	for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j][i] === '#') x.fillRect(q.sx + i * tam * F, q.sy + j * tam * F, (tam + orla * 2) * F, (tam + orla * 2) * F);
	letras.set(k, (r = q));
	return r;
}
const limpio = (t: string) => (/^[\dKMBT.-]*$/.test(t) ? t : t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase());

/** Texto diminuto con borde, centrado en (x, y). */
export function numero(ctx: CanvasRenderingContext2D, texto: string, x: number, y: number, color: string, tam = 1) {
	const t = limpio(texto), x0 = Math.round(x - (t.length * 4 * tam) / 2), y0 = Math.round(y);
	for (const [tinta, orla] of [[TINTA, 0.5 + (tam > 1 ? 0.5 : 0)], [color, 0]] as const) for (let n = 0; n < t.length; n++) {
		const r = letra(t[n], tinta, tam, orla);
		if (r) pegar(ctx, r, x0 + n * 4 * tam - orla, y0 - orla, r.width / 2, r.height / 2);
	}
}
