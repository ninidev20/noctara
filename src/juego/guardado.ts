// Todo queda en el dispositivo. Si el navegador no deja guardar, se juega igual.
import { NOMBRES_PERSONAJE, TIPOS_ARMA, type NombreReaccion, type Personaje } from '../nucleo/datos';
import type { Paso } from '../nucleo/pasos';
import { nuevaPartida, nuevoHeroe, OFICIOS, puntosDe, vidaMaxima, type Heroe, type Marcas, type Oficio, type Partida } from '../nucleo/simulacion';

const CLAVE = 'noctara.v1';

/** Acciones que se pueden cambiar de tecla. Las flechas, los números y el ratón siempre sirven además. */
export const ACCIONES = {
	arriba: { nombre: 'Arriba', tecla: 'KeyW' }, abajo: { nombre: 'Abajo', tecla: 'KeyS' }, izquierda: { nombre: 'Izquierda', tecla: 'KeyA' }, derecha: { nombre: 'Derecha', tecla: 'KeyD' },
	pegar: { nombre: 'Pegar', tecla: 'KeyJ' }, cargar: { nombre: 'Golpe cargado', tecla: 'KeyL' }, esquivar: { nombre: 'Esquivar', tecla: 'Space' },
	h0: { nombre: 'Hechizo 1', tecla: 'KeyQ' }, h1: { nombre: 'Hechizo 2', tecla: 'KeyE' }, h2: { nombre: 'Hechizo 3', tecla: 'KeyR' }, h3: { nombre: 'Hechizo 4', tecla: 'KeyF' },
	tomar: { nombre: 'Recoger o entrar', tecla: 'KeyG' }, grimorio: { nombre: 'Grimorio', tecla: 'Tab' }, hoja: { nombre: 'Tus cosas', tecla: 'KeyC' }
} as const;
export type Accion = keyof typeof ACCIONES;
export interface Ajustes {
	efectos: number;
	musica: number;
	temblor: number;
	/** 0 sin números, 1 normales, 2 grandes. */
	numeros: number;
	teclas: Partial<Record<Accion, string>>;
	/** Sumar sus pasos a los totales anónimos. */
	contar: boolean;
}
const AJUSTES: Ajustes = { efectos: 0.8, musica: 0.6, temblor: 1, numeros: 1, teclas: {}, contar: true };
export const teclaDe = (a: Ajustes, x: Accion) => a.teclas[x] ?? ACCIONES[x].tecla;
export const nombreTecla = (c: string) =>
	({ Space: 'Espacio', Tab: 'Tab', ShiftLeft: 'Shift', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl', AltLeft: 'Alt', Enter: 'Enter' })[c] ?? c.replace(/^Key|^Digit|^Numpad/, '').replace(/^Arrow/, 'Flecha ');
export interface Guardado {
	abiertos: Personaje[];
	/** «???» de cada raza: las marcas de cada vida. No se comparten entre razas. */
	marcas: Partial<Record<Personaje, Marcas>>;
	mejorOla: number;
	ajustes: Ajustes;
	/** Ya aprendió los golpes de la guía. */
	guia: boolean;
	/** Partida a medias, tomada al empezar una ola. */
	pendiente: Partida | null;
	/** Reacciones descubiertas: el grimorio no se olvida al morir. */
	reacciones: NombreReaccion[];
	/** Mejor ola del reto de cada día; solo se guarda el último. */
	reto: { fecha: string; ola: number } | null;
	logros: string[];
	/** Venció a los tres jefes en una vida con la tercera forma: puede renacer recordándolo todo. */
	ascenso: boolean;
	/** Cuándo cambió por última vez y cuándo se borró la memoria: así se juntan dos aparatos. */
	tocado: number;
	borrado: number;
	/** Pasos que ya sumó este navegador, para no contarlo dos veces. */
	contado: Paso[];
	/** Primer día que abrió el juego. */
	estreno: string | null;
}
const VACIO: Guardado = { abiertos: ['humano'], marcas: {}, mejorOla: 0, ajustes: AJUSTES, guia: false, pendiente: null, reacciones: [], reto: null, logros: [], ascenso: false, tocado: 0, borrado: 0, contado: [], estreno: null };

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
		g.marcas = Object.fromEntries(Object.entries(g.marcas).map(([k, v]) => [raza(k), marcasAlDia(v as Record<string, unknown>)]));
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

/** Junta lo guardado en dos aparatos: lo ganado se suma y la partida a medias es la más reciente. */
export function juntar(aqui: Guardado, otro: Partial<Guardado>): Guardado {
	const limpiar = (x: Guardado, y: Guardado): Guardado => (y.borrado > x.tocado ? { ...x, marcas: {}, mejorOla: 0, pendiente: null } : x);
	const a0 = aqui, b0 = { ...VACIO, ...otro, ajustes: aqui.ajustes } as Guardado;
	const a = limpiar(a0, b0), b = limpiar(b0, a0), nuevo = b.tocado > a.tocado ? b : a;
	const unir = <T,>(x: T[], y: T[]) => [...new Set([...x, ...y])];
	const marcas: Guardado['marcas'] = {};
	for (const r of NOMBRES_PERSONAJE) {
		const x = a.marcas[r] ?? {}, y = b.marcas[r] ?? {}, m: Marcas = {};
		for (const o of OFICIOS) {
			// Cada vida deja una marca: las que ya están en los dos lados cuentan una sola vez.
			const sobran = [...(x[o] ?? [])];
			const l = [...sobran, ...(y[o] ?? []).filter((v) => { const i = sobran.indexOf(v); if (i >= 0) sobran.splice(i, 1); return i < 0; })];
			if (l.length) m[o] = l.sort((p, q) => q - p).slice(0, 60);
		}
		if (Object.keys(m).length) marcas[r] = m;
	}
	const reto = !a.reto || (b.reto && (b.reto.fecha > a.reto.fecha || (b.reto.fecha === a.reto.fecha && b.reto.ola > a.reto.ola))) ? b.reto : a.reto;
	return {
		...aqui, marcas, reto,
		abiertos: NOMBRES_PERSONAJE.filter((p) => a.abiertos.includes(p) || b.abiertos.includes(p)),
		mejorOla: Math.max(a.mejorOla, b.mejorOla),
		guia: a.guia || b.guia,
		pendiente: nuevo.pendiente ? alDia(nuevo.pendiente) : null,
		reacciones: unir(a.reacciones, b.reacciones),
		logros: unir(a.logros, b.logros).filter((k) => k in LOGROS),
		ascenso: a.ascenso || b.ascenso,
		tocado: Math.max(a.tocado, b.tocado),
		borrado: Math.max(a.borrado, b.borrado)
	};
}

/** Una partida guardada por una versión anterior recibe los campos que no tenía. */
export function alDia(p: Partida): Partida {
	const heroes = p.heroes.map((h) => {
		const n = { ...nuevoHeroe(raza(h.personaje)), ...h, personaje: raza(h.personaje) } as Heroe & { nivel?: number; xp?: number };
		delete n.nivel;
		delete n.xp;
		n.marcas = marcasAlDia(h.marcas);
		// Hasta la 0.9.3 las estadísticas iban por niveles; ahora son puntos.
		n.practica = Object.fromEntries(OFICIOS.map((o) => {
			const v = (h.practica as Record<string, unknown>)[o] as number | { nivel: number } | undefined;
			return [o, typeof v === 'object' ? puntosDe(o, v.nivel) : v ?? 0];
		})) as Heroe['practica'];
		return n;
	});
	// Hasta la 0.9.2 todo pegaba cien veces más: se baja la partida entera a la escala de ahora.
	const e = p.heroes[0].vidaMax > vidaMaxima(heroes[0], p.ola) * 20 ? 0.01 : 1;
	for (const h of heroes) { const parte = h.vida / h.vidaMax; h.vidaMax = vidaMaxima(h, p.ola); h.vida = h.vidaMax * parte; }
	return {
		...nuevaPartida(), ...p, ruta: p.ruta ?? [0, 1, 2, 3, 4, 5], freno: p.freno ?? 0, heroes, mayorGolpe: p.mayorGolpe * e, olaMax: p.olaMax ?? p.ola,
		botin: p.botin.map((b) => ({ ...b, prenda: b.prenda ?? null })),
		marcas: p.marcas.map((m) => ({ ...m, dano: m.dano * e })),
		bichos: p.bichos.map((b) => ({ ...b, vida: b.vida * e, vidaMax: b.vidaMax * e, ardorDano: b.ardorDano * e, lanzado: (b.lanzado ?? 0) * e, lanzadoPor: b.lanzadoPor ?? -1, postura: b.postura ?? 0, aura: b.aura ?? null, auraReloj: b.auraReloj ?? 0, elite: b.elite ?? [], aspira: b.aspira ?? 0, prisa: b.prisa ?? 0 })),
		balas: p.balas.map((b) => ({ ...b, dano: b.dano * e, golpe: b.golpe ?? null }))
	};
}
/** Antes se guardaba solo el nivel más alto; ahora, la marca de cada vida. */
const marcasAlDia = (m: Record<string, unknown> | undefined): Marcas =>
	Object.fromEntries(Object.entries(m ?? {}).map(([o, v]) => [o, Array.isArray(v) ? v : [puntosDe(o as Oficio, v as number)]]));

/** «???»: cada vida deja la marca a la que llegó en cada cosa que practicó. */
export function recordar(g: Guardado, h: Heroe) {
	const m = { ...g.marcas[h.personaje] };
	for (const o of OFICIOS) if (h.practica[o] > 0) m[o] = [...(m[o] ?? []), h.practica[o]].sort((a, b) => b - a).slice(0, 60);
	g.marcas = { ...g.marcas, [h.personaje]: m };
}
/** Personajes que esta partida acaba de abrir. */
export function porAbrir(g: Guardado, p: Partida, h: Heroe): Personaje[] {
	const cumple: Record<Personaje, boolean> = { humano: true, brotal: p.jefes > 0, elfo: h.piezas.length >= 8, nacaro: h.burlas >= 15, rata: p.terminada && p.olaMax < 3, petreo: h.golpes >= 50, ave: h.practica.recoleccion >= 30, humo: g.reacciones.length >= 5 };
	return NOMBRES_PERSONAJE.filter((x) => cumple[x] && !g.abiertos.includes(x));
}

/** El reto de un día: misma semilla, raza y arma para todo el mundo, y sin «???». */
export function retoDe(fecha: string) {
	let n = 2166136261;
	for (const c of fecha) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0;
	return { semilla: n || 1, raza: NOMBRES_PERSONAJE[n % NOMBRES_PERSONAJE.length], arma: TIPOS_ARMA[(n >>> 8) % TIPOS_ARMA.length] };
}
export const hoy = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Locuras, no paciencia. Se revisan al terminar cada vida. */
export const LOGROS: Record<string, { nombre: string; nota: string; cumple: (p: Partida, h: Heroe, g: Guardado) => boolean }> = {
	regalada: { nombre: 'A caballo regalado', nota: 'Llegar a la ola 10 con el arma del principio.', cumple: (p, h) => p.olaMax >= 10 && /Regalad/.test(h.arma.nombre) },
	intocable: { nombre: 'Ni me despeinaste', nota: 'Atravesar 60 ataques en una vida.', cumple: (_, h) => h.burlas >= 60 },
	millon: { nombre: 'Se me fue la mano', nota: 'Pegar un millón de un solo golpe.', cumple: (p) => p.mayorGolpe >= 1e6 },
	pacifico: { nombre: 'Objetor de conciencia', nota: 'Pasar la ola 5 sin lanzar un hechizo.', cumple: (p, h) => p.olaMax > 5 && !['fuego', 'hielo', 'rayo', 'sombra', 'luz', 'agua', 'viento', 'piedra', 'niebla'].some((e) => h.practica[e as 'fuego']) },
	sabio: { nombre: 'Químico de garaje', nota: 'Descubrir las quince reacciones.', cumple: (_p, _h, g) => g.reacciones.length >= 15 },
	saco: { nombre: 'Saco de papas', nota: 'Aguantar 120 golpes en una vida.', cumple: (_, h) => h.practica.aguante >= 120 },
	joyero: { nombre: 'De punta en blanco', nota: 'Llevar armadura, anillo y collar épicos o mejores.', cumple: (_, h) => Object.values(h.equipo).every((x) => x && x.rareza >= 3) },
	terco: { nombre: 'Terco de profesión', nota: 'Mejorar un arma diez veces.', cumple: (_, h) => (h.arma.mejoras ?? 0) >= 10 },
	monte: { nombre: 'Vine por la madera', nota: 'Sumar 100 de Recolección en una vida.', cumple: (_, h) => h.practica.recoleccion >= 100 },
	final: { nombre: 'Buenos días', nota: 'Vencer a La Noche.', cumple: (p) => p.amanecio },
	jefes: { nombre: 'Los tres del cuento', nota: 'Vencer a los tres jefes en una vida.', cumple: (p) => p.jefes >= 3 },
	hondo: { nombre: 'Aquí ya no hay mapa', nota: 'Llegar a la ola 30.', cumple: (p) => p.olaMax >= 30 },
	rico: { nombre: 'Colchón con monedas', nota: 'Tener 3000 de oro a la vez.', cumple: (_, h) => h.oro >= 3000 }
};

/** Al ascender se recuerda todo: cada estadística vuelve a la mejor marca de cualquiera de tus razas. */
export function recuerdos(g: Guardado): Partial<Record<Oficio, number>> {
	const r: Partial<Record<Oficio, number>> = {};
	for (const m of Object.values(g.marcas)) for (const [o, l] of Object.entries(m)) r[o as Oficio] = Math.max(r[o as Oficio] ?? 0, ...l);
	return r;
}
