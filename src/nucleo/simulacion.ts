// Reglas de Noctara, sin pantalla ni reloj propio: mismo estado + mismas entradas = mismo resultado.
// Sirve igual para uno o dos héroes; en línea, el anfitrión la corre y el amigo manda sus entradas.
import {
	APODOS, ARMAS, CADENA, CAMINOS, MODIFICADORES, PIDE_CAMINO, REACCIONES, reaccionDe, ELEMENTOS, GOLPES, ESPECIES, EXTRAS, FORMAS, PERSONAJES, PIEZAS, PRENDAS, RAREZAS, RASGOS, RECETAS, SITIOS, SUELTA, MATERIALES, OLAS_POR_ZONA, TIPOS_ARMA, TROFEOS, ZONAS,
	esOlaDeJefe, jefeDe, zonaDe,
	CONJUNTOS, formaDe, UNICAS, type Unica, PACTOS, ELITES, type ClaseEncuentro, type Pacto, type RasgoElite, type Camino, type ClaseGolpe, type ClasePrenda, type NombreReaccion, type Reaccion, type Elemento, type Especie, type Extra, type Golpe, type Hechizo, type Material, type Personaje, type Pieza, type Sitio, type TipoArma
} from './datos';
import { ALCANCE, distancia, tocables, type Tocable } from './tocar';

export const DT = 1 / 60;

export type Orden =
	| { hueco: number; hechizo: Hechizo }
	| { camino: Elemento; cual: Camino }
	/** Lo que se pide en el pueblo. */
	| { hacer: TipoArma | ClasePrenda; trofeo: Material | null }
	| { mejorar: 'arma' | ClasePrenda }
	| { comprar: number }
	| { vender: Material }
	/** Deshace algo del suelo y pasa una virtud al arma puesta. */
	| { fundir: number }
	| { entrar: true }
	| { salir: number };
export interface Entrada {
	/** Dirección de movimiento, de largo 0 a 1. */
	mx: number;
	my: number;
	/** Ángulo de puntería en radianes; null apunta al bicho más cercano. */
	mira: number | null;
	atacar: boolean;
	esquivar: boolean;
	/** Botón fuerte: carga mientras está presionado y pega al soltarlo. */
	cargar: boolean;
	/** Hueco del hechizo que se lanza, o -1. */
	hechizo: number;
	/** Recoger lo que está a los pies, o cruzar el portal. */
	tomar: boolean;
	/** Cuál en concreto, si se señaló una (ver tocar.ts); null toma la más cercana. */
	cosa: string | null;
	/** Cambio hecho en el grimorio o en el pueblo. */
	orden: Orden | null;
}
export const QUIETO: Entrada = { mx: 0, my: 0, mira: null, atacar: false, esquivar: false, cargar: false, hechizo: -1, tomar: false, cosa: null, orden: null };

/** Las estadísticas: cada una sube un punto cada vez que haces eso. No hay niveles. */
export type Oficio = TipoArma | Elemento | 'esquive' | 'aguante' | 'recoleccion' | 'herreria' | 'sastreria' | 'joyeria';
export const OFICIOS: Oficio[] = [...TIPOS_ARMA, ...(Object.keys(ELEMENTOS) as Elemento[]), 'esquive', 'aguante', 'recoleccion', 'herreria', 'sastreria', 'joyeria'];
const NOMBRE_OFICIO: Partial<Record<Oficio, string>> = { esquive: 'Esquive', aguante: 'Aguante', recoleccion: 'Recolección', herreria: 'Herrería', sastreria: 'Sastrería', joyeria: 'Joyería' };
export const nombreOficio = (o: Oficio) => NOMBRE_OFICIO[o] ?? (o in ARMAS ? ARMAS[o as TipoArma].nombre : ELEMENTOS[o as Elemento].nombre);
/** «???»: en cada estadística, la marca a la que llegó cada vida anterior de esta raza. */
export type Marcas = Partial<Record<Oficio, number[]>>;
/** Se sube 1 más por cada vida anterior cuya marca todavía no se alcanza. */
export const ayudaDe = (m: Marcas, o: Oficio, puntos: number) => 1 + (m[o] ?? []).filter((x) => x > puntos).length;
/** El número que se ve junto a «???»: la suma de la mejor marca en cada cosa practicada. */
export const numeroDon = (m: Marcas) => Object.values(m).reduce((s, l) => s + Math.max(0, ...l), 0);

export interface Prenda {
	clase: ClasePrenda;
	nombre: string;
	rareza: number;
	/** Parte que suma: 0.5 es la mitad más. */
	poder: number;
	ola: number;
	mejoras: number;
	/** Trofeo con que se hizo: dos iguales despiertan un conjunto. */
	trofeo?: Material | null;
	extras: { clase: Extra; valor: number }[];
}
export interface Arma {
	tipo: TipoArma;
	nombre: string;
	rareza: number;
	/** Multiplicador de daño; crece con la ola en que cayó. */
	poder: number;
	ola: number;
	mejoras?: number;
	unica?: Unica;
	/** Pisos de su mundo que ya se vencieron. */
	pisos?: number;
	extras: { clase: Extra; valor: number }[];
}

export type Fase = 'nace' | 'camina' | 'avisa' | 'embiste' | 'salta' | 'descansa';
export interface Bicho {
	id: number;
	especie: Especie;
	x: number; y: number;
	/** Empujón que se va apagando. */
	ex: number; ey: number;
	vida: number; vidaMax: number;
	fase: Fase;
	reloj: number;
	/** Dirección del ataque, fijada al avisar para que se pueda esquivar. */
	dir: number;
	destello: number;
	yaPego: boolean;
	/** Tiempo hasta su próximo ataque especial. */
	espera: number;
	lento: number;
	aturdido: number;
	ardor: number;
	ardorDano: number;
	/** Jefes: qué ataque del repertorio toca. Escuderos: golpes que ha parado. */
	turno: number;
	/** Va volando por un golpe: a quien choque le hace este daño, en nombre de este héroe. */
	lanzado: number;
	lanzadoPor: number;
	/** Segundos jalando a los héroes hacia su boca. */
	aspira: number;
	/** Segundos de apuro, por la campana del Campanero. */
	prisa: number;
	/** Rasgos de élite; vacío si es de los comunes. */
	elite: RasgoElite[];
	/** Huella del último elemento que lo tocó: otro distinto encima reacciona. */
	aura: Elemento | null;
	auraReloj: number;
	/** Jefes: de 0 a 1; al llenarse quedan aturdidos. */
	postura: number;
}

export interface Bala {
	x: number; y: number; vx: number; vy: number;
	vida: number;
	radio: number;
	dano: number;
	/** Héroe que la lanzó, o -1 si es de la horda. */
	de: number;
	perfora: number;
	tocados: number[];
	hechizo: Hechizo | null;
	flecha: boolean;
	golpe: ClaseGolpe | null;
}
/** Zona que avisa en el suelo y luego estalla. */
export interface Marca {
	x: number; y: number; r: number;
	reloj: number;
	total: number;
	dano: number;
	de: number;
	hechizo: Hechizo | null;
	/** Telaraña o lodo: a quien toca lo deja lento. */
	pega?: boolean;
	/** Los hinchados también revientan a los suyos. */
	aTodos: boolean;
}
/** Magia que se queda: un muro, los orbes, una trampa, un haz o el suelo encantado. */
export interface Campo {
	modo: 'campo' | 'orbe' | 'trampa' | 'haz';
	x: number; y: number; r: number;
	dura: number; total: number;
	reloj: number;
	dano: number;
	de: number;
	hechizo: Hechizo;
	ang: number;
	/** Si nació de una reacción, ya no provoca otra. */
	mudo: boolean;
}
export interface Botin {
	id: number;
	x: number; y: number;
	/** Cada héroe tiene su propio botín. */
	de: number;
	arma: Arma | null;
	prenda: Prenda | null;
	pieza: Pieza | null;
	/** Corazón que cura. */
	cura: boolean;
	edad: number;
}

export interface Heroe {
	personaje: Personaje;
	x: number; y: number; vx: number; vy: number;
	mira: number;
	vida: number; vidaMax: number;
	arma: Arma;
	hechizos: (Hechizo | null)[];
	recargas: number[];
	piezas: Pieza[];
	/** Tiempo que falta para otro golpe; el botón se puede dejar presionado. */
	cadencia: number;
	tajo: number;
	mano: 1 | -1;
	esquive: number;
	esquiveDir: number;
	recargaEsquive: number;
	invulnerable: number;
	burlados: number[];
	burlas: number;
	/** Golpes recibidos en esta vida. */
	golpes: number;
	/** Marcas de todas las razas juntas, si ya ascendió. */
	ascendido: boolean;
	/** Segundos con los pies pegados. */
	pegado: number;
	/** Repetición pendiente de la Lanza con Eco. */
	eco: number;
	/** Ventana de golpe doble del Humano. */
	impulso: number;
	/** Golpe de la cadena que toca, y cuánto queda para no perderla. */
	combo: number;
	comboReloj: number;
	/** Segundos cargando el golpe fuerte. */
	carga: number;
	/** Ventana para el remate, tras un esquive perfecto. */
	remate: number;
	/** Se lanza hacia adelante como parte de un golpe. */
	arranque: number;
	caido: boolean;
	socorro: number;
	practica: Record<Oficio, number>;
	marcas: Marcas;
	caminos: Partial<Record<Elemento, Camino>>;
	equipo: Record<ClasePrenda, Prenda | null>;
	materiales: Record<Material, number>;
	oro: number;
}
/** Algo del monte que se puede recolectar a golpes. */
export interface Veta { id: number; x: number; y: number; clase: 'madera' | 'piedra' | 'hierba'; vida: number; golpe: number }
export interface Oferta { arma: Arma | null; prenda: Prenda | null; precio: number }

export type Evento =
	| { tipo: 'tajo'; h: number; dir: number; arma: TipoArma; golpe: ClaseGolpe; mano: 1 | -1; x: number; y: number }
	| { tipo: 'golpe'; x: number; y: number; dano: number; critico: boolean; e: Elemento | null; impacto: number; arma: TipoArma | null }
	| { tipo: 'choque'; x: number; y: number }
	| { tipo: 'quiebre'; x: number; y: number }
	| { tipo: 'cargado'; h: number }
	| { tipo: 'bloqueo'; x: number; y: number }
	| { tipo: 'muerte'; x: number; y: number; especie: Especie }
	| { tipo: 'herida'; h: number; x: number; y: number; dano: number }
	| { tipo: 'cura'; x: number; y: number; cuanto: number }
	| { tipo: 'esquive'; x: number; y: number }
	| { tipo: 'burla'; h: number; x: number; y: number }
	/** Una estadística llegó a un número redondo. */
	| { tipo: 'hito'; h: number; oficio: Oficio; puntos: number; x: number; y: number }
	/** Pasó la mejor marca de todas sus vidas. */
	| { tipo: 'marca'; h: number; oficio: Oficio; puntos: number; x: number; y: number }
	| { tipo: 'pica'; x: number; y: number; clase: Veta['clase'] }
	| { tipo: 'material'; h: number; material: Material; n: number; x: number; y: number }
	| { tipo: 'hecho'; h: number; nombre: string; rareza: number }
	| { tipo: 'portal'; x: number; y: number }
	| { tipo: 'amanece' }
	| { tipo: 'robo'; h: number; oro: number; x: number; y: number }
	| { tipo: 'pacto'; cual: Pacto }
	| { tipo: 'piso'; piso: number; bien: boolean }
	| { tipo: 'encuentro'; clase: ClaseEncuentro; x: number; y: number; bien: boolean }
	| { tipo: 'rafaga'; dir: number }
	| { tipo: 'llega'; lugar: Partida['lugar'] }
	| { tipo: 'hechizo'; h: number; x: number; y: number; dir: number; hechizo: Hechizo }
	| { tipo: 'reaccion'; cual: NombreReaccion; h: number; x: number; y: number; r: number }
	| { tipo: 'cadena'; x: number; y: number; hx: number; hy: number; e: Elemento }
	| { tipo: 'estallido'; x: number; y: number; r: number; e: Elemento | null }
	| { tipo: 'cae'; x: number; y: number; rareza: number; de: number }
	| { tipo: 'pieza'; h: number; pieza: Pieza }
	| { tipo: 'arma'; h: number; nombre: string; rareza: number }
	| { tipo: 'ola'; ola: number }
	| { tipo: 'jefe'; especie: Especie }
	| { tipo: 'jefeCae'; especie: Especie }
	| { tipo: 'caido'; h: number }
	| { tipo: 'levanta'; h: number }
	| { tipo: 'fin' };

export interface Partida {
	tiempo: number;
	azar: number;
	heroes: Heroe[];
	bichos: Bicho[];
	balas: Bala[];
	marcas: Marca[];
	campos: Campo[];
	botin: Botin[];
	siguienteId: number;
	ola: number;
	porNacer: Especie[];
	relojNacer: number;
	descanso: number;
	cayoArma: boolean;
	/** Tras un esquive perfecto la horda va en cámara lenta este rato. */
	freno: number;
	bajas: number;
	jefes: number;
	/** `arma` es el mundo que guarda adentro el arma puesta. */
	lugar: 'noche' | 'pueblo' | 'arma';
	piso: number;
	/** Se abre al limpiar algunas olas y se cierra cuando empieza la siguiente. */
	portal: { x: number; y: number } | null;
	vetas: Veta[];
	/** La ola más honda a la que llegó esta vida. */
	olaMax: number;
	/** Orden de las zonas en esta vida. */
	ruta: number[];
	/** Ya venció a La Noche. */
	amanecio: boolean;
	/** Puertas abiertas, y la que se cruzó: dura hasta el siguiente jefe. */
	puertas: { x: number; y: number; pacto: Pacto }[];
	pacto: { cual: Pacto; hasta: number } | null;
	encuentro: { clase: ClaseEncuentro; x: number; y: number } | null;
	/** Reloj de lo que hace la zona por su cuenta. */
	clima: number;
	/** Fecha del reto, si esta partida es uno. */
	reto: string | null;
	/** Lo que quedó tirado en el pueblo espera ahí. */
	suelo: Botin[];
	tienda: Oferta[];
	mayorGolpe: number;
	terminada: boolean;
	eventos: Evento[];
}

export const DURA_TAJO = 0.16;
/** Carga mínima para que salga el golpe fuerte, y carga completa. */
export const CARGA = { minima: 0.3, llena: 0.75 };
const FRENO = { dura: 0.55, ritmo: 0.22 };
/** El amigo en línea señala desde donde se ve en su pantalla, que va un poco adelantada. */
const HOLGURA = 14;
const ESQUIVE = { dura: 0.2, velocidad: 330, recarga: 0.85 };
const VELOCIDAD = 98;
const VEL_ARRANQUE = 330;
const RADIO_HEROE = 5;
const MAX_VIVOS = 80;
const LEJOS = 240;

// Se empieza pegando 12 para que el primer millón se sienta. Todo crece por multiplicación: el poder
// sale del arma que cayó; la práctica lo empuja por encima de la vida de la horda.
const DANO_BASE = 12;
export const poderDeOla = (ola: number) => 1.56 ** (ola - 1);
export const porPractica = (fuerza: number) => 1.14 ** (fuerza - 1);
export const vidaBicho = (ola: number) => 20 * 1.85 ** (ola - 1);
export const danoBicho = (ola: number) => 6.8 * 1.38 ** (ola - 1);
export const recargaEsquive = (fuerza: number) => ESQUIVE.recarga * Math.max(0.4, 0.95 ** (fuerza - 1));

export const conjuntoDe = (h: Pick<Heroe, 'equipo'>): Material | null => (Object.keys(CONJUNTOS) as Material[]).find((m) => Object.values(h.equipo).filter((x) => x?.trofeo === m).length >= 2) ?? null;
/** Primera, segunda o tercera forma, según la «???» con que nació. */
export const formaHeroe = (h: Pick<Heroe, 'marcas'>) => formaDe(numeroDon(h.marcas));
const BRIO = [1, 1.15, 1.4];

/** Lo que vale cada punto según qué tan seguido se consigue. */
const RITMO: Partial<Record<Oficio, number>> = { dagas: 0.6, punos: 0.65, campana: 0.8, varita: 1.3, arco: 1.3, esquive: 3, fuego: 1.5, hielo: 1.5, rayo: 1.5, sombra: 1.5, luz: 1.5, agua: 1.5, viento: 1.5, piedra: 1.5, niebla: 1.5 };
/** [a, b]: el escalón n cuesta a + b·n. El aguante va aparte porque cuesta cada vez más. */
const ESCALON = (o: Oficio): [number, number] => (o === 'esquive' ? [5, 2] : [14, 7]);
/** Convierte los puntos de una estadística en su fuerza: 1 al nacer, y cada vez cuesta más subirla. */
export function fuerzaDe(o: Oficio, puntos: number): number {
	const x = puntos * (RITMO[o] ?? 1);
	if (o === 'aguante') return 1 + Math.log(1 + (0.45 * x) / 4) / Math.log(1.45);
	const [a, b] = ESCALON(o), m = a + b / 2;
	return 1 + (Math.sqrt(m * m + 2 * b * x) - m) / b;
}
/** Al revés: cuántos puntos hacen falta para esa fuerza. */
export function puntosDe(o: Oficio, fuerza: number): number {
	const l = Math.max(0, fuerza - 1), [a, b] = ESCALON(o);
	return Math.round((o === 'aguante' ? (4 * (1.45 ** l - 1)) / 0.45 : (a + b / 2) * l + (b * l * l) / 2) / (RITMO[o] ?? 1));
}
const fuerza = (h: Heroe, o: Oficio) => fuerzaDe(o, h.practica[o]);
/** La vida sube con el aguante, con la armadura y, para que lo profundo sea jugable, también con la ola. */
export const vidaMaxima = (h: Pick<Heroe, 'personaje' | 'practica' | 'equipo' | 'marcas'>, ola: number) =>
	Math.round(100 * PERSONAJES[h.personaje].vida * BRIO[formaHeroe(h)] * (1 + (h.equipo.armadura?.poder ?? 0)) * 1.16 ** (Math.max(1, ola) - 1) * porPractica(fuerzaDe('aguante', h.practica.aguante)));

export const con = (p: Pick<Partida, 'pacto'>, cual: Pacto) => p.pacto?.cual === cual;

/** mulberry32: azar repetible guardado en la propia partida. */
function azar(p: { azar: number }): number {
	p.azar = (p.azar + 0x6d2b79f5) >>> 0;
	let t = p.azar;
	t = Math.imul(t ^ (t >>> 15), t | 1);
	t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const elegir = <T>(p: { azar: number }, l: readonly T[]) => l[Math.floor(azar(p) * l.length)];
function porPeso<T>(p: { azar: number }, l: readonly T[], peso: (x: T) => number): T {
	let n = azar(p) * l.reduce((s, x) => s + peso(x), 0);
	for (const x of l) if ((n -= peso(x)) < 0) return x;
	return l[l.length - 1];
}
export const difAngulo = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ── Armas y botín ──────────────────────────────────────────────────────────────

export function forjar(p: { azar: number; pacto?: Partida['pacto'] }, ola: number, minima = 0, tipo: TipoArma = elegir(p, TIPOS_ARMA)): Arma {
	const sale = Math.max(minima, RAREZAS.indexOf(porPeso(p, RAREZAS, (r) => r.peso)) + (p.pacto?.cual === 'nobleza' ? 1 : 0));
	const rareza = Math.min(RAREZAS.length - 1, sale);
	const libres = Object.keys(EXTRAS) as Extra[];
	const extras: Arma['extras'] = [];
	for (let i = 0; i < RAREZAS[rareza].extras; i++) {
		const clase = libres.splice(Math.floor(azar(p) * libres.length), 1)[0];
		const { min, max } = EXTRAS[clase];
		extras.push({ clase, valor: Math.round(min + azar(p) * (max - min)) });
	}
	const c = ARMAS[tipo];
	const apodo = elegir(p, APODOS)[c.femenino ? 1 : 0];
	return {
		tipo, rareza, ola, extras,
		nombre: `${c.nombre} ${c.plural ? apodo.replace(/^(\S+[ao])(?=$| )/, '$1s').replace(/^Gritón$/, 'Gritones') : apodo}`,
		poder: poderDeOla(ola) * RAREZAS[rareza].factor * (0.92 + azar(p) * 0.2)
	};
}
export function forjarUnica(p: { azar: number }, ola: number): Arma {
	const cual = elegir(p, Object.keys(UNICAS) as Unica[]);
	return { ...forjar(p, ola, 3, UNICAS[cual].tipo), nombre: UNICAS[cual].nombre, unica: cual };
}
export function coser(p: { azar: number; pacto?: Partida['pacto'] }, ola: number, minima = 0, clase: ClasePrenda = elegir(p, Object.keys(PRENDAS) as ClasePrenda[])): Prenda {
	const base = forjar(p, ola, minima, 'espada'), c = PRENDAS[clase];
	return {
		clase, rareza: base.rareza, ola, mejoras: 0, extras: base.extras,
		nombre: `${c.nombre} ${elegir(p, APODOS)[c.femenino ? 1 : 0]}`,
		poder: (0.16 + ola * 0.012) * RAREZAS[base.rareza].factor * (0.9 + azar(p) * 0.2)
	};
}
export const armaInicial = (tipo: TipoArma): Arma => ({
	tipo, rareza: 0, ola: 1, extras: [], poder: 1,
	nombre: tipo === 'espada' ? 'Espadita Regalada' : ARMAS[tipo].plural ? `${ARMAS[tipo].nombre} ${ARMAS[tipo].femenino ? 'Regaladas' : 'Regalados'}` : `${ARMAS[tipo].nombre} ${ARMAS[tipo].femenino ? 'Regalada' : 'Regalado'}`
});
const extra = (a: Pick<Arma, 'extras'>, clase: Extra) => a.extras.reduce((s, e) => s + (e.clase === clase ? e.valor : 0), 0);
/** El arma con las virtudes de las prendas puestas. */
export const armado = (h: Heroe): Arma => ({ ...h.arma, extras: [...h.arma.extras, ...Object.values(h.equipo).flatMap((x) => x?.extras ?? [])] });
export const cadenciaDe = (a: Arma) => ARMAS[a.tipo].cadencia / (1 + extra(a, 'prisa') / 100);
export const largoDe = (a: Arma) => 1 + extra(a, 'largo') / 100;
export const alcanceDe = (a: Arma) => ARMAS[a.tipo].alcance * largoDe(a);
/** Daño medio por golpe, el número que se enseña al comparar. */
export const danoDe = (a: Arma) => DANO_BASE * a.poder * ARMAS[a.tipo].dano * (1 + extra(a, 'filo') / 100);

function soltar(p: Partida, x: number, y: number, de: number, que: { arma?: Arma; prenda?: Prenda; pieza?: Pieza; cura?: boolean }) {
	const a = azar(p) * Math.PI * 2, d = azar(p) * 12;
	p.botin.push({
		id: p.siguienteId++, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, de,
		arma: que.arma ?? null, prenda: que.prenda ?? null, pieza: que.pieza ?? null, cura: que.cura ?? false, edad: 0
	});
	const cosa = que.arma ?? que.prenda;
	if (cosa) p.eventos.push({ tipo: 'cae', x, y, rareza: cosa.rareza, de });
	const armas = p.botin.filter((b) => (b.arma || b.prenda) && b.de === de);
	if (armas.length > (p.lugar === 'pueblo' ? 16 : 7)) p.botin.splice(p.botin.indexOf(armas[0]), 1);
}
function piezaNueva(p: Partida, h: Heroe): Pieza | null {
	const pendientes = new Set(p.botin.filter((b) => b.pieza && p.heroes[b.de] === h).map((b) => b.pieza));
	const faltan = PIEZAS.filter((x) => !h.piezas.includes(x) && !pendientes.has(x));
	return faltan.length ? elegir(p, faltan) : null;
}
function soltarDe(p: Partida, b: Bicho) {
	const jefe = RASGOS[b.especie].jefe;
	const ultimo = !p.porNacer.length && !p.bichos.some((o) => o !== b && o.vida > 0);
	const suelta = jefe || azar(p) < 0.4;
	p.heroes.forEach((h, i) => {
		const noble = b.elite.length > 0;
		if (!h.caido) h.oro += (jefe ? 25 + p.ola * 4 : (1 + Math.floor(p.ola / 3)) * (noble ? 5 : 1)) * (con(p, 'furia') ? 2 : 1);
		if (suelta || noble) ganar(p, i, SUELTA[b.especie], (noble ? 3 : 1) * (jefe ? 1 : con(p, 'enjambre') ? 2 : 1), b.x, b.y);
		if (noble && azar(p) < 0.2) azar(p) < 0.6 ? soltar(p, b.x, b.y, i, { arma: forjar(p, p.ola, 1) }) : soltar(p, b.x, b.y, i, { prenda: coser(p, p.ola, 1) });
		if (jefe || (ultimo && p.ola % 2 === 0 && azar(p) < 0.6) || azar(p) < 0.008) soltar(p, b.x, b.y, i, { prenda: coser(p, p.ola, jefe ? 1 : 0) });
		if (jefe || (ultimo && !p.cayoArma) || azar(p) < 0.03) {
			soltar(p, b.x, b.y, i, { arma: jefe && azar(p) < 0.4 ? forjarUnica(p, p.ola + 1) : forjar(p, p.ola + (jefe ? 1 : 0), jefe ? 2 : 0) });
			if (i === p.heroes.length - 1) p.cayoArma = true;
		}
		if (jefe || (ultimo && p.ola % 2 === 1) || azar(p) < 0.02) {
			const pieza = piezaNueva(p, h);
			soltar(p, b.x, b.y, i, pieza ? { pieza } : { cura: true });
		}
		if (jefe || azar(p) < 0.03) soltar(p, b.x, b.y, i, { cura: true });
	});
}

// ── Partida y héroes ───────────────────────────────────────────────────────────

export function nuevoHeroe(personaje: Personaje, marcas: Heroe['marcas'] = {}): Heroe {
	const f = PERSONAJES[personaje];
	const h: Heroe = {
		personaje, x: 0, y: 0, vx: 0, vy: 0, mira: 0, vida: 0, vidaMax: 0,
		arma: armaInicial(f.arma),
		hechizos: [{ ...f.hechizo }, null, null, null], recargas: [0, 0, 0, 0],
		piezas: [f.hechizo.e, f.hechizo.f, f.hechizo.x],
		cadencia: 0, tajo: 0, mano: 1, esquive: 0, esquiveDir: 0, recargaEsquive: 0, invulnerable: 0,
		burlados: [], burlas: 0, golpes: 0, impulso: 0, combo: 0, comboReloj: 0, carga: 0, remate: 0, arranque: 0, caido: false, socorro: 0, ascendido: false, eco: 0, pegado: 0,
		practica: Object.fromEntries(OFICIOS.map((o) => [o, 0])) as Heroe['practica'],
		caminos: {},
		equipo: { armadura: null, anillo: null, collar: null }, oro: 0,
		materiales: Object.fromEntries(Object.keys(MATERIALES).map((m) => [m, 0])) as Heroe['materiales'],
		marcas
	};
	h.vida = h.vidaMax = vidaMaxima(h, 1);
	return h;
}

export function nuevaPartida(semilla = 1, heroes: Heroe[] = [nuevoHeroe('humano')]): Partida {
	heroes.forEach((h, i) => (h.x = heroes.length > 1 ? (i ? 14 : -14) : 0));
	// La ruta sale de la semilla, sin gastar el azar de la partida.
	const dado = { azar: (semilla ^ 0x5bd1e995) >>> 0 }, ruta = [1, 2, 3, 4, 5];
	for (let k = ruta.length - 1; k > 0; k--) { const j = Math.floor(azar(dado) * (k + 1)); [ruta[k], ruta[j]] = [ruta[j], ruta[k]]; }
	return {
		ruta: [0, ...ruta], amanecio: false,
		tiempo: 0, azar: semilla >>> 0 || 1, heroes,
		bichos: [], balas: [], marcas: [], campos: [], botin: [], siguienteId: 1,
		ola: 0, porNacer: [], relojNacer: 0, descanso: 0.6, cayoArma: false, freno: 0,
		lugar: 'noche', piso: 0, portal: null, vetas: [], olaMax: 0, puertas: [], pacto: null, encuentro: null, clima: 6, reto: null, suelo: [], tienda: [],
		bajas: 0, jefes: 0, mayorGolpe: 0, terminada: false, eventos: []
	};
}

export function componerOla(p: { azar: number; ruta?: number[] }, ola: number, heroes = 1): Especie[] {
	const jefe = esOlaDeJefe(ola), zona = zonaDe(ola, p.ruta);
	const total = Math.round(Math.min(110, 8 + ola * 3.5) * (jefe ? 0.5 : 1) * (heroes >= 2 ? 1.5 : 1) * (heroes % 1 ? 1.6 : 1));
	const hay = ESPECIES.filter((e) => { const r = RASGOS[e]; return !r.jefe && r.ola <= ola && (r.zona === undefined || r.zona === zona || ola > 30); });
	const lista: Especie[] = Array.from({ length: total }, () => porPeso(p, hay, (e) => RASGOS[e].comun));
	// Lo que se estrena siempre sale, y pronto, para conocerlo: por ola, o al llegar a su zona.
	const paso = (ola - 1) % OLAS_POR_ZONA, vecinos = ola > OLAS_POR_ZONA ? hay.filter((e) => RASGOS[e].zona === zona) : [];
	const nuevos = ola > 1 ? hay.filter((e) => RASGOS[e].ola === ola && RASGOS[e].zona === undefined) : [];
	if (vecinos.length) nuevos.push(vecinos[paso % vecinos.length]);
	else if (ola <= OLAS_POR_ZONA) nuevos.push(...hay.filter((e) => RASGOS[e].ola === ola && RASGOS[e].zona === zona));
	nuevos.forEach((e, k) => (lista[2 + k] = lista[5 + k] = e));
	if (jefe) lista.unshift(jefeDe(ola, p.ruta));
	return lista;
}

const REDONDOS = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
/** Un punto por cada vez que se hace; con «???», más mientras no se alcancen las marcas viejas. */
function practicar(p: Partida, i: number, oficio: Oficio, veces = 1) {
	const h = p.heroes[i], antes = h.practica[oficio];
	let puntos = antes;
	// Los humanos empiezan flojos y llegan más lejos: desde 150 aprenden el doble.
	for (let k = 0; k < veces; k++) puntos += ayudaDe(h.marcas, oficio, puntos) + (h.personaje === 'humano' && puntos >= 150 ? 1 : 0) + (h.personaje === 'rata' && oficio === 'aguante' ? 1 : 0);
	h.practica[oficio] = puntos;
	if (oficio === 'aguante') crecerVida(p, h);
	const mejor = Math.max(0, ...(h.marcas[oficio] ?? []));
	if (mejor && antes <= mejor && puntos > mejor) p.eventos.push({ tipo: 'marca', h: i, oficio, puntos, x: h.x, y: h.y });
	else if (REDONDOS.some((n) => antes < n && puntos >= n)) p.eventos.push({ tipo: 'hito', h: i, oficio, puntos, x: h.x, y: h.y });
}
function ganar(p: Partida, i: number, material: Material, n: number, x: number, y: number) {
	const h = p.heroes[i];
	if (h.caido) return;
	h.materiales[material] += n;
	p.eventos.push({ tipo: 'material', h: i, material, n, x, y });
}
function crecerVida(p: Partida, h: Heroe) {
	const antes = h.vidaMax;
	h.vidaMax = Math.round(vidaMaxima(h, p.ola) * (con(p, 'cristal') ? 0.7 : 1));
	h.vida = Math.min(h.vida, h.vidaMax);
	// Solo media subida cura: si no, dejarse pegar sería invencible.
	if (!h.caido) h.vida = Math.min(h.vidaMax, h.vida + Math.max(0, h.vidaMax - antes) / 2);
}
function curar(p: Partida, h: Heroe, cuanto: number) {
	if (h.caido || h.vida >= h.vidaMax) return;
	const c = Math.min(h.vidaMax - h.vida, cuanto);
	h.vida += c;
	if (c > h.vidaMax * 0.02) p.eventos.push({ tipo: 'cura', x: h.x, y: h.y, cuanto: Math.round(c) });
}

function lugar(p: Partida) {
	const h = elegir(p, p.heroes.filter((x) => !x.caido).length ? p.heroes.filter((x) => !x.caido) : p.heroes);
	// Si el héroe va corriendo, brotan por delante; si no, por cualquier lado.
	const a = Math.hypot(h.vx, h.vy) > 60 ? Math.atan2(h.vy, h.vx) + (azar(p) - 0.5) * 2 : azar(p) * Math.PI * 2;
	const d = 95 + azar(p) * 85;
	return { x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d };
}
/** Desde la ola 4 algunos salen distintos; desde la 12 pueden traer dos rasgos. */
function ascenderElite(p: Partida, b: Bicho, rasgos = p.ola >= 12 && azar(p) < 0.35 ? 2 : 1) {
	const libres = Object.keys(ELITES) as RasgoElite[];
	for (let k = 0; k < rasgos; k++) b.elite.push(libres.splice(Math.floor(azar(p) * libres.length), 1)[0]);
	b.vida = b.vidaMax *= b.elite.includes('gigante') ? 5 : 2.4;
}
/** Hace brotar un bicho del suelo, cerca de un héroe o donde se diga. */
export function nacer(p: Partida, especie: Especie, donde = lugar(p)): Bicho {
	const r = RASGOS[especie];
	const vida = vidaBicho(p.ola) * r.vida * (p.heroes.length > 1 ? 1.35 : 1);
	const b: Bicho = {
		id: p.siguienteId++, especie, x: donde.x, y: donde.y, ex: 0, ey: 0, vida, vidaMax: vida,
		fase: 'nace', reloj: r.jefe ? 1.4 : 0.7, dir: 0, destello: 0, yaPego: false,
		espera: 1 + azar(p) * 1.5, lento: 0, aturdido: 0, ardor: 0, ardorDano: 0, turno: 0, lanzado: 0, lanzadoPor: -1, postura: 0, aura: null, auraReloj: 0, elite: [], aspira: 0, prisa: 0
	};
	p.bichos.push(b);
	if (r.jefe) p.eventos.push({ tipo: 'jefe', especie });
	return b;
}

// ── Daño a la horda ────────────────────────────────────────────────────────────

const tocable = (b: Bicho) => b.vida > 0 && b.fase !== 'nace' && b.fase !== 'salta';

interface Impacto { dano: number; dir: number; empuje: number; critico?: number; e?: Elemento; esArma?: boolean; impacto?: number }
function golpear(p: Partida, i: number, b: Bicho, g: Impacto): boolean {
	const h = p.heroes[i];
	const r = RASGOS[b.especie];
	// El escudo tapa el frente: hay que rodearlo, aturdirlo o usar magia.
	const fuerte = g.impacto ?? 0;
	if (g.esArma && fuerte < 2 && (b.especie === 'escudero' || b.especie === 'cangrejo') && b.aturdido <= 0 && Math.abs(difAngulo(g.dir + Math.PI, b.dir)) < 1.1) {
		p.eventos.push({ tipo: 'bloqueo', x: b.x, y: b.y });
		// Al cuarto golpe se le vence el brazo.
		if (++b.turno >= 4) { b.turno = 0; b.aturdido = 1.6; }
		b.ex += (Math.cos(g.dir) * g.empuje) / r.peso / 2;
		b.ey += (Math.sin(g.dir) * g.empuje) / r.peso / 2;
		return false;
	}
	const critico = azar(p) < (g.critico ?? 0);
	const dano = Math.max(1, Math.round(g.dano * (con(p, 'cristal') ? 1.45 : 1) * (g.esArma && con(p, 'acero') ? 1.6 : 1) * (b.elite.includes('coraza') && b.vida > b.vidaMax / 2 && fuerte < 2 ? 0.45 : 1) * (0.88 + azar(p) * 0.24) * (critico ? 3 : 1)));
	b.vida -= dano;
	b.destello = 0.1;
	const f = (g.empuje * (critico ? 1.5 : 1)) / r.peso;
	b.ex += Math.cos(g.dir) * f;
	b.ey += Math.sin(g.dir) * f;
	p.mayorGolpe = Math.max(p.mayorGolpe, dano);
	p.eventos.push({ tipo: 'golpe', x: b.x, y: b.y, dano, critico, e: g.e ?? null, impacto: fuerte, arma: g.esArma ? h.arma.tipo : null });
	if (r.jefe) {
		b.postura += fuerte === 2 ? 0.26 : fuerte === 1 ? 0.07 : 0;
		if (b.postura >= 1) {
			b.postura = 0;
			b.aturdido = 2.6;
			p.eventos.push({ tipo: 'quiebre', x: b.x, y: b.y });
		}
	} else if (fuerte) {
		// Un golpe fuerte corta el ataque que venía y lo manda contra los demás.
		b.aturdido = Math.max(b.aturdido, fuerte === 2 ? 0.55 : 0.22);
		b.lanzado = dano * 0.35;
		b.lanzadoPor = i;
	}
	// El espejo devuelve un disparo de vez en cuando.
	if (b.elite.includes('espejo') && b.vida > 0 && b.espera < 3 && !h.caido) { b.espera += 1.2; disparar(p, b, Math.atan2(h.y - b.y, h.x - b.x), 130, 0.5); }
	// La cáscara se vuelve a armar una vez.
	if (b.vida <= 0 && b.especie === 'cascara' && !b.turno) {
		b.turno = 1;
		b.vida = b.vidaMax * 0.45;
		b.aturdido = 1.7;
		p.eventos.push({ tipo: 'bloqueo', x: b.x, y: b.y });
	}
	if (b.vida <= 0) morir(p, b, h);
	return true;
}
function morir(p: Partida, b: Bicho, h: Heroe | null) {
	p.bajas++;
	p.eventos.push({ tipo: 'muerte', x: b.x, y: b.y, especie: b.especie });
	if (b.especie === 'hinchado') reventar(p, b, 0.45);
	if (b.especie === 'racimo') for (let k = 0; k < 3; k++) {
		const c = nacer(p, 'murmullo', { x: b.x + Math.cos(k * 2.1) * 12, y: b.y + Math.sin(k * 2.1) * 12 });
		c.vida = c.vidaMax *= 0.5;
		c.reloj = 0.2;
	}
	// El ladrón suelta lo robado, con intereses.
	if (b.especie === 'ladron' && b.turno && h) { h.oro += b.turno * 2; }
	if (b.especie === 'noche' && !p.amanecio) { p.amanecio = true; p.eventos.push({ tipo: 'amanece' }); }
	if (b.elite.includes('vengativo')) marcar(p, b, b.x, b.y, 46, 0.7, 1.4);
	if (b.elite.includes('dividido')) for (const k of [-1, 1]) {
		const c = nacer(p, b.especie, { x: b.x + k * 14, y: b.y });
		c.vida = c.vidaMax *= 0.5;
		c.reloj = 0.25;
	}
	if (RASGOS[b.especie].jefe) {
		p.jefes++;
		p.eventos.push({ tipo: 'jefeCae', especie: b.especie });
		// Sin su jefe, la horda de esa ola se deshace.
		p.porNacer = [];
		for (const o of p.bichos) if (o.vida > 0) { o.vida = 0; p.eventos.push({ tipo: 'muerte', x: o.x, y: o.y, especie: o.especie }); }
		p.balas = p.balas.filter((x) => x.de >= 0);
		p.marcas = p.marcas.filter((x) => x.de >= 0);
	}
	if (h) curar(p, h, (h.vidaMax * extra(armado(h), 'sangre')) / 100);
	soltarDe(p, b);
}
function reventar(p: Partida, b: Bicho, en: number) {
	p.marcas.push({ x: b.x, y: b.y, r: 40, reloj: en, total: en, dano: danoBicho(p.ola) * RASGOS.hinchado.dano, de: -1, hechizo: null, aTodos: true });
}

const criticoDe = (h: Heroe) => (0.1 + extra(armado(h), 'critico') / 100) * (h.personaje === 'nacaro' ? 2 : 1);

/** Encadena uno, dos y tres. Tras un esquive perfecto, el siguiente golpe es el remate. */
function atacar(p: Partida, i: number) {
	const h = p.heroes[i];
	if (h.remate > 0) {
		h.remate = 0;
		h.combo = 0;
		return dar(p, i, 'remate');
	}
	if (h.comboReloj <= 0) h.combo = 0;
	const clase = CADENA[h.combo];
	h.combo = (h.combo + 1) % CADENA.length;
	dar(p, i, clase);
	h.comboReloj = h.cadencia + 0.35;
}
function dar(p: Partida, i: number, clase: ClaseGolpe, parte = 1) {
	const h = p.heroes[i];
	const a = armado(h), g = GOLPES[a.tipo][clase];
	h.cadencia = (cadenciaDe(a) * g.demora) / (conjuntoDe(h) === 'melena' ? 1.18 : 1);
	h.tajo = DURA_TAJO;
	h.mano = h.mano === 1 ? -1 : 1;
	if (g.arranque) h.arranque = g.arranque;
	p.eventos.push({ tipo: 'tajo', h: i, dir: h.mira, arma: a.tipo, golpe: clase, mano: h.mano, x: h.x, y: h.y });
	const eco = azar(p) < extra(a, 'eco') / 100 ? 2 : 1;
	const dano = DANO_BASE * a.poder * (1 + extra(a, 'filo') / 100) * g.dano * parte * porPractica(fuerza(h, a.tipo)) * BRIO[formaHeroe(h)] * (g.impacto && conjuntoDe(h) === 'corona' ? 1.4 : 1) * (1 + (h.equipo.anillo?.poder ?? 0)) * (h.impulso > 0 ? 2 : 1) * eco;
	const largo = largoDe(a);
	if (g.forma === 'bala') {
		const n = g.balas ?? 1, otra = a.unica === 'reves' ? Math.PI : a.unica === 'discute' ? (azar(p) - 0.5) * 5 : null;
		if (otra !== null) p.balas.push({
			x: h.x, y: h.y, vx: Math.cos(h.mira + otra) * g.medida, vy: Math.sin(h.mira + otra) * g.medida,
			vida: (g.alcance * largo) / g.medida, radio: g.radio ?? 4, dano: dano * 0.7, de: i, perfora: g.perfora ?? 1, tocados: [], hechizo: null, flecha: a.tipo === 'arco', golpe: clase
		});
		for (let k = 0; k < n; k++) {
			// Pocas balas salen en abanico; muchas, en todas direcciones.
			const dir = h.mira + (n > 5 ? (k / n) * Math.PI * 2 : (k - (n - 1) / 2) * 0.2);
			p.balas.push({
				x: h.x + Math.cos(dir) * 8, y: h.y + Math.sin(dir) * 8, vx: Math.cos(dir) * g.medida, vy: Math.sin(dir) * g.medida,
				vida: (g.alcance * largo) / g.medida, radio: g.radio ?? 4, dano, de: i, perfora: g.perfora ?? 1, tocados: [], hechizo: null, flecha: a.tipo === 'arco', golpe: clase
			});
		}
		return;
	}
	let tocados = 0;
	for (let k = 0; k < (g.veces ?? 1); k++) tocados += barrer(p, i, g, dano, largo);
	if (a.unica === 'rebote') tocados += barrer(p, i, { ...g, alcance: g.alcance + 58, medida: g.medida * 0.8 }, dano * 0.6, largo);
	if (tocados && a.unica === 'sedienta') curar(p, h, h.vidaMax * 0.006 * Math.min(4, tocados));
	if (tocados && a.unica === 'huella' && azar(p) < 0.35) campo(p, i, h.x + Math.cos(h.mira) * 22, h.y + Math.sin(h.mira) * 22, 18, 2, dano * 0.4, { e: 'sombra', f: 'cono', x: 'quema' }, true);
	if (a.unica === 'eco' && h.eco <= 0) h.eco = 0.22;
	// Pegarle al aire no enseña nada; barrer un grupo enseña más, con tope.
	if (tocados) practicar(p, i, a.tipo, Math.min(tocados, a.tipo === 'martillo' ? 6 : 4));
	picar(p, i, h.x + Math.cos(h.mira) * g.alcance * largo * 0.5, h.y + Math.sin(h.mira) * g.alcance * largo * 0.5, g.alcance * largo * 0.55 + 8);
}
function barrer(p: Partida, i: number, g: Golpe, dano: number, largo: number): number {
	const h = p.heroes[i];
	const alcance = g.alcance * largo;
	const cx = h.x + Math.cos(h.mira) * alcance, cy = h.y + Math.sin(h.mira) * alcance;
	// Una embestida pega a lo largo de todo lo que va a recorrer.
	const recorre = g.forma === 'linea' ? (g.arranque ?? 0) * VEL_ARRANQUE : 0;
	let tocados = 0;
	for (const b of [...p.bichos]) {
		if (!tocable(b)) continue;
		const radio = RASGOS[b.especie].radio;
		const dx = b.x - h.x, dy = b.y - h.y, d = Math.hypot(dx, dy);
		let dir = Math.atan2(dy, dx);
		if (g.forma === 'arco') {
			if (d > alcance + radio) continue;
			// Pegado al héroe siempre toca: a esa distancia el ángulo ya no dice nada.
			if (d > 6 + radio && Math.abs(difAngulo(dir, h.mira)) > g.medida) continue;
		} else if (g.forma === 'linea') {
			const lejos = dx * Math.cos(h.mira) + dy * Math.sin(h.mira);
			const ancho = Math.abs(dy * Math.cos(h.mira) - dx * Math.sin(h.mira));
			if (lejos < -4 || lejos > alcance + recorre + radio || ancho > g.medida + radio) continue;
		} else {
			if (Math.hypot(b.x - cx, b.y - cy) > g.medida * largo + radio) continue;
			if (d < 2) dir = h.mira;
		}
		if (golpear(p, i, b, { dano, dir, empuje: g.empuje, critico: criticoDe(h), esArma: true, impacto: g.impacto })) tocados++;
	}
	return tocados;
}

// ── Hechizos ───────────────────────────────────────────────────────────────────

const mod = (s: Hechizo) => (s.m ? MODIFICADORES[s.m] : { dano: 1, ancho: 1, dura: 1, recarga: 1 });
export const recargaHechizo = (h: Heroe, s: Hechizo) => FORMAS[s.f].recarga * mod(s).recarga * (h.personaje === 'elfo' ? 0.65 : 1) * (h.caminos[s.e] === 'eco' ? 0.7 : 1) * (conjuntoDe(h) === 'farol' ? 0.7 : 1);

/** Un elemento sobre la huella de otro. Vale también si la huella la dejó tu amigo. */
function reaccionar(p: Partida, i: number, b: Bicho, s: Hechizo, dano: number) {
	const cual = b.aura && b.aura !== s.e && b.auraReloj > 0 ? reaccionDe(b.aura, s.e) : null;
	if (!cual) { b.aura = s.e; b.auraReloj = 4; return; }
	const x: Reaccion = REACCIONES[cual], h = p.heroes[i];
	practicar(p, i, b.aura!);
	practicar(p, i, s.e);
	b.aura = null;
	b.auraReloj = 0;
	p.eventos.push({ tipo: 'reaccion', cual, h: i, x: b.x, y: b.y, r: x.r });
	const tocados = x.cadena
		? p.bichos.filter((o) => tocable(o)).map((o) => ({ o, d: Math.hypot(o.x - b.x, o.y - b.y) })).filter((q) => q.d < 130).sort((m, n) => m.d - n.d).slice(0, x.cadena).map((q) => q.o)
		: p.bichos.filter((o) => o === b || (x.r > 0 && tocable(o) && Math.hypot(o.x - b.x, o.y - b.y) < x.r + RASGOS[o.especie].radio));
	for (const o of tocados) {
		const jefe = RASGOS[o.especie].jefe, dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1;
		if (x.cadena && o !== b) p.eventos.push({ tipo: 'cadena', x: b.x, y: b.y, hx: o.x, hy: o.y, e: s.e });
		if (x.aturde && !jefe) o.aturdido = Math.max(o.aturdido, x.aturde);
		if (x.lento) o.lento = Math.max(o.lento, x.lento);
		if (x.ardor) { o.ardor = 3; o.ardorDano = Math.max(o.ardorDano, dano * 0.25); }
		if (jefe) o.postura += x.postura ?? 0.12;
		if (x.atrae && !jefe && o !== b) { o.ex -= (dx / d) * Math.min(420, d * 7); o.ey -= (dy / d) * Math.min(420, d * 7); }
		if (o.vida > 0) golpear(p, i, o, { dano: dano * x.dano, dir: Math.atan2(dy, dx), empuje: x.empuja ? 340 : 20, critico: 0.08, e: s.e });
	}
	if (x.cura) curar(p, h, h.vidaMax * x.cura);
	if (x.campo) campo(p, i, b.x, b.y, x.r, x.campo, dano * 0.3, s, true);
}
function campo(p: Partida, de: number, x: number, y: number, r: number, dura: number, dano: number, hechizo: Hechizo, mudo = false, modo: Campo['modo'] = 'campo', ang = 0) {
	if (p.campos.length > 60) return;
	p.campos.push({ modo, x, y, r, dura, total: dura, reloj: 0, dano, de, hechizo, ang, mudo });
}

interface Toque { salto?: boolean; mudo?: boolean; cx?: number; cy?: number }
function tocarConHechizo(p: Partida, i: number, b: Bicho, s: Hechizo, dano: number, dir: number, { salto = true, mudo = false, cx, cy }: Toque = {}) {
	const h = p.heroes[i], r = RASGOS[b.especie], m = mod(s);
	let d = dano;
	if (s.e === 'fuego') d *= 1.3;
	if (s.e === 'luz' && (r.jefe || b.especie === 'mole')) d *= 1.8;
	if (s.e === 'sombra') d *= 1 + (1 - b.vida / b.vidaMax);
	if (s.e === 'hielo') b.lento = 2.2 * m.dura;
	if (s.e === 'niebla') { b.lento = Math.max(b.lento, 0.8); b.espera += 0.8; if (b.fase === 'avisa' && !r.jefe) b.fase = 'camina'; }
	if (s.e === 'rayo' && !r.jefe && azar(p) < 0.4) b.aturdido = Math.max(b.aturdido, 0.8);
	if (s.x === 'quema') { b.ardor = 3 * m.dura; b.ardorDano = Math.max(b.ardorDano, d * 0.25); }
	if (s.x === 'clava' && !r.jefe) b.aturdido = Math.max(b.aturdido, 0.9 * m.dura);
	if (s.x === 'atrae' && !r.jefe) {
		const ax = (cx ?? b.x - Math.cos(dir) * 40) - b.x, ay = (cy ?? b.y - Math.sin(dir) * 40) - b.y, q = Math.hypot(ax, ay) || 1;
		b.ex += (ax / q) * Math.min(380, q * 6);
		b.ey += (ay / q) * Math.min(380, q * 6);
	}
	golpear(p, i, b, { dano: d, dir, empuje: s.x === 'atrae' ? 0 : s.x === 'empuja' ? 420 : s.e === 'viento' ? 260 : s.e === 'agua' ? 130 : 60, critico: 0.08, e: s.e, impacto: s.e === 'piedra' && salto && !mudo ? 1 : 0 });
	if (!mudo) reaccionar(p, i, b, s, dano);
	if (s.x === 'drena') curar(p, h, h.vidaMax * 0.012);
	if (!salto) return;
	if (s.x === 'huella' && azar(p) < 0.5) campo(p, i, b.x, b.y, 20 * m.ancho, 2.2 * m.dura, dano * 0.16, s, true);
	if (s.x === 'divide') for (const a of [-0.7, 0.7]) {
		const v = dir + a;
		if (p.balas.length < 90) p.balas.push({ x: b.x, y: b.y, vx: Math.cos(v) * 230, vy: Math.sin(v) * 230, vida: 0.45, radio: 4, dano: dano * 0.35, de: i, perfora: 1, tocados: [b.id, -1], hechizo: { ...s, x: 'empuja' }, flecha: false, golpe: null });
	}
	if (s.x === 'salta') {
		const cerca = p.bichos.filter((o) => o !== b && tocable(o)).map((o) => ({ o, d: Math.hypot(o.x - b.x, o.y - b.y) })).filter((x) => x.d < 65).sort((x, y) => x.d - y.d).slice(0, 2);
		for (const { o } of cerca) {
			p.eventos.push({ tipo: 'cadena', x: b.x, y: b.y, hx: o.x, hy: o.y, e: s.e });
			tocarConHechizo(p, i, o, s, dano * 0.55, Math.atan2(o.y - b.y, o.x - b.x), { salto: false, mudo });
		}
	}
}
export function danoHechizo(h: Heroe, s: Hechizo) {
	return DANO_BASE * h.arma.poder * ARMAS[h.arma.tipo].magia * FORMAS[s.f].dano * mod(s).dano * porPractica(fuerza(h, s.e)) * BRIO[formaHeroe(h)] * (1 + (h.equipo.collar?.poder ?? 0)) * (h.caminos[s.e] === 'furia' ? 1.35 : 1);
}
function lanzar(p: Partida, i: number, hueco: number) {
	const h = p.heroes[i];
	const s = h.hechizos[hueco];
	if (!s || h.recargas[hueco] > 0) return;
	h.recargas[hueco] = recargaHechizo(h, s) * (con(p, 'acero') ? 2 : 1);
	const dano = danoHechizo(h, s), m = mod(s), cos = Math.cos(h.mira), sen = Math.sin(h.mira);
	p.eventos.push({ tipo: 'hechizo', h: i, x: h.x, y: h.y, dir: h.mira, hechizo: s });
	if (s.f === 'proyectil') {
		p.balas.push({
			x: h.x, y: h.y, vx: cos * 210, vy: sen * 210, vida: 1.1 * m.dura, radio: 8 * m.ancho,
			dano, de: i, perfora: 5, tocados: [], hechizo: s, flecha: false, golpe: null
		});
	} else if (s.f === 'cono') {
		let n = 0;
		for (const b of [...p.bichos]) {
			if (!tocable(b)) continue;
			const dir = Math.atan2(b.y - h.y, b.x - h.x), d = Math.hypot(b.x - h.x, b.y - h.y);
			if (d > 82 * Math.sqrt(m.ancho) + RASGOS[b.especie].radio || (d > 14 && Math.abs(difAngulo(dir, h.mira)) > 0.6 * m.ancho)) continue;
			tocarConHechizo(p, i, b, s, dano, dir, { cx: h.x + cos * 45, cy: h.y + sen * 45 });
			n++;
		}
		if (n) practicar(p, i, s.e, Math.min(n, 5));
	} else if (s.f === 'circulo') {
		p.marcas.push({ x: h.x, y: h.y, r: 62 * m.ancho, reloj: 0.16, total: 0.16, dano, de: i, hechizo: s, aTodos: false });
	} else if (s.f === 'muro') {
		for (let k = -2; k <= 2; k++) campo(p, i, h.x + cos * 46 - sen * k * 19 * m.ancho, h.y + sen * 46 + cos * k * 19 * m.ancho, 13, 4.5 * m.dura, dano, s, k % 2 !== 0);
	} else if (s.f === 'orbe') {
		for (let k = 0; k < 3; k++) campo(p, i, h.x, h.y, 11 * m.ancho, 5.5 * m.dura, dano, s, false, 'orbe', (k / 3) * Math.PI * 2);
	} else if (s.f === 'trampa') {
		campo(p, i, h.x + cos * 26, h.y + sen * 26, 56 * m.ancho, 14 * m.dura, dano, s, false, 'trampa');
	} else if (s.f === 'haz') {
		campo(p, i, h.x, h.y, 9 * m.ancho, 1.5 * m.dura, dano, s, false, 'haz');
	} else {
		// Cae donde hay gente: sobre el bicho más cercano a la puntería.
		let ax = h.x + cos * 80, ay = h.y + sen * 80, min = 75;
		const px = ax, py = ay;
		for (const b of p.bichos) {
			const d = Math.hypot(b.x - px, b.y - py);
			if (tocable(b) && d < min) { min = d; ax = b.x; ay = b.y; }
		}
		for (let k = 0; k < 8 * m.dura; k++) {
			const a = azar(p) * Math.PI * 2, d = Math.sqrt(azar(p)) * 52 * m.ancho, reloj = 0.3 + k * 0.13;
			p.marcas.push({ x: ax + Math.cos(a) * d, y: ay + Math.sin(a) * d, r: 26 * Math.sqrt(m.ancho), reloj, total: reloj, dano, de: i, hechizo: s, aTodos: false });
		}
	}
}
export const LARGO_HAZ = 150;
function moverCampos(p: Partida) {
	for (const c of [...p.campos]) {
		const h = p.heroes[c.de];
		c.dura -= DT;
		c.reloj -= DT;
		if (!h || (h.caido && (c.modo === 'orbe' || c.modo === 'haz'))) { c.dura = 0; continue; }
		if (c.modo === 'orbe') { c.ang += DT * 3.6; c.x = h.x + Math.cos(c.ang) * 38; c.y = h.y + Math.sin(c.ang) * 32; }
		else if (c.modo === 'haz') { c.x = h.x; c.y = h.y; c.ang = h.mira; }
		if (c.reloj > 0) continue;
		const toca = (b: Bicho, r: number) => tocable(b) && Math.hypot(b.x - c.x, b.y - c.y) < r + RASGOS[b.especie].radio;
		if (c.modo === 'trampa') {
			// Se arma en medio segundo.
			if (c.total - c.dura < 0.5 || !p.bichos.some((b) => toca(b, 12))) continue;
			c.dura = 0;
			p.marcas.push({ x: c.x, y: c.y, r: c.r, reloj: DT, total: DT, dano: c.dano, de: c.de, hechizo: c.hechizo, aTodos: false });
			continue;
		}
		c.reloj = c.modo === 'haz' ? 0.16 : c.modo === 'orbe' ? 0.3 : 0.5;
		let n = 0;
		for (const b of [...p.bichos]) {
			if (c.modo === 'haz') {
				const dx = b.x - c.x, dy = b.y - c.y, l = dx * Math.cos(c.ang) + dy * Math.sin(c.ang), a = Math.abs(dy * Math.cos(c.ang) - dx * Math.sin(c.ang));
				if (!tocable(b) || l < 0 || l > LARGO_HAZ || a > c.r + RASGOS[b.especie].radio) continue;
			} else if (!toca(b, c.r)) continue;
			tocarConHechizo(p, c.de, b, c.hechizo, c.dano, c.modo === 'haz' ? c.ang : Math.atan2(b.y - c.y, b.x - c.x), { salto: c.modo !== 'campo' && azar(p) < 0.3, mudo: c.mudo, cx: c.x, cy: c.y });
			n++;
		}
		if (n) practicar(p, c.de, c.hechizo.e);
	}
	p.campos = p.campos.filter((c) => c.dura > 0);
}

// ── Daño a los héroes ──────────────────────────────────────────────────────────

/** Devuelve true si el ataque se gastó (pegó o fue atravesado con un esquive). */
function alcanzar(p: Partida, i: number, dano: number, origen: number): boolean {
	const h = p.heroes[i];
	if (h.caido) return false;
	if (h.esquive > 0) {
		if (!h.burlados.includes(origen)) {
			h.burlados.push(origen);
			h.burlas++;
			// Esquive perfecto: la horda se frena y el siguiente golpe es un remate.
			p.freno = FRENO.dura;
			h.remate = 1.6;
			h.cadencia = 0;
			p.eventos.push({ tipo: 'burla', h: i, x: h.x, y: h.y });
			practicar(p, i, 'esquive');
		}
		return false;
	}
	if (h.invulnerable > 0) return false;
	const d = Math.max(1, Math.round(dano * (con(p, 'furia') ? 1.4 : 1) * (h.personaje === 'petreo' ? 0.75 : 1)));
	h.vida -= d;
	h.golpes++;
	h.invulnerable = 0.55;
	p.eventos.push({ tipo: 'herida', h: i, x: h.x, y: h.y, dano: d });
	if (h.personaje === 'brotal') {
		for (const b of p.bichos) {
			const q = Math.hypot(b.x - h.x, b.y - h.y) || 1;
			if (q < 60) { b.ex += ((b.x - h.x) / q) * 320 / RASGOS[b.especie].peso; b.ey += ((b.y - h.y) / q) * 320 / RASGOS[b.especie].peso; }
		}
	}
	if (h.vida <= 0) {
		h.vida = 0;
		if (p.lugar === 'arma') {
			// Adentro no se muere: se pierde el arma.
			p.eventos.push({ tipo: 'piso', piso: p.piso, bien: false });
			h.arma = armaInicial(h.arma.tipo);
			viajar(p, 'pueblo');
			return true;
		}
		h.caido = true;
		h.socorro = 0;
		h.vx = h.vy = 0;
		p.eventos.push({ tipo: 'caido', h: i });
		if (p.heroes.every((x) => x.caido)) {
			p.terminada = true;
			p.eventos.push({ tipo: 'fin' });
		}
		return true;
	}
	practicar(p, i, 'aguante');
	return true;
}
function levantar(p: Partida, i: number, parte: number) {
	const h = p.heroes[i];
	h.caido = false;
	h.vida = h.vidaMax * parte;
	h.invulnerable = 1.5;
	p.eventos.push({ tipo: 'levanta', h: i });
}

// ── La horda ───────────────────────────────────────────────────────────────────

function disparar(p: Partida, b: Bicho, dir: number, v = 120, dano = 1) {
	p.balas.push({
		x: b.x + Math.cos(dir) * 8, y: b.y - 4 + Math.sin(dir) * 8, vx: Math.cos(dir) * v, vy: Math.sin(dir) * v,
		vida: 2.4, radio: 4, dano: danoBicho(p.ola) * RASGOS[b.especie].dano * dano, de: -1, perfora: 1, tocados: [], hechizo: null, flecha: false, golpe: null
	});
}
function marcar(p: Partida, b: Bicho, x: number, y: number, r: number, en: number, dano = 1, pega = false) {
	p.marcas.push({ x, y, r, pega, reloj: en, total: en, dano: danoBicho(p.ola) * RASGOS[b.especie].dano * dano, de: -1, hechizo: null, aTodos: false });
}

/** Repertorio de cada jefe: se repite en orden, así que se aprende. */
const REPERTORIO: Partial<Record<Especie, string[]>> = {
	rey: ['embestida', 'llamar', 'embestida', 'pisoton'],
	madre: ['embestida', 'embestida', 'abanico', 'salto'],
	farero: ['anillo', 'rayos', 'abanico', 'anillo'],
	reina: ['hundir', 'pisoton', 'topos', 'hundir', 'abanico'],
	sapo: ['salto', 'aspirar', 'nube', 'salto', 'anillo'],
	abuela: ['rafaga', 'rayos', 'abanico', 'rafaga', 'embestida'],
	relojero: ['rayos', 'anillo', 'eco', 'embestida', 'eco', 'abanico'],
	noche: ['embestida', 'anillo', 'aspirar', 'hundir', 'nube', 'rafaga', 'rayos', 'llamar', 'eco', 'salto']
};
function ataqueDeJefe(p: Partida, b: Bicho, h: Heroe) {
	const que = REPERTORIO[b.especie]![b.turno % REPERTORIO[b.especie]!.length];
	// Con menos de la mitad de la vida aprieta más.
	const furia = b.vida < b.vidaMax / 2;
	const dir = Math.atan2(h.y - b.y, h.x - b.x);
	b.turno++;
	b.espera = (furia ? 1.1 : 1.8) + azar(p) * 0.4;
	b.fase = 'descansa';
	b.reloj = 0.5;
	if (que === 'embestida') { b.fase = 'embiste'; b.reloj = 0.55; b.yaPego = false; }
	else if (que === 'llamar') for (let k = 0; k < (furia ? 7 : 5) && p.bichos.length < MAX_VIVOS; k++) nacer(p, 'murmullo', { x: b.x + Math.cos(k) * 34, y: b.y + Math.sin(k) * 34 });
	else if (que === 'pisoton') for (let k = 0; k < 3; k++) marcar(p, b, b.x + Math.cos(dir) * (30 + k * 42), b.y + Math.sin(dir) * (30 + k * 42), 30, 0.35 + k * 0.22);
	else if (que === 'salto') { b.fase = 'salta'; b.reloj = 0.8; marcar(p, b, h.x, h.y, 46, 0.8, 1.2); b.dir = Math.atan2(h.y - b.y, h.x - b.x); b.ex = ((h.x - b.x) / 0.8); b.ey = ((h.y - b.y) / 0.8); }
	else if (que === 'hundir') { b.fase = 'salta'; b.reloj = 1.1; marcar(p, b, h.x + h.vx * 0.5, h.y + h.vy * 0.5, 50, 1.1, 1.3); b.ex = (h.x + h.vx * 0.5 - b.x) / 1.1; b.ey = (h.y + h.vy * 0.5 - b.y) / 1.1; }
	else if (que === 'topos') for (let k = 0; k < (furia ? 3 : 2) && p.bichos.length < MAX_VIVOS; k++) nacer(p, 'topo', { x: b.x + Math.cos(k * 2) * 46, y: b.y + Math.sin(k * 2) * 46 });
	else if (que === 'aspirar') { b.aspira = furia ? 2.2 : 1.7; }
	else if (que === 'nube') for (let k = 0; k < (furia ? 9 : 6); k++) { const a = k * 2.4, q = 24 + k * 13; marcar(p, b, h.x + Math.cos(a) * q, h.y + Math.sin(a) * q, 25, 0.8 + k * 0.1, 0.8, true); }
	else if (que === 'rafaga') {
		p.eventos.push({ tipo: 'rafaga', dir });
		for (const x of p.heroes) { x.vx += Math.cos(dir) * 420; x.vy += Math.sin(dir) * 420; }
		for (let k = -3; k <= 3; k++) disparar(p, b, dir + k * 0.32, 105 + Math.abs(k) * 12, 0.6);
	}
	// Repite por donde pasaste: hay que cambiar de rumbo.
	else if (que === 'eco') for (let k = 0; k < (furia ? 9 : 7); k++) { const a = Math.atan2(h.vy, h.vx) + (k % 2 ? 0.5 : -0.5) * (k / 5); marcar(p, b, h.x + Math.cos(a) * k * 19, h.y + Math.sin(a) * k * 19, 19, 0.45 + k * 0.16, 0.9); }
	else if (que === 'abanico') for (let k = -2; k <= 2; k++) disparar(p, b, dir + k * 0.24, 135, 0.6);
	else if (que === 'anillo') { const n = furia ? 18 : 12; for (let k = 0; k < n; k++) disparar(p, b, (k / n) * Math.PI * 2 + b.turno * 0.2, 95, 0.6); }
	else for (let k = 0; k < (furia ? 7 : 5); k++) marcar(p, b, h.x + h.vx * 0.12 * k, h.y + h.vy * 0.12 * k, 24, 0.55 + k * 0.28);
}

function moverBicho(p: Partida, b: Bicho, dt: number) {
	const r = RASGOS[b.especie];
	let i = 0, d = Infinity;
	p.heroes.forEach((x, k) => {
		const q = x.caido ? 1e6 : Math.hypot(x.x - b.x, x.y - b.y);
		if (q < d) { d = q; i = k; }
	});
	const h = p.heroes[i];
	const dx = h.x - b.x, dy = h.y - b.y;
	d = Math.hypot(dx, dy) || 1;
	const hacia = Math.atan2(dy, dx);
	b.destello = Math.max(0, b.destello - dt);
	if (b.ardor > 0) {
		const antes = Math.ceil(b.ardor * 2);
		b.ardor -= dt;
		if (Math.ceil(b.ardor * 2) !== antes && b.fase !== 'nace') {
			const dano = Math.max(1, Math.round(b.ardorDano));
			b.vida -= dano;
			p.eventos.push({ tipo: 'golpe', x: b.x, y: b.y, dano, critico: false, e: 'fuego', impacto: 0, arma: null });
			if (b.vida <= 0) { morir(p, b, null); return; }
		}
		if (b.ardor <= 0) b.ardorDano = 0;
	}
	b.x += b.ex * dt;
	b.y += b.ey * dt;
	if (b.fase === 'salta') {
		b.reloj -= dt;
		if (b.reloj <= 0) { b.fase = 'descansa'; b.reloj = 0.7; b.ex = b.ey = 0; b.espera = 2; }
		return;
	}
	b.ex *= 0.86;
	b.ey *= 0.86;
	b.postura = Math.max(0, b.postura - dt * 0.03);
	if (b.aturdido > 0) {
		b.aturdido -= dt;
		if (b.fase === 'avisa' || b.fase === 'embiste') b.fase = 'camina';
		return;
	}
	b.prisa = Math.max(0, b.prisa - dt);
	if (b.aspira > 0) {
		// Jala a todos hacia su boca y muerde a quien llega.
		b.aspira -= dt;
		p.heroes.forEach((o, k) => {
			const ax = b.x - o.x, ay = b.y - o.y, q = Math.hypot(ax, ay) || 1;
			if (o.caido || q > (r.jefe ? 190 : 130) || o.esquive > 0) return;
			o.x += (ax / q) * (r.jefe ? 78 : 62) * dt;
			o.y += (ay / q) * (r.jefe ? 78 : 62) * dt;
			if (q < r.radio + 9 && alcanzar(p, k, danoBicho(p.ola) * r.dano, b.id)) b.aspira = 0;
		});
		if (b.aspira <= 0) { b.fase = 'descansa'; b.reloj = 0.8; b.espera = 3; }
		return;
	}
	b.lento = Math.max(0, b.lento - dt);
	b.auraReloj = Math.max(0, b.auraReloj - dt);
	const ritmo = (b.lento > 0 ? 0.5 : 1) * (b.elite.includes('veloz') ? 1.55 : 1) * (con(p, 'cosecha') ? 1.25 : 1) * (b.prisa > 0 ? 1.45 : 1);
	b.reloj -= dt * ritmo;
	b.espera -= dt * ritmo;

	const andar = (a: number, v = 1) => { b.x += Math.cos(a) * r.velocidad * v * ritmo * dt; b.y += Math.sin(a) * r.velocidad * v * ritmo * dt; };
	// Apunta un poco por delante de quien corre: huir en línea recta no basta.
	const avisar = () => { b.fase = 'avisa'; b.reloj = r.aviso; b.dir = Math.atan2(dy + h.vy * 0.4, dx + h.vx * 0.4); };

	// Los últimos de la ola ya no huyen: nadie quiere perseguir a uno solo por todo el mapa.
	const huye = p.bichos.length > 3 || p.porNacer.length > 0;
	switch (b.fase) {
		case 'nace':
			if (b.reloj <= 0) { b.fase = 'camina'; b.dir = hacia; }
			return;
		case 'camina':
			// Correr siempre hacia un lado no deja atrás a la horda: se hunde y brota cerca.
			if (d > LEJOS) {
				Object.assign(b, lugar(p), { fase: 'nace', reloj: 0.7, ex: 0, ey: 0 });
				return;
			}
			switch (b.especie) {
				case 'escupidor':
					andar(!huye ? hacia : d < 85 ? hacia + Math.PI : d > 135 ? hacia : hacia + (b.id % 2 ? 1.5 : -1.5), d < 85 ? 1 : 0.8);
					if (b.espera <= 0 && d < 170) avisar();
					return;
				case 'saltarin':
					andar(hacia);
					if (b.espera <= 0 && d < 130) avisar();
					return;
				case 'llamador': {
					// Se esconde detrás de la mole más cercana.
					const m = p.bichos.find((o) => o.especie === 'mole' && Math.hypot(o.x - b.x, o.y - b.y) < 160);
					if (m && huye && b.espera > 0) {
						const a = Math.atan2(m.y - h.y, m.x - h.x), tx = m.x + Math.cos(a) * 26 - b.x, ty = m.y + Math.sin(a) * 26 - b.y;
						if (Math.hypot(tx, ty) > 5) andar(Math.atan2(ty, tx), 1.2);
						return;
					}
					andar(!huye ? hacia : d < 120 ? hacia + Math.PI : hacia + 1.4, d < 120 ? 1 : 0.5);
					if (b.espera <= 0) avisar();
					return;
				}
				case 'topo':
					andar(hacia);
					// Se mete bajo tierra y sale donde vas a estar.
					if (b.espera <= 0 && d < 170) avisar();
					return;
				case 'bostezo':
					andar(hacia);
					if (b.espera <= 0 && d < 120) avisar();
					return;
				case 'tejedor':
					andar(!huye ? hacia : d < 70 ? hacia + Math.PI : d > 120 ? hacia : hacia + (b.id % 2 ? 1.4 : -1.4));
					if (b.espera <= 0 && d < 150) avisar();
					return;
				case 'copion':
					andar(d > 60 ? hacia : hacia + 1.3);
					if (b.espera <= 0 && d < 140) avisar();
					return;
				case 'medusa':
					andar(hacia, 0.9 + Math.sin(p.tiempo * 3 + b.id) * 0.5);
					if (b.espera <= 0) { b.espera = 1.5; marcar(p, b, b.x, b.y, 21, 0.9); }
					return;
				case 'vela':
					andar(hacia);
					if (b.espera <= 0) { b.espera = 0.75; marcar(p, b, b.x, b.y, 13, 0.7, 0.6); }
					break;
				case 'curandero':
				case 'campanero': {
					andar(!huye ? hacia : d < 130 ? hacia + Math.PI : hacia + 1.3, d < 130 ? 1 : 0.5);
					if (b.espera <= 0) avisar();
					return;
				}
				case 'ladron':
					// Con el oro en el saco, se va.
					if (b.turno) {
						andar(hacia + Math.PI, 1.15);
						if (d > 230) b.vida = 0;
						return;
					}
					andar(hacia);
					break;
				case 'cangrejo':
					// Camina de lado y solo es blando por detrás.
					b.dir += Math.max(-1.5 * dt, Math.min(1.5 * dt, difAngulo(hacia, b.dir)));
					andar(hacia + Math.sin(p.tiempo * 1.7 + b.id) * 1.25);
					if (d < 30 && Math.abs(difAngulo(hacia, b.dir)) < 0.7) { b.fase = 'avisa'; b.reloj = r.aviso; }
					return;
				case 'erizo':
					andar(hacia);
					if (b.espera <= 0 && d < 160) avisar();
					return;
				case 'cometa':
					andar(d > 95 ? hacia : hacia + (b.id % 2 ? 1.5 : -1.5));
					if (b.espera <= 0 && d < 170) avisar();
					return;
				case 'polilla':
					andar(d > 85 ? hacia : hacia + (b.id % 2 ? 1.35 : -1.35));
					if (b.espera <= 0 && d < 100) avisar();
					return;
				case 'sombra':
					andar(hacia);
					if (b.espera <= 0 && d < 150) {
						// Se borra y aparece a la espalda.
						b.x = h.x - Math.cos(h.mira) * 34;
						b.y = h.y - Math.sin(h.mira) * 34;
						b.espera = 3.5;
						b.fase = 'avisa';
						b.reloj = 0.55;
						b.dir = h.mira;
						return;
					}
					break;
				case 'escudero':
					// Gira despacio: por eso se le puede rodear.
					b.dir += Math.max(-1.7 * dt, Math.min(1.7 * dt, difAngulo(hacia, b.dir)));
					{
						// Se pone entre tú y el escupidor que tenga cerca.
						const e = d > 40 ? p.bichos.find((o) => o.especie === 'escupidor' && Math.hypot(o.x - b.x, o.y - b.y) < 140) : null;
						const a = e ? Math.atan2(e.y - h.y, e.x - h.x) : 0, tx = e ? e.x - Math.cos(a) * 28 - b.x : 0, ty = e ? e.y - Math.sin(a) * 28 - b.y : 0;
						if (!e) andar(hacia); else if (Math.hypot(tx, ty) > 6) andar(Math.atan2(ty, tx), 1.3);
					}
					if (d < 26 && Math.abs(difAngulo(hacia, b.dir)) < 0.6) { b.fase = 'avisa'; b.reloj = r.aviso; }
					return;
				default:
					andar(hacia);
			}
			if (r.jefe) {
				if (b.espera <= 0) avisar();
			} else if (d < 30 + r.radio) avisar();
			return;
		case 'avisa':
			if (b.reloj > 0) return;
			if (r.jefe) return ataqueDeJefe(p, b, h);
			if (b.especie === 'escupidor') {
				disparar(p, b, b.dir);
				if (p.ola > 8) { disparar(p, b, b.dir + 0.22); disparar(p, b, b.dir - 0.22); }
				b.espera = 2.2; b.fase = 'descansa'; b.reloj = 0.4;
			} else if (b.especie === 'topo' || b.especie === 'cometa') {
				const t = b.especie === 'topo' ? 0.95 : 0.55, x = h.x + h.vx * t * 0.6, y = h.y + h.vy * t * 0.6;
				b.fase = 'salta'; b.reloj = t;
				b.ex = (x - b.x) / t; b.ey = (y - b.y) / t;
				marcar(p, b, x, y, b.especie === 'topo' ? 30 : 22, t);
			} else if (b.especie === 'bostezo') {
				b.aspira = 1.5;
			} else if (b.especie === 'tejedor') {
				for (let k = 0; k < 3; k++) marcar(p, b, h.x + h.vx * 0.3 * k, h.y + h.vy * 0.3 * k, 24, 0.7 + k * 0.15, 0.5, true);
				b.espera = 3.4; b.fase = 'descansa'; b.reloj = 0.5;
			} else if (b.especie === 'copion') {
				// Hace lo que haría tu arma.
				const f = ARMAS[h.arma.tipo].forma;
				if (f === 'bala') { for (let k = -1; k <= 1; k++) disparar(p, b, b.dir + k * 0.2, 170); b.fase = 'descansa'; b.reloj = 0.5; }
				else if (f === 'area') { marcar(p, b, b.x + Math.cos(b.dir) * 24, b.y + Math.sin(b.dir) * 24, 40, 0.35, 1.2); b.fase = 'descansa'; b.reloj = 0.7; }
				else { b.fase = 'embiste'; b.reloj = 0.4; b.yaPego = false; }
				b.espera = 2.6;
			} else if (b.especie === 'curandero') {
				for (const o of p.bichos) if (o !== b && Math.hypot(o.x - b.x, o.y - b.y) < 110 && !RASGOS[o.especie].jefe && o.vida < o.vidaMax) {
					o.vida = Math.min(o.vidaMax, o.vida + o.vidaMax * 0.3);
					p.eventos.push({ tipo: 'cadena', x: b.x, y: b.y, hx: o.x, hy: o.y, e: 'viento' });
				}
				b.espera = 3.2; b.fase = 'descansa'; b.reloj = 0.5;
			} else if (b.especie === 'campanero') {
				for (const o of p.bichos) if (Math.hypot(o.x - b.x, o.y - b.y) < 170) o.prisa = 3.5;
				p.eventos.push({ tipo: 'estallido', x: b.x, y: b.y, r: 60, e: 'luz' });
				b.espera = 5; b.fase = 'descansa'; b.reloj = 0.5;
			} else if (b.especie === 'saltarin') {
				b.fase = 'salta'; b.reloj = 0.65;
				b.ex = dx / 0.65; b.ey = dy / 0.65;
				marcar(p, b, h.x, h.y, 26, 0.65);
			} else if (b.especie === 'llamador') {
				for (let k = 0; k < 3 && p.bichos.length < MAX_VIVOS; k++) nacer(p, 'murmullo', { x: b.x + Math.cos(k * 2.1) * 22, y: b.y + Math.sin(k * 2.1) * 22 });
				b.espera = 5; b.fase = 'descansa'; b.reloj = 0.6;
			} else if (b.especie === 'hinchado') {
				b.vida = 0;
				p.bajas++;
				p.eventos.push({ tipo: 'muerte', x: b.x, y: b.y, especie: b.especie });
				reventar(p, b, DT);
				soltarDe(p, b);
			} else {
				b.fase = 'embiste';
				b.reloj = b.especie === 'polilla' ? 0.5 : b.especie === 'erizo' ? 1.05 : 0.22;
				b.yaPego = false;
			}
			return;
		case 'embiste': {
			const v = r.jefe ? 230 : 210;
			b.x += Math.cos(b.dir) * v * dt;
			b.y += Math.sin(b.dir) * v * dt;
			if (!b.yaPego) p.heroes.forEach((o, k) => {
				if (!b.yaPego && Math.hypot(o.x - b.x, o.y - b.y) < r.radio + RADIO_HEROE + 2 && alcanzar(p, k, danoBicho(p.ola) * r.dano, b.id)) {
					b.yaPego = true;
					if (b.especie === 'ladron' && o.oro > 0) { b.turno = Math.min(o.oro, 5 + Math.ceil(o.oro * 0.12)); o.oro -= b.turno; p.eventos.push({ tipo: 'robo', h: k, oro: b.turno, x: o.x, y: o.y }); }
				}
			});
			if (b.reloj <= 0) {
				b.fase = 'descansa';
				b.reloj = 0.6;
				if (b.especie === 'polilla' || b.especie === 'erizo') b.espera = 1.8;
			}
			return;
		}
		case 'descansa':
			if (b.reloj <= 0) b.fase = 'camina';
	}
}

/** Que la horda rodee en vez de amontonarse en un solo punto. */
function separar(bichos: Bicho[]) {
	for (let i = 0; i < bichos.length; i++) {
		const a = bichos[i];
		if (a.fase === 'salta') continue;
		for (let j = i + 1; j < bichos.length; j++) {
			const b = bichos[j];
			const min = RASGOS[a.especie].radio + RASGOS[b.especie].radio + 3;
			const dx = b.x - a.x, dy = b.y - a.y;
			if (Math.abs(dx) > min || Math.abs(dy) > min || b.fase === 'salta') continue;
			const d = Math.hypot(dx, dy) || 0.01;
			if (d >= min) continue;
			const pa = RASGOS[a.especie].peso, pb = RASGOS[b.especie].peso;
			const f = ((min - d) * 0.3) / (d * (pa + pb));
			a.x -= dx * f * pb; a.y -= dy * f * pb;
			b.x += dx * f * pa; b.y += dy * f * pa;
		}
	}
}

/** Quien sale volando por un golpe fuerte lastima y arrastra a los que encuentra. */
function chocar(p: Partida) {
	for (const a of p.bichos) {
		if (!a.lanzado) continue;
		const v = Math.hypot(a.ex, a.ey);
		if (v < 90 || a.vida <= 0) { a.lanzado = 0; continue; }
		for (const b of p.bichos) {
			if (b === a || !tocable(b) || b.lanzado) continue;
			if (Math.hypot(b.x - a.x, b.y - a.y) > RASGOS[a.especie].radio + RASGOS[b.especie].radio + 3) continue;
			const dir = Math.atan2(a.ey, a.ex), dano = a.lanzado;
			a.lanzado = 0;
			a.ex *= 0.3;
			a.ey *= 0.3;
			p.eventos.push({ tipo: 'choque', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
			if (!RASGOS[b.especie].jefe) b.aturdido = Math.max(b.aturdido, 0.3);
			golpear(p, a.lanzadoPor, b, { dano, dir, empuje: v * 0.8 });
			break;
		}
	}
}

function moverBalas(p: Partida, dtHorda: number) {
	for (const v of p.balas) {
		const dt = v.de < 0 ? dtHorda : DT;
		v.vida -= dt;
		v.x += v.vx * dt;
		v.y += v.vy * dt;
		if (v.de < 0) {
			for (let i = 0; i < p.heroes.length && v.vida > 0; i++) {
				const h = p.heroes[i];
				if (Math.hypot(h.x - v.x, h.y - 5 - v.y) < v.radio + RADIO_HEROE && alcanzar(p, i, v.dano, Math.round(v.vx * 1000 + v.vy))) v.vida = 0;
			}
			continue;
		}
		const h = p.heroes[v.de];
		const dir = Math.atan2(v.vy, v.vx);
		if (!v.tocados.includes(-1) && picar(p, v.de, v.x, v.y, v.radio + 8)) v.tocados.push(-1);
		for (const b of [...p.bichos]) {
			if (v.vida <= 0) break;
			if (!tocable(b) || v.tocados.includes(b.id)) continue;
			if (Math.hypot(b.x - v.x, b.y - 4 - v.y) > v.radio + RASGOS[b.especie].radio + 1) continue;
			v.tocados.push(b.id);
			if (v.hechizo) {
				tocarConHechizo(p, v.de, b, v.hechizo, v.dano, dir);
				practicar(p, v.de, v.hechizo.e);
			} else if (golpear(p, v.de, b, { dano: v.dano, dir, empuje: GOLPES[v.flecha ? 'arco' : 'varita'][v.golpe ?? 'uno'].empuje, critico: criticoDe(h), esArma: true, impacto: GOLPES[v.flecha ? 'arco' : 'varita'][v.golpe ?? 'uno'].impacto })) {
				practicar(p, v.de, v.flecha ? 'arco' : 'varita');
			} else v.vida = 0;
			if (v.tocados.length >= v.perfora) v.vida = 0;
		}
	}
	p.balas = p.balas.filter((v) => v.vida > 0);
}
function moverMarcas(p: Partida, dtHorda: number) {
	const listas: Marca[] = [];
	p.marcas = p.marcas.filter((m) => ((m.reloj -= m.de < 0 ? dtHorda : DT) > 0 ? true : (listas.push(m), false)));
	for (const m of listas) {
		p.eventos.push({ tipo: 'estallido', x: m.x, y: m.y, r: m.r, e: m.hechizo?.e ?? null });
		if (m.de < 0) p.heroes.forEach((h, i) => { if (Math.hypot(h.x - m.x, h.y - m.y) < m.r + 3 && alcanzar(p, i, m.dano, Math.round(m.x * 100)) && m.pega) h.pegado = 1.6; });
		if (m.de < 0 && !m.aTodos) continue;
		let n = 0;
		for (const b of [...p.bichos]) {
			if (!tocable(b) || Math.hypot(b.x - m.x, b.y - m.y) > m.r + RASGOS[b.especie].radio) continue;
			const dir = Math.atan2(b.y - m.y, b.x - m.x);
			if (m.hechizo) tocarConHechizo(p, m.de, b, m.hechizo, m.dano, dir, { cx: m.x, cy: m.y });
			else golpear(p, 0, b, { dano: vidaBicho(p.ola) * 1.5, dir, empuje: 200 });
			n++;
		}
		if (n && m.hechizo) practicar(p, m.de, m.hechizo.e, Math.min(n, 4));
	}
}
function moverBotin(p: Partida) {
	for (const b of [...p.botin]) {
		b.edad += DT;
		const h = p.heroes[b.de];
		if (!h || h.caido) continue;
		if (b.arma || b.prenda) continue;
		const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy) || 1;
		// Piezas y corazones se vienen solos.
		if (b.edad > 0.5 && d < 70) { b.x += (dx / d) * 190 * DT; b.y += (dy / d) * 190 * DT; }
		if (d > 9 || b.edad < 0.4) continue;
		if (b.cura) {
			if (h.vida >= h.vidaMax) continue;
			curar(p, h, h.vidaMax * 0.2);
		} else if (b.pieza && !h.piezas.includes(b.pieza)) {
			h.piezas.push(b.pieza);
			p.eventos.push({ tipo: 'pieza', h: b.de, pieza: b.pieza });
		}
		p.botin.splice(p.botin.indexOf(b), 1);
	}
}
/** El arma o prenda suelta más cercana que este héroe puede recoger. */
export function armaCerca(p: Partida, i: number): Botin | null {
	const h = p.heroes[i];
	// Si el portal queda más cerca, manda el portal.
	let mejor: Botin | null = null, min = p.portal ? Math.min(ALCANCE.botin, Math.hypot(p.portal.x - h.x, p.portal.y - h.y)) : p.lugar === 'pueblo' && sitioCerca(p, i) ? 12 : ALCANCE.botin;
	for (const b of p.botin) {
		if ((!b.arma && !b.prenda) || b.de !== i) continue;
		const d = Math.hypot(b.x - h.x, b.y - h.y);
		if (d < min) { min = d; mejor = b; }
	}
	return mejor;
}
/** Lo que usaría la tecla ahora mismo: primero lo del suelo, luego lo que se cruza o se abre. */
export function cercana(p: Partida, i: number): Tocable | null {
	const b = armaCerca(p, i), q = puertaCerca(p, i), s = sitioCerca(p, i);
	const clave = b ? `botin:${b.id}` : q ? `puerta:${q.pacto}` : enPortal(p, i) ? 'portal' : s ? `sitio:${s}` : encuentroCerca(p, i) ? `encuentro:${p.ola}` : null;
	return clave ? (tocables(p, i).find((c) => c.clave === clave) ?? null) : null;
}
function tomar(p: Partida, i: number, clave?: string | null) {
	const h = p.heroes[i];
	const c = clave ? tocables(p, i).find((x) => x.clave === clave && distancia(h, x) <= x.alcance + HOLGURA) : cercana(p, i);
	if (c?.clase === 'botin') recoger(p, i, p.botin.find((b) => `botin:${b.id}` === c.clave)!);
	else if (c?.clase === 'puerta') cruzar(p, p.puertas.find((q) => `puerta:${q.pacto}` === c.clave)!);
	else if (c?.clase === 'portal') viajar(p, 'pueblo');
	else if (c?.clase === 'encuentro') encontrar(p, i);
}
function cruzar(p: Partida, q: Partida['puertas'][number]) {
	p.pacto = { cual: q.pacto, hasta: p.ola + OLAS_POR_ZONA };
	p.puertas = [];
	p.portal = null;
	p.descanso = 2;
	for (const x of p.heroes) crecerVida(p, x);
	p.eventos.push({ tipo: 'pacto', cual: q.pacto });
}
function recoger(p: Partida, i: number, b: Botin) {
	const h = p.heroes[i], cosa = b.arma ?? b.prenda!;
	if (b.arma) [h.arma, b.arma] = [b.arma, h.arma];
	else {
		const c = b.prenda!.clase;
		[h.equipo[c], b.prenda] = [b.prenda, h.equipo[c]];
		if (!b.prenda) p.botin.splice(p.botin.indexOf(b), 1);
		crecerVida(p, h);
	}
	b.edad = 0;
	h.cadencia = 0;
	p.eventos.push({ tipo: 'arma', h: i, nombre: cosa.nombre, rareza: cosa.rareza });
}

export const puertaCerca = (p: Partida, i: number) => p.puertas.find((q) => Math.hypot(q.x - p.heroes[i].x, q.y - p.heroes[i].y) < ALCANCE.puerta) ?? null;
export const encuentroCerca = (p: Partida, i: number) => (p.encuentro && Math.hypot(p.encuentro.x - p.heroes[i].x, p.encuentro.y - p.heroes[i].y) < ALCANCE.encuentro ? p.encuentro : null);
export const precioDudoso = (p: Pick<Partida, 'olaMax'>) => 20 + p.olaMax * 7;
function encontrar(p: Partida, i: number) {
	const q = p.encuentro!, h = p.heroes[i];
	let bien = true;
	if (q.clase === 'mercader') {
		if (h.oro < precioDudoso(p)) return;
		h.oro -= precioDudoso(p);
		bien = azar(p) < 0.7;
		if (bien) azar(p) < 0.5 ? soltar(p, q.x, q.y + 10, i, { arma: forjar(p, p.ola + 2, 2) }) : soltar(p, q.x, q.y + 10, i, { prenda: coser(p, p.ola + 2, 2) });
	} else if (q.clase === 'altar') {
		h.vida = Math.max(1, h.vida * 0.5);
		const pieza = piezaNueva(p, h);
		soltar(p, q.x, q.y + 10, i, pieza ? { pieza } : { arma: forjar(p, p.ola + 1, 3) });
	} else {
		soltar(p, q.x, q.y + 12, i, { arma: forjar(p, p.ola + 1, 3) });
		for (let k = 0; k < 4 + Math.floor(p.ola / 4); k++) {
			const a = k * 1.7, b = nacer(p, elegir(p, ['murmullo', 'zarpa', 'saltarin'] as const), { x: q.x + Math.cos(a) * 60, y: q.y + Math.sin(a) * 60 });
			if (k < 2) ascenderElite(p, b, 1);
		}
	}
	p.encuentro = null;
	p.eventos.push({ tipo: 'encuentro', clase: q.clase, x: q.x, y: q.y, bien });
}
/** Lo que pone cada zona: en la ceniza caen brasas, que también queman a la horda; en la orilla empuja el viento. */
function clima(p: Partida) {
	if (!p.bichos.length || (p.clima -= DT) > 0) return;
	const z = zonaDe(p.ola, p.ruta), h = elegir(p, p.heroes);
	if (z === 1) {
		p.clima = 3.4;
		for (let k = 0; k < 2; k++) {
			const a = azar(p) * Math.PI * 2, d = 20 + azar(p) * 90, reloj = 1.1 + k * 0.3;
			p.marcas.push({ x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, r: 24, reloj, total: reloj, dano: danoBicho(p.ola), de: -1, hechizo: null, aTodos: true });
		}
	} else if (z === 2) {
		// La marea: una línea que barre de un lado al otro.
		p.clima = 9;
		const dir = azar(p) < 0.5 ? 0 : Math.PI;
		for (let k = 0; k < 6; k++) for (const j of [-1, 0, 1]) {
			const reloj = 0.9 + k * 0.22;
			p.marcas.push({ x: h.x + Math.cos(dir) * (k * 34 - 85), y: h.y + j * 46 + (k % 2) * 14, r: 23, reloj, total: reloj, dano: danoBicho(p.ola) * 0.8, de: -1, hechizo: null, aTodos: true, pega: true });
		}
	} else if (z === 3 || z === 4) {
		// En la cueva cae el techo; en el pantano revienta el lodo, que además agarra.
		p.clima = z === 3 ? 3.6 : 3.2;
		for (let k = 0; k < (z === 3 ? 2 : 3); k++) {
			const a = azar(p) * Math.PI * 2, d = 10 + azar(p) * 100, reloj = 1.2 + k * 0.25;
			p.marcas.push({ x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, r: z === 3 ? 20 : 24, reloj, total: reloj, dano: danoBicho(p.ola) * (z === 3 ? 1.2 : 0.5), de: -1, hechizo: null, aTodos: z === 3, pega: z === 4 });
		}
	} else if (z === 5) {
		p.clima = 7;
		const dir = azar(p) * Math.PI * 2;
		for (const b of p.bichos) if (b.fase !== 'salta' && b.fase !== 'nace') { b.ex += (Math.cos(dir) * 300) / RASGOS[b.especie].peso; b.ey += (Math.sin(dir) * 300) / RASGOS[b.especie].peso; }
		for (const x of p.heroes) { x.vx += Math.cos(dir) * 330; x.vy += Math.sin(dir) * 330; }
		p.eventos.push({ tipo: 'rafaga', dir });
	} else p.clima = 6;
}

// ── Recolectar ─────────────────────────────────────────────────────────────────

/** Golpea lo que se puede recolectar en ese círculo. Rinde más con la práctica. */
function picar(p: Partida, i: number, x: number, y: number, r: number): boolean {
	let dio = false;
	for (const v of [...p.vetas]) {
		if (Math.hypot(v.x - x, v.y - y) > r + 6) continue;
		dio = true;
		v.golpe = 0.15;
		practicar(p, i, 'recoleccion');
		p.eventos.push({ tipo: 'pica', x: v.x, y: v.y, clase: v.clase });
		if (--v.vida > 0) continue;
		p.vetas.splice(p.vetas.indexOf(v), 1);
		const n = 2 + Math.floor(p.ola / 4) + Math.floor(fuerza(p.heroes[i], 'recoleccion') / 2);
		const rinde = n * (con(p, 'cosecha') ? 3 : 1);
		p.heroes.forEach((o, k) => ganar(p, k, v.clase, rinde * (o.personaje === 'ave' ? 2 : 1), v.x, v.y));
	}
	return dio;
}
function brotarVetas(p: Partida) {
	const h = p.heroes.find((x) => !x.caido) ?? p.heroes[0];
	p.vetas = p.vetas.filter((v) => Math.hypot(v.x - h.x, v.y - h.y) < 320);
	for (let k = p.vetas.length; k < 5; k++) {
		const a = azar(p) * Math.PI * 2, d = 60 + azar(p) * 120;
		p.vetas.push({ id: p.siguienteId++, x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, clase: elegir(p, ['madera', 'piedra', 'hierba'] as const), vida: 4, golpe: 0 });
	}
}

// ── El pueblo ──────────────────────────────────────────────────────────────────

export const enPortal = (p: Partida, i: number) => !!p.portal && !p.heroes[i].caido && Math.hypot(p.heroes[i].x - p.portal.x, p.heroes[i].y - p.portal.y) < ALCANCE.portal;
export function sitioCerca(p: Partida, i: number): Sitio | null {
	if (p.lugar !== 'pueblo') return null;
	const h = p.heroes[i];
	return (Object.keys(SITIOS) as Sitio[]).find((k) => Math.hypot(h.x - SITIOS[k].x, h.y - SITIOS[k].y - 8) < ALCANCE.sitio) ?? null;
}
/** El portal sale a mitad de cada zona y tras cada jefe. */
export const abrePortal = (ola: number) => ola % OLAS_POR_ZONA === 3 || esOlaDeJefe(ola);
/** Desde dónde se puede volver a salir: la siguiente ola, o el principio de una zona ya vista. */
export const salidas = (p: Pick<Partida, 'olaMax'>) => [p.olaMax + 1, ...Array.from({ length: Math.floor(p.olaMax / OLAS_POR_ZONA) + 1 }, (_, k) => k * OLAS_POR_ZONA + 1).filter((o) => o <= p.olaMax).reverse()];

function viajar(p: Partida, lugar: Partida['lugar'], ola = 0) {
	p.bichos = []; p.balas = []; p.marcas = []; p.campos = []; p.porNacer = []; p.vetas = [];
	p.portal = null;
	p.puertas = [];
	p.encuentro = null;
	if (lugar === 'pueblo') {
		p.botin = p.suelo;
		p.suelo = [];
		p.tienda = [0, 1, 2, 3].map((k) => {
			const buena = azar(p) < 0.25 ? 2 : azar(p) < 0.5 ? 1 : 0;
			const arma = k < 2 ? forjar(p, p.olaMax, buena) : null, prenda = arma ? null : coser(p, p.olaMax, buena);
			return { arma, prenda, precio: Math.round((24 + p.olaMax * 11) * RAREZAS[(arma ?? prenda)!.rareza].factor) };
		});
	} else if (lugar === 'arma') {
		p.suelo = p.botin.filter((b) => b.arma || b.prenda);
		p.botin = [];
		p.piso = 0;
		p.descanso = 1.5;
	} else {
		p.suelo = p.botin.filter((b) => b.arma || b.prenda);
		p.botin = [];
		p.ola = ola - 1;
		p.descanso = 1.5;
	}
	p.lugar = lugar;
	p.heroes.forEach((h, i) => {
		h.x = p.heroes.length > 1 ? (i ? 14 : -14) : 0;
		h.y = lugar === 'pueblo' ? 26 : 0;
		h.vx = h.vy = h.carga = h.arranque = 0;
		h.caido = false;
		h.vida = h.vidaMax;
	});
	p.eventos.push({ tipo: 'llega', lugar });
}

/**
 * El mundo de adentro del arma: pisos cada vez más duros. Cada piso vencido la hace más fuerte y abre
 * una salida; si se cae ahí, el arma se queda y uno despierta en el pueblo.
 */
function dirigirArma(p: Partida) {
	const h = p.heroes[0];
	if (p.porNacer.length || p.bichos.length) {
		p.relojNacer -= DT;
		if (p.porNacer.length && p.relojNacer <= 0) {
			for (let k = 0; k < 3 && p.porNacer.length; k++) {
				const b = nacer(p, p.porNacer.shift()!);
				b.vida = b.vidaMax *= 1.22 ** (p.piso + (h.arma.pisos ?? 0) * 0.5);
				if (azar(p) < 0.12 + p.piso * 0.04) ascenderElite(p, b, 1);
			}
			p.relojNacer = 0.8;
		}
		return;
	}
	if (p.piso > 0 && !p.portal) {
		h.arma = { ...h.arma, poder: h.arma.poder * 1.16, pisos: (h.arma.pisos ?? 0) + 1 };
		h.vida = Math.min(h.vidaMax, h.vida + h.vidaMax * 0.35);
		p.portal = { x: h.x + 46, y: h.y - 14 };
		p.descanso = 9;
		p.eventos.push({ tipo: 'piso', piso: p.piso, bien: true }, { tipo: 'portal', ...p.portal });
	}
	if ((p.descanso -= DT) > 0) return;
	p.portal = null;
	p.piso++;
	const ola = p.ola;
	p.porNacer = componerOla(p, 31, 1).filter((e) => !RASGOS[e].jefe && RASGOS[e].ola <= Math.max(6, p.olaMax)).slice(0, 12 + p.piso * 3);
	p.ola = ola;
	p.relojNacer = 0;
}

export type Costo = { oro: number; materiales: Partial<Record<Material, number>> };
export function costoHacer(p: Pick<Partida, 'olaMax'>, que: TipoArma | ClasePrenda, trofeo: Material | null = null): Costo {
	const m = Object.fromEntries(Object.entries(RECETAS[que]).map(([k, n]) => [k, Math.ceil(n * (0.8 + p.olaMax * 0.16))])) as Costo['materiales'];
	if (trofeo) m[trofeo] = 1;
	return { oro: 12 + p.olaMax * 6, materiales: m };
}
export function costoMejorar(h: Heroe, que: 'arma' | ClasePrenda): Costo | null {
	const x = que === 'arma' ? h.arma : h.equipo[que];
	if (!x) return null;
	const receta = RECETAS[que === 'arma' ? h.arma.tipo : que], sube = 1.28 ** (x.mejoras ?? 0);
	return {
		oro: Math.round((8 + x.ola * 3) * sube),
		materiales: Object.fromEntries(Object.entries(receta).map(([k, n]) => [k, Math.ceil(n * (0.3 + x.ola * 0.06) * sube)]))
	};
}
export const alcanza = (h: Heroe, c: Costo) => h.oro >= c.oro && Object.entries(c.materiales).every(([m, n]) => h.materiales[m as Material] >= n!);
function pagar(h: Heroe, c: Costo): number {
	h.oro -= c.oro;
	let n = 0;
	for (const [m, q] of Object.entries(c.materiales)) { h.materiales[m as Material] -= q!; n += q!; }
	return n;
}
export const oficioDe = (que: string): Oficio => (que === 'armadura' ? 'sastreria' : que === 'anillo' || que === 'collar' ? 'joyeria' : 'herreria');
/** La rareza que ya no baja con tu maestría. Un trofeo de jefe la lleva a Épica. */
export const rarezaSegura = (h: Heroe, que: string, trofeo: Material | null = null) => Math.max(trofeo ? 3 : 0, Math.min(3, Math.floor((fuerza(h, oficioDe(que)) - 1) / 2.5)));
const MEJORA = 1.12;

const valorDe = (e: { clase: Extra; valor: number }) => e.valor / EXTRAS[e.clase].max;
export const precioEntrar = (h: Heroe) => 30 + h.arma.ola * 6 + (h.arma.pisos ?? 0) * 25;
/** Se pone lo nuevo y deja lo viejo en el suelo, por si se arrepiente. */
function estrenar(p: Partida, i: number, que: { arma?: Arma | null; prenda?: Prenda | null }) {
	const h = p.heroes[i], cosa = (que.arma ?? que.prenda)!, lejos = h.y + 34;
	if (que.arma) { soltar(p, h.x, lejos, i, { arma: h.arma }); h.arma = que.arma; }
	else if (que.prenda) {
		const vieja = h.equipo[que.prenda.clase];
		if (vieja) soltar(p, h.x, lejos, i, { prenda: vieja });
		h.equipo[que.prenda.clase] = que.prenda;
		crecerVida(p, h);
	}
	p.eventos.push({ tipo: 'hecho', h: i, nombre: cosa.nombre, rareza: cosa.rareza });
}
/** Cumple lo que se pidió en el grimorio o en el pueblo, si se puede. */
export function obedecer(p: Partida, i: number, o: Orden) {
	const h = p.heroes[i];
	if ('hueco' in o) {
		if (o.hueco < 0 || o.hueco > 3 || !puedeArmar(h, o.hechizo)) return;
		h.hechizos[o.hueco] = { ...o.hechizo };
		// Cambiar no sirve para saltarse la recarga.
		h.recargas[o.hueco] = Math.max(h.recargas[o.hueco], 1);
		return;
	}
	if ('camino' in o) {
		if (o.camino in ELEMENTOS && o.cual in CAMINOS && !h.caminos[o.camino] && h.practica[o.camino] >= PIDE_CAMINO) h.caminos = { ...h.caminos, [o.camino]: o.cual };
		return;
	}
	if (p.lugar !== 'pueblo') return;
	if ('hacer' in o) {
		if (!(o.hacer in RECETAS) || (o.trofeo && !TROFEOS.includes(o.trofeo))) return;
		const c = costoHacer(p, o.hacer, o.trofeo);
		if (!alcanza(h, c)) return;
		const n = pagar(h, c), minima = Math.max(rarezaSegura(h, o.hacer, o.trofeo), o.trofeo && azar(p) < 0.2 ? 4 : 0);
		estrenar(p, i, o.hacer in ARMAS ? { arma: forjar(p, p.olaMax + 1, minima, o.hacer as TipoArma) } : { prenda: { ...coser(p, p.olaMax + 1, minima, o.hacer as ClasePrenda), trofeo: o.trofeo } });
		practicar(p, i, oficioDe(o.hacer), n);
	} else if ('mejorar' in o) {
		const c = costoMejorar(h, o.mejorar), x = o.mejorar === 'arma' ? h.arma : h.equipo[o.mejorar];
		if (!c || !x || !alcanza(h, c)) return;
		const n = pagar(h, c);
		const mejor = { ...x, poder: x.poder * MEJORA, mejoras: (x.mejoras ?? 0) + 1 };
		if ('clase' in mejor) h.equipo[mejor.clase] = mejor;
		else h.arma = mejor;
		crecerVida(p, h);
		practicar(p, i, oficioDe(o.mejorar), n);
		p.eventos.push({ tipo: 'hecho', h: i, nombre: `${mejor.nombre} +${mejor.mejoras}`, rareza: x.rareza });
	} else if ('comprar' in o) {
		const x = p.tienda[o.comprar];
		if (!x || h.oro < x.precio) return;
		h.oro -= x.precio;
		p.tienda.splice(o.comprar, 1);
		estrenar(p, i, x);
	} else if ('vender' in o) {
		const n = Math.min(5, h.materiales[o.vender] ?? 0);
		if (n < 1) return;
		const van = TROFEOS.includes(o.vender) ? 1 : n;
		h.materiales[o.vender] -= van;
		h.oro += van * MATERIALES[o.vender].valor;
	} else if ('fundir' in o) {
		const b = p.botin.find((x) => x.id === o.fundir && x.de === i), cosa = b?.arma ?? b?.prenda;
		if (!b || !cosa) return;
		const v = [...cosa.extras].sort((a, c) => valorDe(c) - valorDe(a))[0];
		p.botin.splice(p.botin.indexOf(b), 1);
		h.oro += 4 + cosa.rareza * 6;
		if (v) {
			const mia = h.arma.extras.find((x) => x.clase === v.clase);
			// Si ya la tiene, se suma la mitad; si no, entra nueva, hasta seis.
			const extras = mia ? h.arma.extras.map((x) => (x === mia ? { ...x, valor: x.valor + Math.ceil(v.valor / 2) } : x)) : h.arma.extras.length < 6 ? [...h.arma.extras, v] : h.arma.extras;
			h.arma = { ...h.arma, extras };
		}
		practicar(p, i, 'herreria', 1 + cosa.rareza);
		p.eventos.push({ tipo: 'hecho', h: i, nombre: h.arma.nombre, rareza: h.arma.rareza });
	} else if ('entrar' in o) {
		if (p.heroes.length === 1 && h.oro >= precioEntrar(h)) { h.oro -= precioEntrar(h); viajar(p, 'arma'); }
	} else if (salidas(p).includes(o.salir)) viajar(p, 'noche', o.salir);
}

export const puedeArmar = (h: Heroe, s: Hechizo) => (!s.m || h.piezas.includes(s.m)) && h.piezas.includes(s.e) && h.piezas.includes(s.f) && h.piezas.includes(s.x);

/** Solo el movimiento: el amigo en línea lo repite en su pantalla para no sentir el retraso. */
export function moverHeroe(h: Heroe, e: Entrada) {
	const largo = Math.hypot(e.mx, e.my);
	const mx = largo > 1 ? e.mx / largo : e.mx, my = largo > 1 ? e.my / largo : e.my;
	if (h.arranque > 0) {
		h.vx = Math.cos(h.mira) * VEL_ARRANQUE;
		h.vy = Math.sin(h.mira) * VEL_ARRANQUE;
	} else if (h.esquive > 0) {
		const v = { humano: ESQUIVE.velocidad, brotal: 0, elfo: 60, nacaro: ESQUIVE.velocidad, rata: 0, petreo: 270, ave: 235, humo: 170 }[h.personaje];
		h.vx = Math.cos(h.esquiveDir) * v;
		h.vy = Math.sin(h.esquiveDir) * v;
	} else {
		const v = VELOCIDAD * PERSONAJES[h.personaje].velocidad * (conjuntoDe(h) === 'melena' ? 1.18 : 1) * (h.pegado > 0 ? 0.5 : 1) * (h.carga > 0 ? 0.45 : h.tajo > 0 && h.arma.tipo !== 'dagas' && h.arma.tipo !== 'punos' ? 0.6 : 1);
		h.vx += (mx * v - h.vx) * 0.35;
		h.vy += (my * v - h.vy) * 0.35;
	}
	h.x += h.vx * DT;
	h.y += h.vy * DT;
}

function actuar(p: Partida, i: number, e: Entrada) {
	const h = p.heroes[i];
	for (const k of ['cadencia', 'tajo', 'recargaEsquive', 'invulnerable', 'esquive', 'impulso', 'comboReloj', 'remate', 'arranque', 'pegado'] as const) h[k] = Math.max(0, h[k] - DT);
	h.recargas = h.recargas.map((x) => Math.max(0, x - DT));
	if (h.eco > 0 && (h.eco -= DT) <= 0) {
		h.eco = 0;
		if (h.arma.unica === 'eco' && !h.caido) { barrer(p, i, GOLPES.lanza.uno, DANO_BASE * h.arma.poder * porPractica(fuerza(h, 'lanza')) * 0.7, 1); p.eventos.push({ tipo: 'tajo', h: i, dir: h.mira, arma: 'lanza', golpe: 'uno', mano: h.mano, x: h.x, y: h.y }); }
	}

	if (e.orden) obedecer(p, i, e.orden);
	if (h.caido) {
		const socorre = p.heroes.some((o) => o !== h && !o.caido && Math.hypot(o.x - h.x, o.y - h.y) < 24);
		h.socorro = Math.max(0, h.socorro + (socorre ? DT / 2.5 : -DT / 2));
		if (h.socorro >= 1) levantar(p, i, 0.4);
		return;
	}
	const largo = Math.hypot(e.mx, e.my);
	if (e.mira !== null) h.mira = e.mira;
	else {
		let c: Bicho | null = null, min = e.hechizo >= 0 || ARMAS[h.arma.tipo].forma === 'bala' ? 190 : 85;
		if (e.atacar || e.cargar || h.carga > 0 || e.hechizo >= 0) for (const b of p.bichos) {
			if (!tocable(b)) continue;
			const d = Math.hypot(b.x - h.x, b.y - h.y);
			if (d < min) { min = d; c = b; }
		}
		if (c) h.mira = Math.atan2(c.y - h.y, c.x - h.x);
		else if (largo > 0.2) h.mira = Math.atan2(e.my, e.mx);
	}
	if (e.esquivar && h.recargaEsquive <= 0 && h.arranque <= 0) {
		h.esquive = { humano: ESQUIVE.dura, brotal: 0.42, elfo: 0.1, nacaro: 0.27, rata: 0.6, petreo: 0.3, ave: 0.48, humo: 0.55 }[h.personaje];
		h.esquiveDir = largo > 0.2 ? Math.atan2(e.my, e.mx) : h.mira;
		h.recargaEsquive = recargaEsquive(fuerza(h, 'esquive'));
		h.burlados = [];
		p.eventos.push({ tipo: 'esquive', x: h.x, y: h.y });
		if (h.personaje === 'humano') h.impulso = 1.2;
		else if (h.personaje === 'elfo') { h.x += Math.cos(h.esquiveDir) * 62; h.y += Math.sin(h.esquiveDir) * 62; h.invulnerable = Math.max(h.invulnerable, 0.25); }
		else if (h.personaje === 'nacaro') for (let k = 1; k < 4; k++) campo(p, i, h.x + Math.cos(h.esquiveDir) * k * 24, h.y + Math.sin(h.esquiveDir) * k * 24, 15, 1.6, danoDe(h.arma) * porPractica(fuerza(h, 'agua')) * 0.25, { e: 'agua', f: 'cono', x: 'quema' });
		else if (h.personaje === 'rata') { for (const b of p.bichos) if (tocable(b) && !RASGOS[b.especie].jefe && Math.hypot(b.x - h.x, b.y - h.y) < 90) b.aturdido = Math.max(b.aturdido, 0.9); }
		else if (h.personaje === 'petreo') { const mira = h.mira; h.mira = h.esquiveDir; barrer(p, i, { forma: 'linea', dano: 1, alcance: 84, medida: 17, empuje: 520, demora: 1, impacto: 2 }, danoDe(h.arma) * porPractica(fuerza(h, 'esquive')) * 1.6, 1); h.mira = mira; }
		else if (h.personaje === 'humo') {
			h.recargas = h.recargas.map((x) => Math.max(0, x - 1));
			for (let k = 0; k < 2; k++) campo(p, i, h.x + (k ? 14 : -8), h.y + (k ? 6 : -6), 20, 2, danoDe(h.arma) * porPractica(fuerza(h, 'niebla')) * 0.2, { e: 'niebla', f: 'cono', x: 'quema' });
		}
		else if (h.personaje === 'brotal') for (const b of p.bichos) {
			const q = Math.hypot(b.x - h.x, b.y - h.y) || 1;
			if (q < 62 && tocable(b)) { b.ex += ((b.x - h.x) / q) * 300 / RASGOS[b.especie].peso; b.ey += ((b.y - h.y) / q) * 300 / RASGOS[b.especie].peso; }
		}
	}
	moverHeroe(h, e);
	if (e.tomar) tomar(p, i, e.cosa);
	if (e.hechizo >= 0 && e.hechizo < 4) lanzar(p, i, e.hechizo);
	if (h.esquive > 0) h.carga = 0;
	else if (e.cargar && h.cadencia <= 0) {
		const antes = h.carga;
		h.carga = Math.min(CARGA.llena, h.carga + DT);
		if (antes < CARGA.llena && h.carga >= CARGA.llena) p.eventos.push({ tipo: 'cargado', h: i });
	} else if (h.carga > 0 && !e.cargar) {
		const lleno = h.carga / CARGA.llena;
		// A media carga pega la mitad: conviene esperar, pero soltar antes salva.
		if (h.carga >= CARGA.minima) { h.combo = 0; dar(p, i, 'carga', lleno >= 1 ? 1 : lleno * 0.6); }
		h.carga = 0;
	} else if (e.atacar && h.cadencia <= 0) atacar(p, i);
}

function dirigirOlas(p: Partida) {
	if (!p.porNacer.length && !p.bichos.length) {
		if (!p.portal && p.ola && p.descanso === 3 && abrePortal(p.ola)) {
			const h = p.heroes.find((x) => !x.caido) ?? p.heroes[0];
			p.portal = { x: h.x + 46, y: h.y - 14 };
			// Tiempo de sobra para decidir y para recoger lo que quedó.
			p.descanso = 14;
			if (esOlaDeJefe(p.ola)) {
				const l = Object.keys(PACTOS) as Pacto[];
				for (const k of [0, 1]) p.puertas.push({ x: h.x - 30 - k * 44, y: h.y - 30 + k * 10, pacto: l.splice(Math.floor(azar(p) * l.length), 1)[0] });
				p.descanso = 22;
			}
			p.eventos.push({ tipo: 'portal', ...p.portal });
		}
		p.descanso -= DT;
		if (p.descanso > 0) return;
		p.ola++;
		p.olaMax = Math.max(p.olaMax, p.ola);
		p.portal = null;
		p.puertas = [];
		if (p.pacto && p.ola > p.pacto.hasta) p.pacto = null;
		brotarVetas(p);
		p.encuentro = null;
		if (p.ola > 2 && !esOlaDeJefe(p.ola) && azar(p) < 0.3) {
			const h = p.heroes[0], a = azar(p) * Math.PI * 2;
			p.encuentro = { clase: elegir(p, ['cofre', 'altar', 'mercader'] as const), x: h.x + Math.cos(a) * 110, y: h.y + Math.sin(a) * 90 };
		}
		p.porNacer = componerOla(p, p.ola, p.heroes.length * (con(p, 'enjambre') ? 1.6 : 1));
		p.relojNacer = 0;
		p.descanso = 3;
		p.cayoArma = false;
		p.eventos.push({ tipo: 'ola', ola: p.ola });
		p.heroes.forEach((h, i) => {
			crecerVida(p, h);
			if (h.caido) levantar(p, i, 0.5);
			else if (p.ola > 1) h.vida = Math.min(h.vidaMax, h.vida + h.vidaMax * 0.3);
		});
	} else if (p.porNacer.length && p.bichos.length < MAX_VIVOS) {
		p.relojNacer -= DT;
		if (p.relojNacer > 0) return;
		for (let i = 0; i < 3 && p.porNacer.length; i++) {
			const b = nacer(p, p.porNacer.shift()!);
			if (p.ola >= 4 && !RASGOS[b.especie].jefe && azar(p) < Math.min(0.14, 0.03 + p.ola * 0.005) * (con(p, 'nobleza') ? 3 : 1)) ascenderElite(p, b);
		}
		p.relojNacer = Math.max(0.4, 1.1 - p.ola * 0.04);
	}
}

/** Avanza un tic de 1/60 s. Los eventos del tic quedan en p.eventos. */
export function paso(p: Partida, entradas: Entrada[]) {
	p.eventos = [];
	if (p.terminada) return;
	p.tiempo += DT;
	p.heroes.forEach((_, i) => actuar(p, i, entradas[i] ?? QUIETO));
	p.freno = Math.max(0, p.freno - DT);
	const dtHorda = p.freno > 0 ? DT * FRENO.ritmo : DT;
	moverBalas(p, dtHorda);
	for (const b of [...p.bichos]) if (b.vida > 0 && !p.terminada) moverBicho(p, b, dtHorda);
	chocar(p);
	moverMarcas(p, dtHorda);
	moverCampos(p);
	p.bichos = p.bichos.filter((b) => b.vida > 0);
	separar(p.bichos);
	moverBotin(p);
	for (const v of p.vetas) v.golpe = Math.max(0, v.golpe - DT);
	if (!p.terminada && p.lugar === 'noche') { clima(p); dirigirOlas(p); }
	else if (!p.terminada && p.lugar === 'arma') dirigirArma(p);
}

const TITULOS: Record<Oficio, string> = {
	espada: 'Filo de la noche', varita: 'Chispa con patas', lanza: 'Aguijón paciente', martillo: 'Terremoto con botas',
	dagas: 'Mil cortecitos', arco: 'Ojo que no parpadea', guadana: 'Cosecha de medianoche', punos: 'Manos que hablan', campana: 'Misa de gallo', fuego: 'Incendio andante', hielo: 'Invierno en persona',
	rayo: 'Tormenta de bolsillo', sombra: 'Amistad de la oscuridad', luz: 'Farol del pueblo',
	agua: 'Aguacero con nombre', viento: 'Ventolera', piedra: 'Montaña que camina', niebla: 'Quien no se deja ver',
	esquive: 'Sombra que no se toca', aguante: 'Muro de carne', recoleccion: 'Manos de monte', herreria: 'Quien le habla al hierro', sastreria: 'Puntada infinita', joyeria: 'Ojo de piedra fina'
};
/** «Te vuelves lo que practicas»: el oficio más alto da el título; un empate en la cima no define nada. */
export function titulo(h: Heroe): string {
	const orden = [...OFICIOS].sort((a, b) => fuerza(h, b) - fuerza(h, a));
	return h.practica[orden[0]] === h.practica[orden[1]] ? 'Caminante sin oficio' : TITULOS[orden[0]];
}
