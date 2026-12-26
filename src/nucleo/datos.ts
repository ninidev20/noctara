// Todo lo que se puede agregar sin tocar las reglas: armas, piezas de hechizo, personajes, bichos y zonas.

// ── Armas ──────────────────────────────────────────────────────────────────────
export type TipoArma = 'espada' | 'varita' | 'lanza' | 'martillo' | 'dagas' | 'arco' | 'guadana' | 'punos' | 'campana';
export interface ClaseArma {
	nombre: string;
	femenino: boolean;
	plural?: boolean;
	dano: number;
	cadencia: number;
	/** Cómo pega su golpe básico. */
	forma: 'arco' | 'linea' | 'area' | 'bala';
	alcance: number;
	/** Cuánto potencia los hechizos. */
	magia: number;
	nota: string;
}
export const ARMAS: Record<TipoArma, ClaseArma> = {
	espada: { nombre: 'Espada', femenino: true, dano: 1, cadencia: 0.3, forma: 'arco', alcance: 34, magia: 1, nota: 'Barre lo que tienes enfrente.' },
	varita: { nombre: 'Varita', femenino: true, dano: 0.85, cadencia: 0.34, forma: 'bala', alcance: 190, magia: 1.7, nota: 'Dispara de lejos y potencia tus hechizos.' },
	lanza: { nombre: 'Lanza', femenino: true, dano: 1.25, cadencia: 0.4, forma: 'linea', alcance: 58, magia: 1, nota: 'Atraviesa a todos los que estén en fila.' },
	martillo: { nombre: 'Martillo', femenino: false, dano: 2.7, cadencia: 0.78, forma: 'area', alcance: 24, magia: 0.9, nota: 'Lento, pero aturde a todo el montón.' },
	dagas: { nombre: 'Dagas', femenino: true, plural: true, dano: 0.55, cadencia: 0.15, forma: 'arco', alcance: 27, magia: 1, nota: 'Rapidísimas y muy de cerca.' },
	arco: { nombre: 'Arco', femenino: false, dano: 1.5, cadencia: 0.55, forma: 'bala', alcance: 260, magia: 1.1, nota: 'Una flecha cruza media horda.' },
	guadana: { nombre: 'Guadaña', femenino: true, dano: 1.7, cadencia: 0.62, forma: 'arco', alcance: 50, magia: 1.1, nota: 'Barre muy ancho y los arrastra hacia ti.' },
	punos: { nombre: 'Puños', femenino: false, plural: true, dano: 0.62, cadencia: 0.17, forma: 'arco', alcance: 23, magia: 0.9, nota: 'Pegadito, y cada golpe los hace retroceder.' },
	campana: { nombre: 'Campana', femenino: true, dano: 1.15, cadencia: 0.6, forma: 'area', alcance: 0, magia: 1.5, nota: 'Suena a tu alrededor y potencia tus hechizos.' }
};
export const TIPOS_ARMA = Object.keys(ARMAS) as TipoArma[];

/** Los tres primeros se encadenan; `carga` sale al soltar el botón fuerte y `remate` tras un esquive perfecto. */
export type ClaseGolpe = 'uno' | 'dos' | 'tres' | 'carga' | 'remate';
export const CADENA: ClaseGolpe[] = ['uno', 'dos', 'tres'];
export interface Golpe {
	/** Barrido en arco, línea recta, golpe en área o proyectiles. */
	forma: 'arco' | 'linea' | 'area' | 'bala';
	dano: number;
	alcance: number;
	/** Medio arco (rad), medio ancho (px), radio (px) o velocidad (px/s), según la forma. */
	medida: number;
	empuje: number;
	/** Cuánto se demora el siguiente golpe, sobre la cadencia del arma. */
	demora: number;
	/** Fuerza que rompe la postura: 0 nada, 1 tambalea, 2 tumba. */
	impacto: 0 | 1 | 2;
	balas?: number;
	perfora?: number;
	radio?: number;
	/** Segundos que el héroe se lanza hacia donde apunta. */
	arranque?: number;
	veces?: number;
}
const g = (forma: Golpe['forma'], dano: number, alcance: number, medida: number, empuje: number, demora: number, impacto: Golpe['impacto'], mas: Partial<Golpe> = {}): Golpe =>
	({ forma, dano, alcance, medida, empuje, demora, impacto, ...mas });
const VUELTA = Math.PI;
export const GOLPES = {
	espada: {
		uno: g('arco', 0.95, 34, 1.15, 150, 1, 0), dos: g('arco', 0.95, 34, 1.15, 150, 1, 0), tres: g('arco', 1.6, 40, 1.6, 300, 1.4, 1, { arranque: 0.05 }),
		carga: g('arco', 4.2, 52, VUELTA, 380, 1.4, 2), remate: g('arco', 3.4, 48, VUELTA, 320, 1, 2)
	},
	varita: {
		uno: g('bala', 0.8, 190, 230, 60, 1, 0), dos: g('bala', 0.8, 190, 230, 60, 1, 0), tres: g('bala', 0.62, 190, 250, 110, 1.3, 1, { balas: 3 }),
		carga: g('bala', 4.6, 230, 170, 260, 1.5, 2, { radio: 11, perfora: 9 }), remate: g('bala', 1.2, 200, 260, 160, 1, 1, { balas: 9 })
	},
	lanza: {
		uno: g('linea', 1.15, 58, 9, 110, 1, 0), dos: g('linea', 1.15, 58, 9, 110, 1, 0), tres: g('arco', 1.7, 58, 1.35, 280, 1.4, 1),
		carga: g('linea', 4.8, 74, 15, 320, 1.4, 2, { arranque: 0.24 }), remate: g('linea', 4, 120, 13, 260, 1, 2)
	},
	martillo: {
		uno: g('area', 2.5, 24, 33, 260, 1, 1), dos: g('area', 2.5, 24, 33, 260, 1, 1), tres: g('area', 4, 28, 47, 420, 1.3, 2),
		carga: g('area', 7.5, 10, 74, 520, 1.3, 2, { arranque: 0.12 }), remate: g('area', 5.5, 0, 66, 480, 1, 2)
	},
	dagas: {
		uno: g('arco', 0.52, 27, 0.95, 40, 1, 0), dos: g('arco', 0.52, 27, 0.95, 40, 1, 0), tres: g('linea', 0.95, 40, 12, 130, 1.7, 1, { arranque: 0.08 }),
		carga: g('linea', 0.95, 70, 16, 90, 2.4, 1, { arranque: 0.2, veces: 5 }), remate: g('arco', 0.8, 40, VUELTA, 80, 1.4, 1, { veces: 4 })
	},
	arco: {
		uno: g('bala', 1.4, 260, 360, 100, 1, 0, { perfora: 4 }), dos: g('bala', 1.4, 260, 360, 100, 1, 0, { perfora: 4 }), tres: g('bala', 1, 260, 380, 150, 1.25, 1, { balas: 3, perfora: 3 }),
		carga: g('bala', 6, 420, 620, 360, 1.3, 2, { perfora: 99, radio: 7 }), remate: g('bala', 1.5, 260, 400, 180, 1, 1, { balas: 7, perfora: 3 })
	}
} as Record<TipoArma, Record<ClaseGolpe, Golpe>>;
Object.assign(GOLPES, {
	guadana: {
		uno: g('arco', 1.6, 50, 1.7, -170, 1, 0), dos: g('arco', 1.6, 50, 1.7, -170, 1, 0), tres: g('arco', 2.7, 56, 2.3, -300, 1.3, 1),
		carga: g('arco', 6.4, 74, VUELTA, -420, 1.4, 2), remate: g('arco', 5, 66, VUELTA, 340, 1, 2)
	},
	punos: {
		uno: g('arco', 0.6, 23, 0.9, 110, 1, 0), dos: g('arco', 0.6, 23, 0.9, 110, 1, 0), tres: g('arco', 1.5, 27, 1.1, 420, 1.6, 2, { arranque: 0.05 }),
		carga: g('linea', 5, 40, 17, 620, 1.8, 2, { arranque: 0.16 }), remate: g('arco', 1, 34, VUELTA, 60, 1.4, 1, { veces: 4 })
	},
	campana: {
		uno: g('area', 1.05, 0, 46, 130, 1, 0), dos: g('area', 1.05, 0, 46, 130, 1, 0), tres: g('area', 1.8, 0, 64, 280, 1.3, 1),
		carga: g('area', 5, 0, 96, 460, 1.4, 2), remate: g('area', 3.6, 0, 84, 380, 1, 2)
	}
} satisfies Partial<typeof GOLPES>);
export const NOTA_CARGA: Record<TipoArma, string> = {
	espada: 'Giro completo', varita: 'Orbe enorme', lanza: 'Embestida', martillo: 'Terremoto', dagas: 'Cinco cortes al pasar', arco: 'Flecha que atraviesa todo', guadana: 'Siega en redondo', punos: 'Puñetazo que atraviesa', campana: 'Campanada'
};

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
export type Elemento = 'fuego' | 'hielo' | 'rayo' | 'sombra' | 'luz' | 'agua' | 'viento' | 'piedra' | 'niebla';
export type Forma = 'proyectil' | 'cono' | 'circulo' | 'lluvia' | 'muro' | 'orbe' | 'trampa' | 'haz';
export type Efecto = 'quema' | 'empuja' | 'salta' | 'drena' | 'atrae' | 'divide' | 'clava' | 'huella';
/** Los modificadores del idioma: cada uno da algo y cobra algo. */
export type Modificador = 'vei' | 'lau' | 'sei';
export type Pieza = Elemento | Forma | Efecto | Modificador;
export interface Hechizo { e: Elemento; f: Forma; x: Efecto; m?: Modificador | null }

export const ELEMENTOS: Record<Elemento, { nombre: string; raiz: string; color: string; claro: string; nota: string }> = {
	fuego: { nombre: 'Fuego', raiz: 'kar', color: '#ff7a3c', claro: '#ffe08a', nota: 'Pega más fuerte que los demás.' },
	hielo: { nombre: 'Hielo', raiz: 'mairon', color: '#7fd4f0', claro: '#f0fcff', nota: 'Deja lentos a los que toca.' },
	rayo: { nombre: 'Rayo', raiz: 'zarin', color: '#ffe14d', claro: '#fffde0', nota: 'A veces aturde.' },
	sombra: { nombre: 'Sombra', raiz: 'vesh', color: '#b07be0', claro: '#ecd6ff', nota: 'Hace más daño a los heridos.' },
	luz: { nombre: 'Luz', raiz: 'gais', color: '#fff2b0', claro: '#ffffff', nota: 'Castiga a jefes y moles.' },
	agua: { nombre: 'Agua', raiz: 'velar', color: '#4aa3e0', claro: '#cdefff', nota: 'Arrastra y empapa.' },
	viento: { nombre: 'Viento', raiz: 'fael', color: '#a8e6c8', claro: '#f2fff8', nota: 'Los avienta lejos.' },
	piedra: { nombre: 'Piedra', raiz: 'kelan', color: '#c9a27a', claro: '#f4e3c8', nota: 'Les rompe la postura.' },
	niebla: { nombre: 'Niebla', raiz: 'vash', color: '#b9b4d8', claro: '#f3f0ff', nota: 'Los desorienta: tardan más en atacar.' }
};
export const FORMAS: Record<Forma, { nombre: string; raiz: string; dano: number; recarga: number; nota: string }> = {
	proyectil: { nombre: 'Proyectil', raiz: 'vaum', dano: 2.6, recarga: 2.4, nota: 'Vuela recto y atraviesa a varios.' },
	cono: { nombre: 'Cono', raiz: 'daiven', dano: 2.2, recarga: 3.6, nota: 'Barre todo lo que tienes enfrente.' },
	circulo: { nombre: 'Círculo', raiz: 'naelor', dano: 2.8, recarga: 5.5, nota: 'Estalla a tu alrededor.' },
	lluvia: { nombre: 'Lluvia', raiz: 'melun', dano: 2.1, recarga: 8, nota: 'Cae ocho veces donde apuntas.' },
	muro: { nombre: 'Muro', raiz: 'shorun', dano: 0.7, recarga: 7, nota: 'Una pared que lastima a quien la cruza.' },
	orbe: { nombre: 'Orbe', raiz: 'veiran', dano: 0.8, recarga: 8, nota: 'Tres esferas giran a tu alrededor.' },
	trampa: { nombre: 'Trampa', raiz: 'galun', dano: 5, recarga: 4.5, nota: 'Espera en el suelo hasta que alguien la pise.' },
	haz: { nombre: 'Haz', raiz: 'dauren', dano: 0.75, recarga: 5, nota: 'Un chorro recto que sigue a donde miras.' }
};
export const EFECTOS: Record<Efecto, { nombre: string; raiz: string; nota: string }> = {
	quema: { nombre: 'Persiste', raiz: 'surel', nota: 'Sigue doliendo tres segundos.' },
	empuja: { nombre: 'Empuja', raiz: 'taren', nota: 'Los manda a volar.' },
	salta: { nombre: 'Se repite', raiz: 'shair', nota: 'Salta a dos bichos más.' },
	drena: { nombre: 'Drena', raiz: 'voda', nota: 'Te cura un poco por cada golpe.' },
	atrae: { nombre: 'Atrae', raiz: 'zorel', nota: 'Los junta en un montón.' },
	divide: { nombre: 'Divide', raiz: 'koren', nota: 'Suelta dos esquirlas al pegar.' },
	clava: { nombre: 'Detiene', raiz: 'saiven', nota: 'Los deja clavados un momento.' },
	huella: { nombre: 'Deja huella', raiz: 'luren', nota: 'El suelo sigue pegando un rato.' }
};
export const MODIFICADORES: Record<Modificador, { nombre: string; raiz: string; nota: string; dano: number; ancho: number; dura: number; recarga: number }> = {
	vei: { nombre: 'Amplio', raiz: 'vei', nota: 'Más grande, pero tarda más en volver.', dano: 1, ancho: 1.45, dura: 1, recarga: 1.4 },
	lau: { nombre: 'Sostenido', raiz: 'lau', nota: 'Dura mucho más, pero pega más suave.', dano: 0.75, ancho: 1, dura: 1.9, recarga: 1.1 },
	sei: { nombre: 'Preciso', raiz: 'sei', nota: 'Pega mucho más, en menos espacio.', dano: 1.6, ancho: 0.65, dura: 1, recarga: 1 }
};

// ── Reacciones: un elemento sobre la huella de otro ────────────────────────────
export interface Reaccion {
	nombre: string;
	de: [Elemento, Elemento];
	/** Lo que se lee en el grimorio antes de descubrirla. */
	pista: string;
	/** Qué pasa, una vez descubierta. */
	nota: string;
	dano: number;
	/** Alcance alrededor del golpe; 0 es solo a ese bicho. */
	r: number;
	aturde?: number;
	lento?: number;
	ardor?: boolean;
	atrae?: boolean;
	empuja?: boolean;
	cura?: number;
	postura?: number;
	/** Deja el suelo pegando estos segundos. */
	campo?: number;
	cadena?: number;
}
export const REACCIONES = {
	quiebre: { nombre: 'Quiebre', de: ['hielo', 'rayo'], pista: 'Lo que está rígido no aguanta un latigazo.', nota: 'Se parte: un solo golpe enorme.', dano: 3.4, r: 0, postura: 0.4 },
	estallido: { nombre: 'Estallido', de: ['niebla', 'fuego'], pista: 'Nunca prendas un farol donde no ves.', nota: 'La niebla revienta entera.', dano: 2, r: 72, empuja: true },
	eclipse: { nombre: 'Eclipse', de: ['sombra', 'luz'], pista: 'Dos que no caben en el mismo cielo.', nota: 'Todos alrededor se quedan pasmados.', dano: 1.5, r: 80, aturde: 1.6 },
	vapor: { nombre: 'Vapor', de: ['fuego', 'hielo'], pista: 'Un baño caliente en pleno invierno.', nota: 'Quema y no deja correr.', dano: 1.3, r: 52, lento: 3 },
	descarga: { nombre: 'Descarga', de: ['agua', 'rayo'], pista: 'Por eso no se nada con tormenta.', nota: 'Salta de mojado en mojado.', dano: 1.4, r: 0, cadena: 6 },
	congelado: { nombre: 'Congelado', de: ['agua', 'hielo'], pista: 'Un charco que se olvida de moverse.', nota: 'Quedan hechos estatua.', dano: 0.8, r: 34, aturde: 2.4 },
	hervor: { nombre: 'Hervor', de: ['agua', 'fuego'], pista: 'La olla, sin la olla.', nota: 'Escalda y sigue doliendo.', dano: 1.8, r: 30, ardor: true },
	incendio: { nombre: 'Incendio', de: ['viento', 'fuego'], pista: 'Sóplale, a ver qué pasa.', nota: 'El fuego se riega a todos.', dano: 1, r: 78, ardor: true },
	torbellino: { nombre: 'Torbellino', de: ['viento', 'niebla'], pista: 'Cuando la bruma aprende a bailar.', nota: 'Los traga a todos al centro.', dano: 0.9, r: 95, atrae: true },
	lodo: { nombre: 'Lodo', de: ['piedra', 'agua'], pista: 'Camino de tierra después del aguacero.', nota: 'El suelo los agarra un buen rato.', dano: 0.35, r: 44, lento: 4, campo: 4 },
	iman: { nombre: 'Imán', de: ['piedra', 'rayo'], pista: 'Hay rocas que saben llamar.', nota: 'Los junta y los sacude.', dano: 1.2, r: 80, atrae: true, aturde: 0.6 },
	magma: { nombre: 'Magma', de: ['piedra', 'fuego'], pista: 'Hasta lo más duro se cansa del calor.', nota: 'El suelo queda ardiendo.', dano: 0.7, r: 40, campo: 3.5, ardor: true },
	ventisca: { nombre: 'Ventisca', de: ['hielo', 'viento'], pista: 'El frío, con prisa.', nota: 'Enfría y arrastra a la horda.', dano: 1, r: 85, lento: 3, empuja: true },
	pesadilla: { nombre: 'Pesadilla', de: ['sombra', 'niebla'], pista: 'Lo que se mueve cuando nadie ve nada.', nota: 'Se quedan mirando algo que no está.', dano: 1.2, r: 66, aturde: 1.3 },
	arcoiris: { nombre: 'Arcoíris', de: ['luz', 'agua'], pista: 'Sale cuando ya pasó lo feo.', nota: 'Te cura mientras los golpea.', dano: 1, r: 60, cura: 0.08 }
} satisfies Record<string, Reaccion>;
export type NombreReaccion = keyof typeof REACCIONES;
export const reaccionDe = (a: Elemento, b: Elemento) =>
	(Object.keys(REACCIONES) as NombreReaccion[]).find((k) => { const [x, y] = REACCIONES[k].de as [Elemento, Elemento]; return (x === a && y === b) || (x === b && y === a); }) ?? null;
/** Con 100 puntos en un elemento se escoge uno de dos caminos. */
export const CAMINOS = { furia: { nombre: 'Furia', nota: 'Pega un 35 % más.' }, eco: { nombre: 'Eco', nota: 'Vuelve un 30 % más rápido.' } } as const;
export type Camino = keyof typeof CAMINOS;
export const PIDE_CAMINO = 100;
export const PIEZAS: Pieza[] = [...Object.keys(ELEMENTOS), ...Object.keys(FORMAS), ...Object.keys(EFECTOS), ...Object.keys(MODIFICADORES)] as Pieza[];
export const nombrePieza = (p: Pieza) =>
	p in ELEMENTOS ? ELEMENTOS[p as Elemento].nombre : p in FORMAS ? FORMAS[p as Forma].nombre : p in EFECTOS ? EFECTOS[p as Efecto].nombre : MODIFICADORES[p as Modificador].nombre;
export const nombreArcano = (h: Hechizo) => `${h.m ? `${MODIFICADORES[h.m].raiz}-` : ''}${ELEMENTOS[h.e].raiz} ${FORMAS[h.f].raiz} ${EFECTOS[h.x].raiz}`;

// ── Razas ─────────────────────────────────────────────────────────────────
/** La raza en la que renaces. */
export type Personaje = 'humano' | 'brotal' | 'elfo' | 'nacaro' | 'rata' | 'petreo' | 'ave' | 'humo';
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
	humano: { nombre: 'Humano', arma: 'espada', hechizo: { e: 'fuego', f: 'cono', x: 'quema' }, vida: 0.95, velocidad: 1, mana: 'Tras esquivar, pega el doble por un segundo.', comoSeAbre: '' },
	brotal: { nombre: 'Brotal', arma: 'martillo', hechizo: { e: 'luz', f: 'circulo', x: 'empuja' }, vida: 1.5, velocidad: 0.88, mana: 'Cuando lo hieren, manda a volar a los de cerca.', comoSeAbre: 'Vence a un jefe.' },
	elfo: { nombre: 'Elfo', arma: 'varita', hechizo: { e: 'hielo', f: 'proyectil', x: 'salta' }, vida: 0.8, velocidad: 1, mana: 'Sus hechizos recargan un 35 % más rápido.', comoSeAbre: 'Conoce 8 piezas de hechizo en una partida.' },
	nacaro: { nombre: 'Nácaro', arma: 'dagas', hechizo: { e: 'sombra', f: 'proyectil', x: 'drena' }, vida: 0.85, velocidad: 1.15, mana: 'Corre más y sus críticos salen el doble.', comoSeAbre: 'Atraviesa 15 embestidas en una partida.' },
	rata: { nombre: 'Rata', arma: 'punos', hechizo: { e: 'niebla', f: 'cono', x: 'empuja' }, vida: 0.75, velocidad: 1.1, mana: 'Cada golpe que recibe le enseña el doble.', comoSeAbre: 'Muere antes de la ola 3.' },
	petreo: { nombre: 'Pétreo', arma: 'campana', hechizo: { e: 'piedra', f: 'circulo', x: 'empuja' }, vida: 1.6, velocidad: 0.8, mana: 'Aguanta: todo le duele un 25 % menos.', comoSeAbre: 'Recibe 50 golpes en una vida.' },
	ave: { nombre: 'Ave', arma: 'arco', hechizo: { e: 'viento', f: 'proyectil', x: 'empuja' }, vida: 0.8, velocidad: 1.12, mana: 'El monte le rinde el doble.', comoSeAbre: 'Suma 30 de Recolección en una vida.' },
	humo: { nombre: 'Humo', arma: 'guadana', hechizo: { e: 'sombra', f: 'orbe', x: 'drena' }, vida: 0.75, velocidad: 1.05, mana: 'Cada esquive le devuelve un segundo de recarga.', comoSeAbre: 'Descubre 5 reacciones.' }
};
export const NOMBRES_PERSONAJE = Object.keys(PERSONAJES) as Personaje[];

// ── Bichos ─────────────────────────────────────────────────────────────────────
export type Especie =
	| 'murmullo' | 'zarpa' | 'mole' | 'escupidor' | 'saltarin' | 'hinchado' | 'escudero' | 'polilla' | 'llamador' | 'sombra'
	| 'topo' | 'bostezo' | 'tejedor' | 'copion' | 'racimo' | 'campanero' | 'ladron' | 'cangrejo' | 'medusa' | 'curandero' | 'erizo' | 'vela' | 'cometa' | 'cascara'
	| 'reina' | 'sapo' | 'abuela' | 'relojero' | 'noche'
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
	/** Vive solo en esta zona; más allá de la ola 30 aparece en cualquiera. */
	zona?: number;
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
	racimo: { nombre: 'Racimo', vida: 2.4, dano: 1, velocidad: 38, radio: 9, peso: 2, aviso: 0.5, ola: 3, comun: 2.5, zona: 0 },
	erizo: { nombre: 'Erizo', vida: 1.1, dano: 1.3, velocidad: 36, radio: 7, peso: 1.2, aviso: 0.65, ola: 4, comun: 2.5, zona: 0 },
	vela: { nombre: 'Vela', vida: 1.3, dano: 1, velocidad: 40, radio: 7, peso: 1.2, aviso: 0.5, ola: 6, comun: 3, zona: 1 },
	cascara: { nombre: 'Cáscara', vida: 1.7, dano: 1.3, velocidad: 40, radio: 8, peso: 2, aviso: 0.45, ola: 6, comun: 3, zona: 1 },
	cangrejo: { nombre: 'Cangrejo', vida: 2, dano: 1.3, velocidad: 54, radio: 9, peso: 2.4, aviso: 0.45, ola: 6, comun: 3, zona: 2 },
	ladron: { nombre: 'Ladrón', vida: 1.2, dano: 0.5, velocidad: 96, radio: 8, peso: 1.1, aviso: 0.25, ola: 6, comun: 1.8, zona: 2 },
	topo: { nombre: 'Topo', vida: 1.8, dano: 1.4, velocidad: 40, radio: 10, peso: 2.4, aviso: 0.5, ola: 6, comun: 3.2, zona: 3 },
	tejedor: { nombre: 'Tejedor', vida: 1.3, dano: 0.8, velocidad: 46, radio: 9, peso: 1.3, aviso: 0.55, ola: 6, comun: 3, zona: 3 },
	bostezo: { nombre: 'Bostezo', vida: 2.4, dano: 1.1, velocidad: 34, radio: 10, peso: 2.6, aviso: 0.6, ola: 6, comun: 2.4, zona: 4 },
	medusa: { nombre: 'Medusa', vida: 1, dano: 1, velocidad: 30, radio: 8, peso: 0.8, aviso: 0.5, ola: 6, comun: 3, zona: 4 },
	curandero: { nombre: 'Curandero', vida: 1.5, dano: 0, velocidad: 42, radio: 8, peso: 1.2, aviso: 0.8, ola: 6, comun: 1.4, zona: 4 },
	cometa: { nombre: 'Cometa', vida: 0.9, dano: 1.4, velocidad: 70, radio: 7, peso: 0.7, aviso: 0.4, ola: 6, comun: 3, zona: 5 },
	campanero: { nombre: 'Campanero', vida: 1.7, dano: 0, velocidad: 40, radio: 9, peso: 1.6, aviso: 0.8, ola: 6, comun: 1.4, zona: 5 },
	copion: { nombre: 'Copión', vida: 1.7, dano: 1.2, velocidad: 48, radio: 9, peso: 1.5, aviso: 0.5, ola: 6, comun: 2.6, zona: 5 },
	rey: { nombre: 'El Rey Murmullo', vida: 46, dano: 1.8, velocidad: 34, radio: 21, peso: 30, aviso: 0.7, ola: 99, comun: 0, jefe: true },
	madre: { nombre: 'La Madre Zarpa', vida: 52, dano: 1.8, velocidad: 56, radio: 20, peso: 30, aviso: 0.55, ola: 99, comun: 0, jefe: true },
	farero: { nombre: 'El Farero Apagado', vida: 60, dano: 1.8, velocidad: 28, radio: 20, peso: 40, aviso: 0.65, ola: 99, comun: 0, jefe: true },
	reina: { nombre: 'La Reina Topo', vida: 54, dano: 1.9, velocidad: 30, radio: 22, peso: 40, aviso: 0.65, ola: 99, comun: 0, jefe: true },
	sapo: { nombre: 'El Sapo de Niebla', vida: 56, dano: 1.8, velocidad: 34, radio: 21, peso: 36, aviso: 0.6, ola: 99, comun: 0, jefe: true },
	abuela: { nombre: 'La Abuela Viento', vida: 48, dano: 1.8, velocidad: 48, radio: 17, peso: 24, aviso: 0.55, ola: 99, comun: 0, jefe: true },
	relojero: { nombre: 'El Relojero', vida: 66, dano: 1.9, velocidad: 34, radio: 22, peso: 36, aviso: 0.5, ola: 99, comun: 0, jefe: true },
	noche: { nombre: 'La Noche', vida: 120, dano: 2.1, velocidad: 40, radio: 30, peso: 60, aviso: 0.5, ola: 99, comun: 0, jefe: true }
};
export const ESPECIES = Object.keys(RASGOS) as Especie[];

// ── Zonas ──────────────────────────────────────────────────────────────────────
export const OLAS_POR_ZONA = 5;
export const ZONAS: { nombre: string; arcano: string; jefe: Especie; aviso: string }[] = [
	{ nombre: 'Prado de la noche', arcano: 'arun', jefe: 'rey', aviso: '' },
	{ nombre: 'Bosque de ceniza', arcano: 'faiven tulen', jefe: 'madre', aviso: 'Caen brasas, y no distinguen bandos.' },
	{ nombre: 'Orilla del faro', arcano: 'orelan koveli', jefe: 'farero', aviso: 'La marea entra y arrastra a todos.' },
	{ nombre: 'Cueva sin luz', arcano: 'domen', jefe: 'reina', aviso: 'No se ve lejos, y el techo se cae.' },
	{ nombre: 'Pantano de niebla', arcano: 'vash', jefe: 'sapo', aviso: 'La bruma tapa, y el lodo agarra.' },
	{ nombre: 'Cumbre del viento', arcano: 'shorun', jefe: 'abuela', aviso: 'El viento empuja a todos.' }
];
/** Orden de las zonas de una vida. Cada quien empieza en el prado; lo demás se baraja. */
export type Ruta = readonly number[];
const RUTA_FIJA: Ruta = [0, 1, 2, 3, 4, 5];
export const zonaDe = (ola: number, ruta: Ruta = RUTA_FIJA) => ruta[Math.floor((Math.max(1, ola) - 1) / OLAS_POR_ZONA) % ruta.length];
/** En la ola 35 espera el Relojero, y en la 50, La Noche. */
export const OLA_FINAL = 50;
export const jefeDe = (ola: number, ruta: Ruta = RUTA_FIJA): Especie => (ola % OLA_FINAL === 0 ? 'noche' : ola % 35 === 0 ? 'relojero' : ZONAS[zonaDe(ola, ruta)].jefe);
export const esOlaDeJefe = (ola: number) => ola % OLAS_POR_ZONA === 0;

// ── Materiales, prendas y pueblo ───────────────────────────────────────────────
export type Material = 'madera' | 'piedra' | 'hierba' | 'cuerno' | 'colmillo' | 'esencia' | 'corona' | 'melena' | 'farol';
export const MATERIALES: Record<Material, { nombre: string; color: string; de: string; valor: number }> = {
	madera: { nombre: 'Madera', color: '#c98d78', de: 'De los leños y de los escuderos.', valor: 2 },
	piedra: { nombre: 'Piedra', color: '#a9a3b8', de: 'De las rocas y de las moles.', valor: 2 },
	hierba: { nombre: 'Hierba', color: '#8fcf7a', de: 'De las matas, los escupidores y los hinchados.', valor: 2 },
	cuerno: { nombre: 'Cuerno rizado', color: '#7cc0bd', de: 'De los murmullos.', valor: 2 },
	colmillo: { nombre: 'Colmillo', color: '#f7e2b4', de: 'De las zarpas y los saltarines.', valor: 3 },
	esencia: { nombre: 'Esencia', color: '#d9a8f0', de: 'De polillas, llamadores y sombras.', valor: 4 },
	corona: { nombre: 'Corona del Rey', color: '#ffd34d', de: 'Del Rey Murmullo, la Reina Topo y La Noche.', valor: 60 },
	melena: { nombre: 'Melena de la Madre', color: '#ff7a5a', de: 'De la Madre Zarpa y la Abuela Viento.', valor: 90 },
	farol: { nombre: 'Farol apagado', color: '#ffc870', de: 'Del Farero, el Sapo y el Relojero.', valor: 120 }
};
export const TROFEOS: Material[] = ['corona', 'melena', 'farol'];
export const SUELTA: Record<Especie, Material> = {
	murmullo: 'cuerno', zarpa: 'colmillo', escupidor: 'hierba', saltarin: 'colmillo', mole: 'piedra', hinchado: 'hierba', escudero: 'madera',
	polilla: 'esencia', llamador: 'esencia', sombra: 'esencia', rey: 'corona', madre: 'melena', farero: 'farol',
	topo: 'piedra', bostezo: 'cuerno', tejedor: 'hierba', copion: 'esencia', racimo: 'hierba', campanero: 'esencia', ladron: 'colmillo', cangrejo: 'piedra', medusa: 'esencia',
	curandero: 'hierba', erizo: 'colmillo', vela: 'esencia', cometa: 'cuerno', cascara: 'piedra', reina: 'corona', abuela: 'melena', sapo: 'farol', relojero: 'farol', noche: 'corona'
};
export type ClasePrenda = 'armadura' | 'anillo' | 'collar';
export const PRENDAS: Record<ClasePrenda, { nombre: string; femenino: boolean; hace: string }> = {
	armadura: { nombre: 'Armadura', femenino: true, hace: 'de vida' },
	anillo: { nombre: 'Anillo', femenino: false, hace: 'de daño con el arma' },
	collar: { nombre: 'Collar', femenino: false, hace: 'de daño con hechizos' }
};
/** De qué se hace cada cosa, en proporción. */
export const RECETAS: Record<TipoArma | ClasePrenda, Partial<Record<Material, number>>> = {
	espada: { piedra: 3, colmillo: 2, madera: 1 }, martillo: { piedra: 5, madera: 2 }, lanza: { madera: 4, colmillo: 2 },
	dagas: { colmillo: 4, piedra: 1 }, arco: { madera: 4, hierba: 2 }, varita: { madera: 2, cuerno: 3, esencia: 1 }, guadana: { madera: 3, piedra: 2, cuerno: 2 }, punos: { colmillo: 3, piedra: 2 }, campana: { piedra: 4, esencia: 1 },
	armadura: { hierba: 4, colmillo: 2, cuerno: 2 }, anillo: { piedra: 3, colmillo: 2 }, collar: { cuerno: 4, piedra: 1 }
};
export type Sitio = 'forja' | 'telar' | 'joyas' | 'mercado' | 'salida';
export const SITIOS: Record<Sitio, { nombre: string; nota: string; x: number; y: number; quien: Personaje | null }> = {
	forja: { nombre: 'La forja', nota: 'Armas nuevas y mejores', x: -92, y: -34, quien: 'brotal' },
	telar: { nombre: 'El telar', nota: 'Armaduras', x: 0, y: -74, quien: 'elfo' },
	joyas: { nombre: 'La mesa de joyas', nota: 'Anillos y collares', x: 92, y: -34, quien: 'nacaro' },
	mercado: { nombre: 'El puesto', nota: 'Comprar y vender', x: -74, y: 56, quien: 'humano' },
	salida: { nombre: 'El portal', nota: 'Volver a la noche', x: 78, y: 62, quien: null }
};

// ── Élites, caminos y encuentros ───────────────────────────────────────────────
export type RasgoElite = 'veloz' | 'dividido' | 'espejo' | 'vengativo' | 'gigante' | 'coraza';
export const ELITES: Record<RasgoElite, { nombre: string; color: string }> = {
	veloz: { nombre: 'Veloz', color: '#ffe14d' }, dividido: { nombre: 'Dividido', color: '#8fd68a' }, espejo: { nombre: 'Espejo', color: '#bfe6ff' },
	vengativo: { nombre: 'Vengativo', color: '#ff7a4a' }, gigante: { nombre: 'Gigante', color: '#e08bff' }, coraza: { nombre: 'Con coraza', color: '#c9c4d8' }
};
/** Puertas que se abren al caer un jefe: qué prometen y qué cobran durante las siguientes cinco olas. */
export type Pacto = 'furia' | 'enjambre' | 'nobleza' | 'cristal' | 'acero' | 'cosecha';
export const PACTOS: Record<Pacto, { nombre: string; promete: string; cobra: string; color: string }> = {
	furia: { nombre: 'Puerta de la furia', promete: 'el doble de oro', cobra: 'la horda pega 40 % más', color: '#ff7a4a' },
	enjambre: { nombre: 'Puerta del enjambre', promete: 'el doble de materiales', cobra: 'salen 60 % más bichos', color: '#8fd68a' },
	nobleza: { nombre: 'Puerta de la nobleza', promete: 'lo que cae es más raro', cobra: 'el triple de élites', color: '#e08bff' },
	cristal: { nombre: 'Puerta de cristal', promete: 'pegas 45 % más', cobra: 'tienes 30 % menos vida', color: '#bfe6ff' },
	acero: { nombre: 'Puerta de acero', promete: 'tu arma pega 60 % más', cobra: 'la magia tarda el doble', color: '#c9c4d8' },
	cosecha: { nombre: 'Puerta de la cosecha', promete: 'el monte rinde el triple', cobra: 'los bichos corren 25 % más', color: '#ffd34d' }
};
export type ClaseEncuentro = 'cofre' | 'altar' | 'mercader';
export const ENCUENTROS: Record<ClaseEncuentro, { nombre: string; nota: string; hacer: string }> = {
	cofre: { nombre: 'Cofre maldito', nota: 'Adentro hay algo raro. Y no está solo.', hacer: 'abrirlo' },
	altar: { nombre: 'Altar hambriento', nota: 'Pide la mitad de tu vida. Da una pieza de hechizo.', hacer: 'pagar' },
	mercader: { nombre: 'Mercader dudoso', nota: '«Confía en mí», dice, sin mirarte.', hacer: 'comprarle a ciegas' }
};

// ── Botín con alma ─────────────────────────────────────────────────────────────
export type Unica = 'rebote' | 'discute' | 'reves' | 'sedienta' | 'huella' | 'eco';
/** Armas que solo sueltan los jefes, cada una con su maña. */
export const UNICAS: Record<Unica, { nombre: string; tipo: TipoArma; nota: string }> = {
	rebote: { nombre: 'Martillo Rebotón', tipo: 'martillo', nota: 'El golpe rebota y vuelve a caer más adelante.' },
	discute: { nombre: 'Varita que Discute', tipo: 'varita', nota: 'Dispara también hacia donde ella cree que es.' },
	reves: { nombre: 'Arco del Revés', tipo: 'arco', nota: 'Cada flecha sale también para atrás.' },
	sedienta: { nombre: 'Espada Sedienta', tipo: 'espada', nota: 'Te devuelve vida con cada bicho que toca.' },
	huella: { nombre: 'Dagas de Mal Agüero', tipo: 'dagas', nota: 'Dejan sombra que sigue cortando.' },
	eco: { nombre: 'Lanza con Eco', tipo: 'lanza', nota: 'La estocada se repite un instante después.' }
};
/** Dos prendas hechas con el mismo trofeo despiertan algo. */
export const CONJUNTOS: Partial<Record<Material, { nombre: string; nota: string }>> = {
	corona: { nombre: 'Realeza murmullo', nota: 'Los golpes fuertes pegan 40 % más.' },
	melena: { nombre: 'Sangre de la Madre', nota: 'Te mueves y atacas 18 % más rápido.' },
	farol: { nombre: 'Luz del Farero', nota: 'Tus hechizos vuelven 30 % más rápido.' }
};
/** Las formas se abren con la «???» de cada raza, igual que en el cuento. */
export const FORMAS_RAZA = [{ pide: 0, nombre: '' }, { pide: 100, nombre: 'Segunda forma' }, { pide: 1000, nombre: 'Tercera forma' }] as const;
export const formaDe = (don: number) => (don >= 1000 ? 2 : don >= 100 ? 1 : 0);
export const ESQUIVES: Record<Personaje, string> = {
	humano: 'Rueda. Tras 150 puntos en algo, lo aprende el doble de rápido.',
	elfo: 'No rueda: desaparece y sale más allá, atravesando todo.',
	brotal: 'No se aparta: se planta, aguanta todo y empuja a quien lo rodea.',
	nacaro: 'Se desliza más lejos y deja agua que empapa.',
	rata: 'Se hace la muerta: nada la toca y la horda se queda confundida.',
	petreo: 'Embiste de frente y se lleva por delante a quien encuentre.',
	ave: 'Planea por encima de todos, bien lejos.',
	humo: 'Se deshace un momento y deja niebla donde estaba.'
};
