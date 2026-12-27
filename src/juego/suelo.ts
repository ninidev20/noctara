// El suelo se pinta una vez en un lienzo un poco más grande que la pantalla. Al caminar se corre lo ya
// pintado y solo se arman los pedazos que entran, unos pocos por cuadro y antes de que se vean.
import { FINO } from './figuras';
import { adorno, espesura, losa, LOSA, ruido } from './objetos';
import { lienzo, pegar } from './sprites';

const CELDA = 22, ALCANCE = 40, POR_CUADRO = 2;
const px = (v: number) => Math.round(v * FINO) / FINO;

export class Suelo {
	private cv: HTMLCanvasElement | null = null;
	private x!: CanvasRenderingContext2D;
	private i0 = 0;
	private j0 = 0;
	private ni = 0;
	private nj = 0;
	private zona = -1;
	private listas = new Set<string>();

	pintar(ctx: CanvasRenderingContext2D, zona: number, cx: number, cy: number, ancho: number, alto: number) {
		const ni = Math.ceil(ancho / LOSA) + 3, nj = Math.ceil(alto / LOSA) + 3;
		const i0 = Math.floor(cx / LOSA) - 1, j0 = Math.floor(cy / LOSA) - 1;
		if (!this.cv || ni !== this.ni || nj !== this.nj) {
			if (this.cv) this.cv.width = this.cv.height = 0;
			[this.cv, this.x] = lienzo(ni * LOSA * FINO, nj * LOSA * FINO);
			this.ni = ni;
			this.nj = nj;
			this.zona = -1;
		}
		if (zona !== this.zona) {
			this.zona = zona;
			this.listas.clear();
		} else if (i0 !== this.i0 || j0 !== this.j0) {
			const { x, cv } = this;
			x.globalCompositeOperation = 'copy';
			x.drawImage(cv, (this.i0 - i0) * LOSA * FINO, (this.j0 - j0) * LOSA * FINO);
			x.globalCompositeOperation = 'source-over';
			for (const k of this.listas) {
				const [i, j] = k.split(',').map(Number);
				if (i < i0 || j < j0 || i >= i0 + ni || j >= j0 + nj) this.listas.delete(k);
			}
		}
		this.i0 = i0;
		this.j0 = j0;
		let quedan = POR_CUADRO;
		if (this.listas.size < ni * nj) for (let j = j0; j < j0 + nj; j++) for (let i = i0; i < i0 + ni; i++) {
			const k = `${i},${j}`;
			if (this.listas.has(k)) continue;
			const seVe = (i + 1) * LOSA > cx && i * LOSA < cx + ancho && (j + 1) * LOSA > cy && j * LOSA < cy + alto;
			if (!seVe && quedan-- <= 0) continue;
			this.pedazo(i, j);
			this.listas.add(k);
		}
		ctx.drawImage(this.cv, Math.round((cx - i0 * LOSA) * FINO), Math.round((cy - j0 * LOSA) * FINO), ancho * FINO, alto * FINO, 0, 0, ancho, alto);
	}

	/** Un pedazo con sus adornos. Los que cruzan el borde se recortan: el vecino pinta el resto. */
	private pedazo(i: number, j: number) {
		const { x, zona } = this, a = (i - this.i0) * LOSA * FINO, b = (j - this.j0) * LOSA * FINO, lado = LOSA * FINO;
		losa(x, a, b, zona, i, j);
		x.save();
		x.beginPath();
		x.rect(a, b, lado, lado);
		x.clip();
		const wx = i * LOSA, wy = j * LOSA;
		for (let n = Math.floor((wy - ALCANCE) / CELDA) - 1; n <= Math.floor((wy + LOSA + ALCANCE) / CELDA); n++) for (let m = Math.floor((wx - ALCANCE) / CELDA) - 1; m <= Math.floor((wx + LOSA + ALCANCE) / CELDA); m++) {
			const px0 = m * CELDA + ruido(m, n + 5) * 12, py0 = n * CELDA + ruido(m + 5, n) * 12;
			if (ruido(m + 999 + zona * 31, n - 77) > espesura(px0, py0, zona) * 0.5 + 0.012) continue;
			const img = adorno(zona, Math.floor(ruido(m + 7, n + 91) * 6));
			pegar(x, img, a + (px(px0 - img.width / FINO / 2) - wx) * FINO, b + (px(py0 - img.height / FINO / 2) - wy) * FINO, img.width, img.height);
		}
		x.restore();
	}
}
