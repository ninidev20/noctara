// Todo queda en el dispositivo. Si el navegador no deja guardar, se juega igual.
import { NOMBRES_PERSONAJE, type Personaje } from '../nucleo/datos';
import { OFICIOS, type Heroe, type Partida } from '../nucleo/simulacion';

const CLAVE = 'noctara.v1';
export interface Guardado {
	abiertos: Personaje[];
	/** «???» de cada personaje: el nivel más alto que alcanzó en cada oficio. */
	marcas: Partial<Record<Personaje, Heroe['marcas']>>;
	mejorOla: number;
	sonido: boolean;
	/** Partida a medias, tomada al empezar una ola. */
	pendiente: Partida | null;
	licencia: string | null;
}
const VACIO: Guardado = { abiertos: ['brasa'], marcas: {}, mejorOla: 0, sonido: true, pendiente: null, licencia: null };

export function cargar(): Guardado {
	try {
		const g = { ...VACIO, ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') } as Guardado;
		g.abiertos = NOMBRES_PERSONAJE.filter((p) => p === 'brasa' || g.abiertos.includes(p));
		return g;
	} catch {
		return { ...VACIO };
	}
}
export function guardar(g: Guardado) {
	try {
		localStorage.setItem(CLAVE, JSON.stringify(g));
	} catch {
		// Sin espacio o en privado: se sigue en memoria.
	}
}

/** Anota lo aprendido en esta vida. Solo sube. */
export function recordar(g: Guardado, h: Heroe) {
	const m = (g.marcas[h.personaje] ??= {});
	for (const o of OFICIOS) if (h.practica[o].nivel > (m[o] ?? 1)) m[o] = h.practica[o].nivel;
}
/** Personajes que esta partida acaba de abrir. */
export function porAbrir(g: Guardado, p: Partida, h: Heroe): Personaje[] {
	const cumple: Record<Personaje, boolean> = { brasa: true, mole: p.jefes > 0, bruja: h.piezas.length >= 8, zorro: h.burlas >= 15 };
	return NOMBRES_PERSONAJE.filter((x) => cumple[x] && !g.abiertos.includes(x));
}
