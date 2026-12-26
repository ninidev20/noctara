// Todo queda en el dispositivo. Si el navegador no deja guardar, se juega igual.
import { NOMBRES_PERSONAJE, type Personaje } from '../nucleo/datos';
import { nuevoHeroe, OFICIOS, vidaMaxima, type Heroe, type Partida } from '../nucleo/simulacion';

const CLAVE = 'noctara.v1';

/** Acciones que se pueden cambiar de tecla. Las flechas, los números y el ratón siempre sirven además. */
export const ACCIONES = {
	arriba: { nombre: 'Arriba', tecla: 'KeyW' }, abajo: { nombre: 'Abajo', tecla: 'KeyS' }, izquierda: { nombre: 'Izquierda', tecla: 'KeyA' }, derecha: { nombre: 'Derecha', tecla: 'KeyD' },
	pegar: { nombre: 'Pegar', tecla: 'KeyJ' }, cargar: { nombre: 'Golpe cargado', tecla: 'KeyL' }, esquivar: { nombre: 'Esquivar', tecla: 'Space' },
	h0: { nombre: 'Hechizo 1', tecla: 'KeyQ' }, h1: { nombre: 'Hechizo 2', tecla: 'KeyE' }, h2: { nombre: 'Hechizo 3', tecla: 'KeyR' }, h3: { nombre: 'Hechizo 4', tecla: 'KeyF' },
	tomar: { nombre: 'Recoger arma', tecla: 'KeyG' }, grimorio: { nombre: 'Grimorio', tecla: 'Tab' }
} as const;
export type Accion = keyof typeof ACCIONES;
export interface Ajustes {
	efectos: number;
	musica: number;
	temblor: number;
	/** 0 sin números, 1 normales, 2 grandes. */
	numeros: number;
	teclas: Partial<Record<Accion, string>>;
}
const AJUSTES: Ajustes = { efectos: 0.8, musica: 0.6, temblor: 1, numeros: 1, teclas: {} };
export const teclaDe = (a: Ajustes, x: Accion) => a.teclas[x] ?? ACCIONES[x].tecla;
export const nombreTecla = (c: string) =>
	({ Space: 'Espacio', Tab: 'Tab', ShiftLeft: 'Shift', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl', AltLeft: 'Alt', Enter: 'Enter' })[c] ?? c.replace(/^Key|^Digit|^Numpad/, '').replace(/^Arrow/, 'Flecha ');
export interface Guardado {
	abiertos: Personaje[];
	/** «???» de cada personaje: el nivel más alto que alcanzó en cada oficio. */
	marcas: Partial<Record<Personaje, Heroe['marcas']>>;
	mejorOla: number;
	ajustes: Ajustes;
	/** Ya aprendió los golpes de la guía. */
	guia: boolean;
	/** Partida a medias, tomada al empezar una ola. */
	pendiente: Partida | null;
	licencia: string | null;
}
const VACIO: Guardado = { abiertos: ['humano'], marcas: {}, mejorOla: 0, ajustes: AJUSTES, guia: false, pendiente: null, licencia: null };

/** Hasta la 0.9 eran personajes con nombre propio; cada uno pasó a ser la raza con su misma arma. */
const RAZA_DE: Record<string, Personaje> = { brasa: 'humano', mole: 'brotal', bruja: 'elfo', zorro: 'nacaro' };
const raza = (p: string) => RAZA_DE[p] ?? (p as Personaje);

export function cargar(): Guardado {
	try {
		const viejo = JSON.parse(localStorage.getItem(CLAVE) ?? '{}');
		const g = { ...VACIO, ...viejo } as Guardado;
		// Hasta la 0.8 solo había sonido sí o no.
		g.ajustes = { ...AJUSTES, ...(viejo.sonido === false ? { efectos: 0, musica: 0 } : {}), ...viejo.ajustes };
		g.abiertos = g.abiertos.map(raza);
		g.marcas = Object.fromEntries(Object.entries(g.marcas).map(([k, v]) => [raza(k), v]));
		if (g.pendiente) g.pendiente = alDia(g.pendiente);
		g.abiertos = NOMBRES_PERSONAJE.filter((p) => p === 'humano' || g.abiertos.includes(p));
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

/** Una partida guardada por una versión anterior recibe los campos que no tenía. */
export function alDia(p: Partida): Partida {
	const heroes = p.heroes.map((h) => {
		const n = { ...nuevoHeroe(raza(h.personaje)), ...h, personaje: raza(h.personaje) };
		// Hasta la 0.9.2 no había nivel: se le reconoce lo que ya había practicado.
		n.nivel = h.nivel ?? 1 + Math.round(OFICIOS.reduce((s, o) => s + h.practica[o].nivel - 1, 0) * 0.5);
		return n;
	});
	// Y todo pegaba cien veces más: se baja la partida entera a la escala de ahora.
	const e = p.heroes[0].nivel === undefined ? 0.01 : 1;
	if (e < 1) for (const h of heroes) { const parte = h.vida / h.vidaMax; h.vidaMax = vidaMaxima(h, p.ola); h.vida = h.vidaMax * parte; }
	return {
		...p, freno: p.freno ?? 0, heroes, mayorGolpe: p.mayorGolpe * e,
		marcas: p.marcas.map((m) => ({ ...m, dano: m.dano * e })),
		bichos: p.bichos.map((b) => ({ ...b, vida: b.vida * e, vidaMax: b.vidaMax * e, ardorDano: b.ardorDano * e, lanzado: (b.lanzado ?? 0) * e, lanzadoPor: b.lanzadoPor ?? -1, postura: b.postura ?? 0 })),
		balas: p.balas.map((b) => ({ ...b, dano: b.dano * e, golpe: b.golpe ?? null }))
	};
}

/** Anota lo aprendido en esta vida. Solo sube. */
export function recordar(g: Guardado, h: Heroe) {
	const m = (g.marcas[h.personaje] ??= {});
	for (const o of OFICIOS) if (h.practica[o].nivel > (m[o] ?? 1)) m[o] = h.practica[o].nivel;
}
/** Personajes que esta partida acaba de abrir. */
export function porAbrir(g: Guardado, p: Partida, h: Heroe): Personaje[] {
	const cumple: Record<Personaje, boolean> = { humano: true, brotal: p.jefes > 0, elfo: h.piezas.length >= 8, nacaro: h.burlas >= 15 };
	return NOMBRES_PERSONAJE.filter((x) => cumple[x] && !g.abiertos.includes(x));
}
