// Todo lo que se puede agregar sin tocar las reglas: armas, piezas de hechizo, personajes, bichos y zonas.

// ── Armas ──────────────────────────────────────────────────────────────────────
export type TipoArma = 'espada' | 'varita' | 'lanza' | 'martillo' | 'dagas' | 'arco';
export interface ClaseArma {
	nombre: string;
	femenino: boolean;
	plural?: boolean;
	dano: number;
	cadencia: number;
	/** Cómo pega: barrido en arco, línea recta, golpe en área o proyectil. */
	forma: 'arco' | 'linea' | 'area' | 'bala';
	alcance: number;
	/** Medio arco (rad), medio ancho (px), radio (px) o velocidad (px/s), según la forma. */
	medida: number;
	empuje: number;
	perfora?: number;
	/** Cuánto potencia los hechizos. */
	magia: number;
	nota: string;
}
export const ARMAS: Record<TipoArma, ClaseArma> = {
	espada: { nombre: 'Espada', femenino: true, dano: 1, cadencia: 0.3, forma: 'arco', alcance: 34, medida: 1.15, empuje: 170, magia: 1, nota: 'Barre lo que tienes enfrente.' },
	varita: { nombre: 'Varita', femenino: true, dano: 0.85, cadencia: 0.34, forma: 'bala', alcance: 190, medida: 230, empuje: 60, perfora: 1, magia: 1.7, nota: 'Dispara de lejos y potencia tus hechizos.' },
	lanza: { nombre: 'Lanza', femenino: true, dano: 1.25, cadencia: 0.4, forma: 'linea', alcance: 58, medida: 9, empuje: 130, magia: 1, nota: 'Atraviesa a todos los que estén en fila.' },
	martillo: { nombre: 'Martillo', femenino: false, dano: 2.7, cadencia: 0.78, forma: 'area', alcance: 24, medida: 33, empuje: 280, magia: 0.9, nota: 'Lento, pero aturde a todo el montón.' },
	dagas: { nombre: 'Dagas', femenino: true, plural: true, dano: 0.55, cadencia: 0.15, forma: 'arco', alcance: 27, medida: 0.95, empuje: 50, magia: 1, nota: 'Rapidísimas y muy de cerca.' },
	arco: { nombre: 'Arco', femenino: false, dano: 1.5, cadencia: 0.55, forma: 'bala', alcance: 260, medida: 360, empuje: 110, perfora: 4, magia: 1.1, nota: 'Una flecha cruza media horda.' }
};
export const TIPOS_ARMA = Object.keys(ARMAS) as TipoArma[];

export const RAREZAS = [
	{ nombre: 'Común', factor: 1, extras: 0, peso: 52, color: '#d9dfc8' },
	{ nombre: 'Buena', factor: 1.2, extras: 1, peso: 27, color: '#8fd68a' },
	{ nombre: 'Rara', factor: 1.5, extras: 2, peso: 14, color: '#7cc4ff' },
	{ nombre: 'Épica', factor: 2, extras: 3, peso: 5.8, color: '#e08bff' },
	{ nombre: 'Absurda', factor: 4, extras: 4, peso: 1.2, color: '#ffd34d' }
] as const;

export type Extra = 'critico' | 'prisa' | 'largo' | 'sangre' | 'filo' | 'eco';
export const EXTRAS: Record<Extra, { texto: string; min: number; max: number }> = {
	critico: { texto: '% de crítico', min: 5, max: 18 },
	prisa: { texto: '% más rápida', min: 8, max: 25 },
	largo: { texto: '% de alcance', min: 10, max: 30 },
	sangre: { texto: '% de vida por baja', min: 1, max: 3 },
	filo: { texto: '% de daño', min: 10, max: 40 },
	eco: { texto: '% de pegar doble', min: 6, max: 20 }
};
export const APODOS: [string, string][] = [
	['Prestado', 'Prestada'], ['Gritón', 'Gritona'], ['con Hambre', 'con Hambre'], ['Sin Garantía', 'Sin Garantía'],
	['Desvelado', 'Desvelada'], ['de la Suegra', 'de la Suegra'], ['Mal Afilado', 'Mal Afilada'], ['que Muerde', 'que Muerde'],
	['Embrujado a Medias', 'Embrujada a Medias'], ['del Vecino', 'del Vecino'], ['Rencoroso', 'Rencorosa'], ['de Remate', 'de Remate'],
	['con Opiniones', 'con Opiniones'], ['Casi Nuevo', 'Casi Nueva'], ['del Fin del Mundo', 'del Fin del Mundo'], ['Demasiado Largo', 'Demasiado Larga']
];

// ── Hechizos: elemento + forma + efecto ────────────────────────────────────────
// `raiz` viene del diccionario arcano de Aevora.
export type Elemento = 'fuego' | 'hielo' | 'rayo' | 'sombra' | 'luz';
export type Forma = 'proyectil' | 'cono' | 'circulo' | 'lluvia';
export type Efecto = 'quema' | 'empuja' | 'salta' | 'drena';
export type Pieza = Elemento | Forma | Efecto;
export interface Hechizo { e: Elemento; f: Forma; x: Efecto }

export const ELEMENTOS: Record<Elemento, { nombre: string; raiz: string; color: string; claro: string; nota: string }> = {
	fuego: { nombre: 'Fuego', raiz: 'kar', color: '#ff7a3c', claro: '#ffe08a', nota: 'Pega más fuerte que los demás.' },
	hielo: { nombre: 'Hielo', raiz: 'mairon', color: '#7fd4f0', claro: '#f0fcff', nota: 'Deja lentos a los que toca.' },
	rayo: { nombre: 'Rayo', raiz: 'zarin', color: '#ffe14d', claro: '#fffde0', nota: 'A veces aturde.' },
	sombra: { nombre: 'Sombra', raiz: 'vesh', color: '#b07be0', claro: '#ecd6ff', nota: 'Hace más daño a los heridos.' },
	luz: { nombre: 'Luz', raiz: 'gais', color: '#fff2b0', claro: '#ffffff', nota: 'Castiga a jefes y moles.' }
};
export const FORMAS: Record<Forma, { nombre: string; raiz: string; dano: number; recarga: number; nota: string }> = {
	proyectil: { nombre: 'Proyectil', raiz: 'vaum', dano: 2.6, recarga: 2.4, nota: 'Vuela recto y atraviesa a varios.' },
	cono: { nombre: 'Cono', raiz: 'daiven', dano: 2.2, recarga: 3.6, nota: 'Barre todo lo que tienes enfrente.' },
	circulo: { nombre: 'Círculo', raiz: 'naelor', dano: 2.8, recarga: 5.5, nota: 'Estalla a tu alrededor.' },
	lluvia: { nombre: 'Lluvia', raiz: 'melun', dano: 2.1, recarga: 8, nota: 'Cae ocho veces donde apuntas.' }
};
export const EFECTOS: Record<Efecto, { nombre: string; raiz: string; nota: string }> = {
	quema: { nombre: 'Persiste', raiz: 'surel', nota: 'Sigue doliendo tres segundos.' },
	empuja: { nombre: 'Empuja', raiz: 'taren', nota: 'Los manda a volar.' },
	salta: { nombre: 'Se repite', raiz: 'shair', nota: 'Salta a dos bichos más.' },
	drena: { nombre: 'Drena', raiz: 'voda', nota: 'Te cura un poco por cada golpe.' }
};
export const PIEZAS: Pieza[] = [...Object.keys(ELEMENTOS), ...Object.keys(FORMAS), ...Object.keys(EFECTOS)] as Pieza[];
export const nombrePieza = (p: Pieza) =>
	p in ELEMENTOS ? ELEMENTOS[p as Elemento].nombre : p in FORMAS ? FORMAS[p as Forma].nombre : EFECTOS[p as Efecto].nombre;
export const nombreArcano = (h: Hechizo) => `${ELEMENTOS[h.e].raiz} ${FORMAS[h.f].raiz} ${EFECTOS[h.x].raiz}`;

// ── Personajes ─────────────────────────────────────────────────────────────────
export type Personaje = 'brasa' | 'mole' | 'bruja' | 'zorro';
export interface FichaPersonaje {
	nombre: string;
	arma: TipoArma;
	hechizo: Hechizo;
	vida: number;
	velocidad: number;
	mana: string;
	comoSeAbre: string;
}
export const PERSONAJES: Record<Personaje, FichaPersonaje> = {
	brasa: { nombre: 'Vera', arma: 'espada', hechizo: { e: 'fuego', f: 'cono', x: 'quema' }, vida: 1, velocidad: 1, mana: 'Tras esquivar, pega el doble por un segundo.', comoSeAbre: '' },
	mole: { nombre: 'Olmo', arma: 'martillo', hechizo: { e: 'luz', f: 'circulo', x: 'empuja' }, vida: 1.5, velocidad: 0.88, mana: 'Cuando lo hieren, manda a volar a los de cerca.', comoSeAbre: 'Vence a un jefe.' },
	bruja: { nombre: 'Iria', arma: 'varita', hechizo: { e: 'hielo', f: 'proyectil', x: 'salta' }, vida: 0.8, velocidad: 1, mana: 'Sus hechizos recargan un 35 % más rápido.', comoSeAbre: 'Conoce 8 piezas de hechizo en una partida.' },
	zorro: { nombre: 'Tizo', arma: 'dagas', hechizo: { e: 'sombra', f: 'proyectil', x: 'drena' }, vida: 0.85, velocidad: 1.15, mana: 'Corre más y sus críticos salen el doble.', comoSeAbre: 'Atraviesa 15 embestidas en una partida.' }
};
export const NOMBRES_PERSONAJE = Object.keys(PERSONAJES) as Personaje[];

// ── Bichos ─────────────────────────────────────────────────────────────────────
export type Especie =
	| 'murmullo' | 'zarpa' | 'mole' | 'escupidor' | 'saltarin' | 'hinchado' | 'escudero' | 'polilla' | 'llamador' | 'sombra'
	| 'rey' | 'madre' | 'farero';
export interface Rasgos {
	nombre: string;
	vida: number;
	dano: number;
	velocidad: number;
	radio: number;
	peso: number;
	/** Segundos de aviso antes de atacar. */
	aviso: number;
	/** Desde qué ola aparece y qué tan común es. */
	ola: number;
	comun: number;
	jefe?: boolean;
}
export const RASGOS: Record<Especie, Rasgos> = {
	murmullo: { nombre: 'Murmullo', vida: 1, dano: 1, velocidad: 46, radio: 6, peso: 1, aviso: 0.45, ola: 1, comun: 10 },
	zarpa: { nombre: 'Zarpa', vida: 0.6, dano: 0.8, velocidad: 78, radio: 6, peso: 0.8, aviso: 0.32, ola: 2, comun: 5 },
	escupidor: { nombre: 'Escupidor', vida: 0.8, dano: 0.8, velocidad: 40, radio: 6, peso: 1, aviso: 0.55, ola: 3, comun: 3 },
	saltarin: { nombre: 'Saltarín', vida: 1.2, dano: 1.3, velocidad: 42, radio: 7, peso: 1.4, aviso: 0.4, ola: 4, comun: 3 },
	mole: { nombre: 'Mole', vida: 7, dano: 2.2, velocidad: 30, radio: 12, peso: 5, aviso: 0.75, ola: 4, comun: 0.8 },
	hinchado: { nombre: 'Hinchado', vida: 0.9, dano: 1.9, velocidad: 62, radio: 7, peso: 1, aviso: 0.65, ola: 6, comun: 2.5 },
	escudero: { nombre: 'Escudero', vida: 1.8, dano: 1.2, velocidad: 38, radio: 7, peso: 2.4, aviso: 0.5, ola: 7, comun: 2.5 },
	polilla: { nombre: 'Polilla', vida: 0.5, dano: 0.8, velocidad: 92, radio: 5, peso: 0.6, aviso: 0.3, ola: 8, comun: 3 },
	llamador: { nombre: 'Llamador', vida: 2, dano: 0, velocidad: 44, radio: 7, peso: 1.2, aviso: 1, ola: 11, comun: 0.9 },
	sombra: { nombre: 'Sombra', vida: 1.1, dano: 1.5, velocidad: 52, radio: 6, peso: 1, aviso: 0.45, ola: 12, comun: 2.5 },
	rey: { nombre: 'El Rey Murmullo', vida: 46, dano: 1.8, velocidad: 34, radio: 17, peso: 30, aviso: 0.7, ola: 99, comun: 0, jefe: true },
	madre: { nombre: 'La Madre Zarpa', vida: 52, dano: 1.8, velocidad: 56, radio: 16, peso: 30, aviso: 0.55, ola: 99, comun: 0, jefe: true },
	farero: { nombre: 'El Farero Apagado', vida: 60, dano: 1.8, velocidad: 28, radio: 16, peso: 40, aviso: 0.65, ola: 99, comun: 0, jefe: true }
};
export const ESPECIES = Object.keys(RASGOS) as Especie[];

// ── Zonas ──────────────────────────────────────────────────────────────────────
export const OLAS_POR_ZONA = 5;
export const ZONAS: { nombre: string; arcano: string; jefe: Especie }[] = [
	{ nombre: 'Prado de la noche', arcano: 'arun', jefe: 'rey' },
	{ nombre: 'Bosque de ceniza', arcano: 'faiven tulen', jefe: 'madre' },
	{ nombre: 'Orilla del faro', arcano: 'orelan koveli', jefe: 'farero' }
];
export const zonaDe = (ola: number) => Math.floor((Math.max(1, ola) - 1) / OLAS_POR_ZONA) % ZONAS.length;
export const esOlaDeJefe = (ola: number) => ola % OLAS_POR_ZONA === 0;
