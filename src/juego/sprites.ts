// Letras de 3 × 5 y un par de utilidades de lienzo.
import { TINTA } from './pincel';

export function lienzo(ancho: number, alto: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
	const c = document.createElement('canvas');
	c.width = ancho;
	c.height = alto;
	return [c, c.getContext('2d')!];
}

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

/** Texto diminuto con borde, centrado en (x, y). */
export function numero(ctx: CanvasRenderingContext2D, texto: string, x: number, y: number, color: string, tam = 1) {
	const t = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
	const x0 = Math.round(x - (t.length * 4 * tam) / 2);
	const y0 = Math.round(y);
	for (const [tinta, orla] of [[TINTA, 0.5 + (tam > 1 ? 0.5 : 0)], [color, 0]] as const) {
		ctx.fillStyle = tinta;
		for (let n = 0; n < t.length; n++) {
			const g = GLIFOS[t[n]];
			if (!g) continue;
			for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) {
				if (g[j][i] === '#') ctx.fillRect(x0 + (n * 4 + i) * tam - orla, y0 + j * tam - orla, tam + orla * 2, tam + orla * 2);
			}
		}
	}
}
