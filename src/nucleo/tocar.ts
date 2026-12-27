// Lo que se puede usar en el mapa: qué es, dónde está y cuánto mide, para poder señalarlo con el ratón o el dedo.
import { SITIOS, type Sitio } from './datos';
import type { Heroe, Partida } from './simulacion';

/** A qué distancia de los pies del héroe se puede usar cada cosa. */
export const ALCANCE = { botin: 24, puerta: 24, portal: 26, encuentro: 28, sitio: 38 } as const;
export interface Tocable {
	/** Nombre único mientras exista: `botin:12`, `sitio:forja`… */
	clave: string;
	clase: keyof typeof ALCANCE;
	/** Los pies del dibujo, y lo que mide hacia arriba. */
	x: number; y: number; ancho: number; alto: number;
	/** Desde dónde se mide la distancia: los puestos se atienden por delante. */
	suelo: number;
	alcance: number;
	/** Pide algo a cambio: conviene leer antes de aceptar. */
	cobra: boolean;
	sitio: Sitio | null;
	/** Quien atiende el puesto también cuenta. */
	quien: number | null;
}

const MEDIDA = { portal: [40, 41], puerta: [40, 42], encuentro: [22, 25], sitio: [49, 52], arma: [18, 33], prenda: [16, 18] } as const;
/** Dónde espera quien atiende un puesto. */
export const quienEn = (x: number) => x + (x > 40 ? -36 : 36);

/** Todo lo que este héroe puede usar ahora, esté cerca o lejos. */
export function tocables(p: Partida, i: number): Tocable[] {
	const l: Tocable[] = [];
	const pon = (clave: string, clase: Tocable['clase'], x: number, y: number, [ancho, alto]: readonly [number, number], mas: Partial<Tocable> = {}) =>
		l.push({ clave, clase, x, y, ancho, alto, suelo: y, alcance: ALCANCE[clase], cobra: clase === 'puerta' || clase === 'encuentro', sitio: null, quien: null, ...mas });
	for (const b of p.botin) if (b.de === i && (b.arma || b.prenda)) {
		// Un arma se dibuja de pie y el mango baja un poco más que el punto donde cayó.
		if (b.arma) pon(`botin:${b.id}`, 'botin', b.x, b.y + 6, MEDIDA.arma, { suelo: b.y });
		else pon(`botin:${b.id}`, 'botin', b.x, b.y, MEDIDA.prenda);
	}
	for (const q of p.puertas) pon(`puerta:${q.pacto}`, 'puerta', q.x, q.y, MEDIDA.puerta);
	if (p.portal) pon('portal', 'portal', p.portal.x, p.portal.y, MEDIDA.portal);
	if (p.encuentro) pon(`encuentro:${p.ola}`, 'encuentro', p.encuentro.x, p.encuentro.y, MEDIDA.encuentro);
	if (p.lugar === 'pueblo') for (const k of Object.keys(SITIOS) as Sitio[]) {
		const s = SITIOS[k];
		pon(`sitio:${k}`, 'sitio', s.x, s.y, k === 'salida' ? MEDIDA.portal : MEDIDA.sitio, { suelo: s.y + 8, sitio: k, quien: s.quien ? quienEn(s.x) : null });
	}
	return l;
}
export const distancia = (h: Pick<Heroe, 'x' | 'y'>, c: Tocable) => Math.hypot(c.x - h.x, c.suelo - h.y);

/** Cuánto le falta a un punto para caer dentro de una caja con los pies en (x, y); 0 si ya está dentro. */
const fuera = (px: number, py: number, x: number, y: number, ancho: number, alto: number) =>
	Math.hypot(Math.max(0, Math.abs(px - x) - ancho / 2), Math.max(0, y - alto - py, py - y - 2));
/**
 * La cosa que está en ese punto del mundo. `minimo` es el lado más chico que puede tener un blanco: en el
 * teléfono, lo que ocupa la yema del dedo. Si dos se enciman gana la que se tocó de verdad, y luego la más chica.
 */
export function tocableEn(lista: Tocable[], x: number, y: number, minimo: number): Tocable | null {
	let mejor: Tocable | null = null, nota = Infinity;
	for (const c of lista) {
		let d = fuera(x, y, c.x, c.y, c.ancho, c.alto);
		let sobra = Math.max(2, (minimo - Math.min(c.ancho, c.alto)) / 2);
		if (c.quien !== null) { const q = fuera(x, y, c.quien, c.y + 3, 18, 24); if (q < d) { d = q; sobra = Math.max(2, (minimo - 18) / 2); } }
		if (d > sobra) continue;
		const n = d * 1e5 + c.ancho * c.alto;
		if (n < nota) { nota = n; mejor = c; }
	}
	return mejor;
}
