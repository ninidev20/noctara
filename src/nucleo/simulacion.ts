// Reglas de Noctara, sin pantalla ni reloj propio: mismo estado + mismas entradas = mismo resultado.
// Sirve igual para uno o dos héroes; en línea, el anfitrión la corre y el amigo manda sus entradas.
import {
	APODOS, ARMAS, CADENA, ELEMENTOS, GOLPES, ESPECIES, EXTRAS, FORMAS, PERSONAJES, PIEZAS, RAREZAS, RASGOS, TIPOS_ARMA, ZONAS,
	esOlaDeJefe, zonaDe,
	type ClaseGolpe, type Elemento, type Especie, type Extra, type Golpe, type Hechizo, type Personaje, type Pieza, type TipoArma
} from './datos';

export const DT = 1 / 60;

export type Orden = { hueco: number; hechizo: Hechizo };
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
	/** Recoger el arma que está a los pies. */
	tomar: boolean;
	/** Cambio hecho en el grimorio. */
	orden: Orden | null;
}
export const QUIETO: Entrada = { mx: 0, my: 0, mira: null, atacar: false, esquivar: false, cargar: false, hechizo: -1, tomar: false, orden: null };

export type Oficio = TipoArma | Elemento | 'esquive' | 'aguante';
export const OFICIOS: Oficio[] = [...TIPOS_ARMA, ...(Object.keys(ELEMENTOS) as Elemento[]), 'esquive', 'aguante'];
export const nombreOficio = (o: Oficio) => (o in ARMAS ? ARMAS[o as TipoArma].nombre : o in ELEMENTOS ? ELEMENTOS[o as Elemento].nombre : o === 'esquive' ? 'Esquive' : 'Aguante');
export interface Practica { nivel: number; xp: number }

export interface Arma {
	tipo: TipoArma;
	nombre: string;
	rareza: number;
	/** Multiplicador de daño; crece con la ola en que cayó. */
	poder: number;
	ola: number;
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
	/** Los hinchados también revientan a los suyos. */
	aTodos: boolean;
}
export interface Botin {
	id: number;
	x: number; y: number;
	/** Cada héroe tiene su propio botín. */
	de: number;
	arma: Arma | null;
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
	nivel: number;
	xp: number;
	practica: Record<Oficio, Practica>;
	/** «???»: nivel más alto que este personaje alcanzó en otras vidas. Hasta ahí se aprende más rápido. */
	marcas: Partial<Record<Oficio, number>>;
}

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
	| { tipo: 'nivel'; h: number; oficio: Oficio; nivel: number; x: number; y: number }
	| { tipo: 'sube'; h: number; nivel: number; x: number; y: number }
	| { tipo: 'hechizo'; h: number; x: number; y: number; dir: number; hechizo: Hechizo }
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
	mayorGolpe: number;
	terminada: boolean;
	eventos: Evento[];
}

export const DURA_TAJO = 0.16;
/** Carga mínima para que salga el golpe fuerte, y carga completa. */
export const CARGA = { minima: 0.3, llena: 0.75 };
const FRENO = { dura: 0.55, ritmo: 0.22 };
export const ALCANCE_TOMAR = 24;
const ESQUIVE = { dura: 0.2, velocidad: 330, recarga: 0.85 };
const VELOCIDAD = 98;
const VEL_ARRANQUE = 330;
const RADIO_HEROE = 5;
const MAX_VIVOS = 80;
const LEJOS = 240;

// Se empieza pegando 12 para que el primer millón se sienta. Todo crece por multiplicación: el poder
// sale del arma que cayó; la práctica y el nivel lo empujan por encima de la vida de la horda.
const DANO_BASE = 12;
export const poderDeOla = (ola: number) => 1.56 ** (ola - 1);
export const porPractica = (nivel: number) => 1.14 ** (nivel - 1);
/** Lo que suma cada nivel a la vida y a todo el daño. Se sube derrotando bichos. */
export const porNivel = (nivel: number) => 1.04 ** (nivel - 1);
export const xpNivel = (nivel: number) => 2 + nivel * 3;
export const vidaBicho = (ola: number) => 20 * 1.88 ** (ola - 1);
export const danoBicho = (ola: number) => 6.8 * 1.43 ** (ola - 1);
export const recargaEsquive = (nivel: number) => ESQUIVE.recarga * Math.max(0.4, 0.95 ** (nivel - 1));
export const xpPara = (oficio: Oficio, nivel: number) =>
	oficio === 'esquive' ? 5 + nivel * 2 : oficio === 'aguante' ? Math.round(4 * 1.45 ** (nivel - 1)) : 14 + nivel * 7;
/** La vida sube con el aguante y, para que lo profundo sea jugable, también con la ola. */
export const vidaMaxima = (h: Pick<Heroe, 'personaje' | 'practica' | 'nivel'>, ola: number) =>
	Math.round(100 * PERSONAJES[h.personaje].vida * porNivel(h.nivel) * 1.16 ** (Math.max(1, ola) - 1) * 1.14 ** (h.practica.aguante.nivel - 1));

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

export function forjar(p: { azar: number }, ola: number, minima = 0): Arma {
	const tipo = elegir(p, TIPOS_ARMA);
	const rareza = Math.max(minima, RAREZAS.indexOf(porPeso(p, RAREZAS, (r) => r.peso)));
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
		nombre: `${c.nombre} ${c.plural ? apodo.replace(/^(\S+[ao])(?=$| )/, '$1s') : apodo}`,
		poder: poderDeOla(ola) * RAREZAS[rareza].factor * (0.92 + azar(p) * 0.2)
	};
}
export const armaInicial = (tipo: TipoArma): Arma => ({
	tipo, rareza: 0, ola: 1, extras: [], poder: 1,
	nombre: tipo === 'espada' ? 'Espadita Regalada' : tipo === 'dagas' ? 'Dagas Regaladas' : `${ARMAS[tipo].nombre} ${ARMAS[tipo].femenino ? 'Regalada' : 'Regalado'}`
});
const extra = (a: Arma, clase: Extra) => a.extras.find((e) => e.clase === clase)?.valor ?? 0;
export const cadenciaDe = (a: Arma) => ARMAS[a.tipo].cadencia / (1 + extra(a, 'prisa') / 100);
export const largoDe = (a: Arma) => 1 + extra(a, 'largo') / 100;
export const alcanceDe = (a: Arma) => ARMAS[a.tipo].alcance * largoDe(a);
/** Daño medio por golpe, el número que se enseña al comparar. */
export const danoDe = (a: Arma) => DANO_BASE * a.poder * ARMAS[a.tipo].dano * (1 + extra(a, 'filo') / 100);

function soltar(p: Partida, x: number, y: number, de: number, que: { arma?: Arma; pieza?: Pieza; cura?: boolean }) {
	const a = azar(p) * Math.PI * 2, d = azar(p) * 12;
	p.botin.push({
		id: p.siguienteId++, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, de,
		arma: que.arma ?? null, pieza: que.pieza ?? null, cura: que.cura ?? false, edad: 0
	});
	if (que.arma) p.eventos.push({ tipo: 'cae', x, y, rareza: que.arma.rareza, de });
	const armas = p.botin.filter((b) => b.arma && b.de === de);
	if (armas.length > 6) p.botin.splice(p.botin.indexOf(armas[0]), 1);
}
function piezaNueva(p: Partida, h: Heroe): Pieza | null {
	const pendientes = new Set(p.botin.filter((b) => b.pieza && p.heroes[b.de] === h).map((b) => b.pieza));
	const faltan = PIEZAS.filter((x) => !h.piezas.includes(x) && !pendientes.has(x));
	return faltan.length ? elegir(p, faltan) : null;
}
function soltarDe(p: Partida, b: Bicho) {
	const jefe = RASGOS[b.especie].jefe;
	const ultimo = !p.porNacer.length && !p.bichos.some((o) => o !== b && o.vida > 0);
	p.heroes.forEach((h, i) => {
		if (jefe || (ultimo && !p.cayoArma) || azar(p) < 0.03) {
			soltar(p, b.x, b.y, i, { arma: forjar(p, p.ola + (jefe ? 1 : 0), jefe ? 2 : 0) });
			if (i === p.heroes.length - 1) p.cayoArma = true;
		}
		if (jefe || (ultimo && p.ola % 2 === 1) || azar(p) < 0.012) {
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
		burlados: [], burlas: 0, impulso: 0, combo: 0, comboReloj: 0, carga: 0, remate: 0, arranque: 0, caido: false, socorro: 0, nivel: 1, xp: 0,
		practica: Object.fromEntries(OFICIOS.map((o) => [o, { nivel: 1, xp: 0 }])) as Heroe['practica'],
		marcas
	};
	h.vida = h.vidaMax = vidaMaxima(h, 1);
	return h;
}

export function nuevaPartida(semilla = 1, heroes: Heroe[] = [nuevoHeroe('humano')]): Partida {
	heroes.forEach((h, i) => (h.x = heroes.length > 1 ? (i ? 14 : -14) : 0));
	return {
		tiempo: 0, azar: semilla >>> 0 || 1, heroes,
		bichos: [], balas: [], marcas: [], botin: [], siguienteId: 1,
		ola: 0, porNacer: [], relojNacer: 0, descanso: 0.6, cayoArma: false, freno: 0,
		bajas: 0, jefes: 0, mayorGolpe: 0, terminada: false, eventos: []
	};
}

export function componerOla(p: { azar: number }, ola: number, heroes = 1): Especie[] {
	const jefe = esOlaDeJefe(ola);
	const total = Math.round(Math.min(110, 8 + ola * 3.5) * (jefe ? 0.5 : 1) * (heroes > 1 ? 1.5 : 1));
	const hay = ESPECIES.filter((e) => RASGOS[e].ola <= ola && !RASGOS[e].jefe);
	const lista: Especie[] = Array.from({ length: total }, () => porPeso(p, hay, (e) => RASGOS[e].comun));
	// La especie que se estrena siempre sale, y pronto, para conocerla.
	if (ola > 1) hay.filter((e) => RASGOS[e].ola === ola).forEach((e, k) => (lista[2 + k] = lista[5 + k] = e));
	if (jefe) lista.unshift(ZONAS[zonaDe(ola)].jefe);
	return lista;
}

function practicar(p: Partida, i: number, oficio: Oficio, xp: number) {
	const h = p.heroes[i];
	const pr = h.practica[oficio];
	// «???»: lo que este personaje ya supo en otra vida vuelve más rápido.
	pr.xp += xp * (pr.nivel < (h.marcas[oficio] ?? 0) ? 2.5 : 1);
	while (pr.xp >= xpPara(oficio, pr.nivel)) {
		pr.xp -= xpPara(oficio, pr.nivel);
		pr.nivel++;
		if (oficio === 'aguante') crecerVida(p, h);
		p.eventos.push({ tipo: 'nivel', h: i, oficio, nivel: pr.nivel, x: h.x, y: h.y });
	}
}
/** Derrotar bichos sube el nivel de todos los que siguen en pie. */
function experiencia(p: Partida, cuanta: number) {
	p.heroes.forEach((h, i) => {
		if (h.caido) return;
		h.xp += cuanta;
		while (h.xp >= xpNivel(h.nivel)) {
			h.xp -= xpNivel(h.nivel);
			h.nivel++;
			crecerVida(p, h);
			curar(p, h, h.vidaMax * 0.1);
			p.eventos.push({ tipo: 'sube', h: i, nivel: h.nivel, x: h.x, y: h.y });
		}
	});
}
function crecerVida(p: Partida, h: Heroe) {
	const antes = h.vidaMax;
	h.vidaMax = vidaMaxima(h, p.ola);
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
/** Hace brotar un bicho del suelo, cerca de un héroe o donde se diga. */
export function nacer(p: Partida, especie: Especie, donde = lugar(p)): Bicho {
	const r = RASGOS[especie];
	const vida = vidaBicho(p.ola) * r.vida * (p.heroes.length > 1 ? 1.35 : 1);
	const b: Bicho = {
		id: p.siguienteId++, especie, x: donde.x, y: donde.y, ex: 0, ey: 0, vida, vidaMax: vida,
		fase: 'nace', reloj: r.jefe ? 1.4 : 0.7, dir: 0, destello: 0, yaPego: false,
		espera: 1 + azar(p) * 1.5, lento: 0, aturdido: 0, ardor: 0, ardorDano: 0, turno: 0, lanzado: 0, lanzadoPor: -1, postura: 0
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
	if (g.esArma && fuerte < 2 && b.especie === 'escudero' && b.aturdido <= 0 && Math.abs(difAngulo(g.dir + Math.PI, b.dir)) < 1.1) {
		p.eventos.push({ tipo: 'bloqueo', x: b.x, y: b.y });
		// Al cuarto golpe se le vence el brazo.
		if (++b.turno >= 4) { b.turno = 0; b.aturdido = 1.6; }
		b.ex += (Math.cos(g.dir) * g.empuje) / r.peso / 2;
		b.ey += (Math.sin(g.dir) * g.empuje) / r.peso / 2;
		return false;
	}
	const critico = azar(p) < (g.critico ?? 0);
	const dano = Math.max(1, Math.round(g.dano * (0.88 + azar(p) * 0.24) * (critico ? 3 : 1)));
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
	if (b.vida <= 0) morir(p, b, h);
	return true;
}
function morir(p: Partida, b: Bicho, h: Heroe | null) {
	p.bajas++;
	p.eventos.push({ tipo: 'muerte', x: b.x, y: b.y, especie: b.especie });
	experiencia(p, RASGOS[b.especie].jefe ? 30 : Math.max(1, Math.round(RASGOS[b.especie].vida)));
	if (b.especie === 'hinchado') reventar(p, b, 0.45);
	if (RASGOS[b.especie].jefe) {
		p.jefes++;
		p.eventos.push({ tipo: 'jefeCae', especie: b.especie });
		// Sin su jefe, la horda de esa ola se deshace.
		p.porNacer = [];
		for (const o of p.bichos) if (o.vida > 0) { o.vida = 0; p.eventos.push({ tipo: 'muerte', x: o.x, y: o.y, especie: o.especie }); }
		p.balas = p.balas.filter((x) => x.de >= 0);
		p.marcas = p.marcas.filter((x) => x.de >= 0);
	}
	if (h) curar(p, h, (h.vidaMax * extra(h.arma, 'sangre')) / 100);
	soltarDe(p, b);
}
function reventar(p: Partida, b: Bicho, en: number) {
	p.marcas.push({ x: b.x, y: b.y, r: 40, reloj: en, total: en, dano: danoBicho(p.ola) * RASGOS.hinchado.dano, de: -1, hechizo: null, aTodos: true });
}

const criticoDe = (h: Heroe) => (0.1 + extra(h.arma, 'critico') / 100) * (h.personaje === 'nacaro' ? 2 : 1);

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
function dar(p: Partida, i: number, clase: ClaseGolpe, fuerza = 1) {
	const h = p.heroes[i];
	const a = h.arma, g = GOLPES[a.tipo][clase];
	h.cadencia = cadenciaDe(a) * g.demora;
	h.tajo = DURA_TAJO;
	h.mano = h.mano === 1 ? -1 : 1;
	if (g.arranque) h.arranque = g.arranque;
	p.eventos.push({ tipo: 'tajo', h: i, dir: h.mira, arma: a.tipo, golpe: clase, mano: h.mano, x: h.x, y: h.y });
	const eco = azar(p) < extra(a, 'eco') / 100 ? 2 : 1;
	const dano = DANO_BASE * a.poder * (1 + extra(a, 'filo') / 100) * g.dano * fuerza * porPractica(h.practica[a.tipo].nivel) * porNivel(h.nivel) * (h.impulso > 0 ? 2 : 1) * eco;
	const largo = largoDe(a);
	if (g.forma === 'bala') {
		const n = g.balas ?? 1;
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
	// Pegarle al aire no enseña nada; barrer un grupo enseña más, con tope.
	if (tocados) practicar(p, i, a.tipo, Math.min(tocados, a.tipo === 'martillo' ? 6 : 4) * (a.tipo === 'dagas' ? 0.6 : 1));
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

export const recargaHechizo = (h: Heroe, s: Hechizo) => FORMAS[s.f].recarga * (h.personaje === 'elfo' ? 0.65 : 1);

function tocarConHechizo(p: Partida, i: number, b: Bicho, s: Hechizo, dano: number, dir: number, salto = true) {
	const h = p.heroes[i];
	const r = RASGOS[b.especie];
	let d = dano;
	if (s.e === 'fuego') d *= 1.3;
	if (s.e === 'luz' && (r.jefe || b.especie === 'mole')) d *= 1.8;
	if (s.e === 'sombra') d *= 1 + (1 - b.vida / b.vidaMax);
	if (s.e === 'hielo') b.lento = 2.2;
	if (s.e === 'rayo' && !r.jefe && azar(p) < 0.4) b.aturdido = Math.max(b.aturdido, 0.8);
	if (s.x === 'quema') { b.ardor = 3; b.ardorDano = Math.max(b.ardorDano, d * 0.25); }
	golpear(p, i, b, { dano: d, dir, empuje: s.x === 'empuja' ? 420 : 60, critico: 0.08, e: s.e });
	if (s.x === 'drena') curar(p, h, h.vidaMax * 0.012);
	if (s.x === 'salta' && salto) {
		const cerca = p.bichos.filter((o) => o !== b && tocable(o)).map((o) => ({ o, d: Math.hypot(o.x - b.x, o.y - b.y) })).filter((x) => x.d < 65).sort((x, y) => x.d - y.d).slice(0, 2);
		for (const { o } of cerca) {
			p.eventos.push({ tipo: 'cadena', x: b.x, y: b.y, hx: o.x, hy: o.y, e: s.e });
			tocarConHechizo(p, i, o, s, dano * 0.55, Math.atan2(o.y - b.y, o.x - b.x), false);
		}
	}
}
export function danoHechizo(h: Heroe, s: Hechizo) {
	return DANO_BASE * h.arma.poder * ARMAS[h.arma.tipo].magia * FORMAS[s.f].dano * porPractica(h.practica[s.e].nivel) * porNivel(h.nivel);
}
function lanzar(p: Partida, i: number, hueco: number) {
	const h = p.heroes[i];
	const s = h.hechizos[hueco];
	if (!s || h.recargas[hueco] > 0) return;
	h.recargas[hueco] = recargaHechizo(h, s);
	const dano = danoHechizo(h, s);
	p.eventos.push({ tipo: 'hechizo', h: i, x: h.x, y: h.y, dir: h.mira, hechizo: s });
	if (s.f === 'proyectil') {
		p.balas.push({
			x: h.x, y: h.y, vx: Math.cos(h.mira) * 210, vy: Math.sin(h.mira) * 210, vida: 1.1, radio: 8,
			dano, de: i, perfora: 5, tocados: [], hechizo: s, flecha: false, golpe: null
		});
	} else if (s.f === 'cono') {
		let n = 0;
		for (const b of [...p.bichos]) {
			if (!tocable(b)) continue;
			const dir = Math.atan2(b.y - h.y, b.x - h.x), d = Math.hypot(b.x - h.x, b.y - h.y);
			if (d > 82 + RASGOS[b.especie].radio || (d > 14 && Math.abs(difAngulo(dir, h.mira)) > 0.6)) continue;
			tocarConHechizo(p, i, b, s, dano, dir);
			n++;
		}
		if (n) practicar(p, i, s.e, Math.min(n, 5) * 1.5);
	} else if (s.f === 'circulo') {
		p.marcas.push({ x: h.x, y: h.y, r: 62, reloj: 0.16, total: 0.16, dano, de: i, hechizo: s, aTodos: false });
	} else {
		// Cae donde hay gente: sobre el bicho más cercano a la puntería.
		let ax = h.x + Math.cos(h.mira) * 80, ay = h.y + Math.sin(h.mira) * 80, min = 75;
		const px = ax, py = ay;
		for (const b of p.bichos) {
			const d = Math.hypot(b.x - px, b.y - py);
			if (tocable(b) && d < min) { min = d; ax = b.x; ay = b.y; }
		}
		for (let k = 0; k < 8; k++) {
			const a = azar(p) * Math.PI * 2, d = Math.sqrt(azar(p)) * 52, reloj = 0.3 + k * 0.13;
			p.marcas.push({ x: ax + Math.cos(a) * d, y: ay + Math.sin(a) * d, r: 26, reloj, total: reloj, dano, de: i, hechizo: s, aTodos: false });
		}
	}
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
			practicar(p, i, 'esquive', 3);
		}
		return false;
	}
	if (h.invulnerable > 0) return false;
	const d = Math.round(dano);
	h.vida -= d;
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
	practicar(p, i, 'aguante', 1);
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
function marcar(p: Partida, b: Bicho, x: number, y: number, r: number, en: number, dano = 1) {
	p.marcas.push({ x, y, r, reloj: en, total: en, dano: danoBicho(p.ola) * RASGOS[b.especie].dano * dano, de: -1, hechizo: null, aTodos: false });
}

/** Repertorio de cada jefe: se repite en orden, así que se aprende. */
const REPERTORIO: Partial<Record<Especie, string[]>> = {
	rey: ['embestida', 'llamar', 'embestida', 'pisoton'],
	madre: ['embestida', 'embestida', 'abanico', 'salto'],
	farero: ['anillo', 'rayos', 'abanico', 'anillo']
};
function ataqueDeJefe(p: Partida, b: Bicho, h: Heroe) {
	const que = REPERTORIO[b.especie]![b.turno % 4];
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
	b.lento = Math.max(0, b.lento - dt);
	const ritmo = b.lento > 0 ? 0.5 : 1;
	b.reloj -= dt * ritmo;
	b.espera -= dt * ritmo;

	const andar = (a: number, v = 1) => { b.x += Math.cos(a) * r.velocidad * v * ritmo * dt; b.y += Math.sin(a) * r.velocidad * v * ritmo * dt; };
	// Apunta un poco por delante de quien corre: huir en línea recta no basta.
	const avisar = () => { b.fase = 'avisa'; b.reloj = r.aviso; b.dir = Math.atan2(dy + h.vy * 0.4, dx + h.vx * 0.4); };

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
					andar(d < 85 ? hacia + Math.PI : d > 135 ? hacia : hacia + (b.id % 2 ? 1.5 : -1.5), d < 85 ? 1 : 0.8);
					if (b.espera <= 0 && d < 170) avisar();
					return;
				case 'saltarin':
					andar(hacia);
					if (b.espera <= 0 && d < 130) avisar();
					return;
				case 'llamador':
					andar(d < 120 ? hacia + Math.PI : hacia + 1.4, d < 120 ? 1 : 0.5);
					if (b.espera <= 0) avisar();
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
					andar(hacia);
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
				b.reloj = b.especie === 'polilla' ? 0.5 : 0.22;
				b.yaPego = false;
			}
			return;
		case 'embiste': {
			const v = r.jefe ? 230 : 210;
			b.x += Math.cos(b.dir) * v * dt;
			b.y += Math.sin(b.dir) * v * dt;
			if (!b.yaPego) p.heroes.forEach((o, k) => {
				if (!b.yaPego && Math.hypot(o.x - b.x, o.y - b.y) < r.radio + RADIO_HEROE + 2 && alcanzar(p, k, danoBicho(p.ola) * r.dano, b.id)) b.yaPego = true;
			});
			if (b.reloj <= 0) {
				b.fase = 'descansa';
				b.reloj = 0.6;
				if (b.especie === 'polilla') b.espera = 1.8;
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
		for (const b of [...p.bichos]) {
			if (v.vida <= 0) break;
			if (!tocable(b) || v.tocados.includes(b.id)) continue;
			if (Math.hypot(b.x - v.x, b.y - 4 - v.y) > v.radio + RASGOS[b.especie].radio + 1) continue;
			v.tocados.push(b.id);
			if (v.hechizo) {
				tocarConHechizo(p, v.de, b, v.hechizo, v.dano, dir);
				practicar(p, v.de, v.hechizo.e, 1.5);
			} else if (golpear(p, v.de, b, { dano: v.dano, dir, empuje: GOLPES[v.flecha ? 'arco' : 'varita'][v.golpe ?? 'uno'].empuje, critico: criticoDe(h), esArma: true, impacto: GOLPES[v.flecha ? 'arco' : 'varita'][v.golpe ?? 'uno'].impacto })) {
				practicar(p, v.de, v.flecha ? 'arco' : 'varita', 1.3);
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
		if (m.de < 0) p.heroes.forEach((h, i) => { if (Math.hypot(h.x - m.x, h.y - m.y) < m.r + 3) alcanzar(p, i, m.dano, Math.round(m.x * 100)); });
		if (m.de < 0 && !m.aTodos) continue;
		let n = 0;
		for (const b of [...p.bichos]) {
			if (!tocable(b) || Math.hypot(b.x - m.x, b.y - m.y) > m.r + RASGOS[b.especie].radio) continue;
			const dir = Math.atan2(b.y - m.y, b.x - m.x);
			if (m.hechizo) tocarConHechizo(p, m.de, b, m.hechizo, m.dano, dir);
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
		if (b.arma) continue;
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
/** El arma suelta más cercana que este héroe puede recoger. */
export function armaCerca(p: Partida, i: number): Botin | null {
	const h = p.heroes[i];
	let mejor: Botin | null = null, min = ALCANCE_TOMAR;
	for (const b of p.botin) {
		if (!b.arma || b.de !== i) continue;
		const d = Math.hypot(b.x - h.x, b.y - h.y);
		if (d < min) { min = d; mejor = b; }
	}
	return mejor;
}
function tomar(p: Partida, i: number) {
	const b = armaCerca(p, i);
	if (!b?.arma) return;
	const h = p.heroes[i];
	const vieja = h.arma;
	h.arma = b.arma;
	b.arma = vieja;
	b.edad = 0;
	h.cadencia = 0;
	p.eventos.push({ tipo: 'arma', h: i, nombre: h.arma.nombre, rareza: h.arma.rareza });
}

export const puedeArmar = (h: Heroe, s: Hechizo) => h.piezas.includes(s.e) && h.piezas.includes(s.f) && h.piezas.includes(s.x);

/** Solo el movimiento: el amigo en línea lo repite en su pantalla para no sentir el retraso. */
export function moverHeroe(h: Heroe, e: Entrada) {
	const largo = Math.hypot(e.mx, e.my);
	const mx = largo > 1 ? e.mx / largo : e.mx, my = largo > 1 ? e.my / largo : e.my;
	if (h.arranque > 0) {
		h.vx = Math.cos(h.mira) * VEL_ARRANQUE;
		h.vy = Math.sin(h.mira) * VEL_ARRANQUE;
	} else if (h.esquive > 0) {
		h.vx = Math.cos(h.esquiveDir) * ESQUIVE.velocidad;
		h.vy = Math.sin(h.esquiveDir) * ESQUIVE.velocidad;
	} else {
		const v = VELOCIDAD * PERSONAJES[h.personaje].velocidad * (h.carga > 0 ? 0.45 : h.tajo > 0 && h.arma.tipo !== 'dagas' ? 0.6 : 1);
		h.vx += (mx * v - h.vx) * 0.35;
		h.vy += (my * v - h.vy) * 0.35;
	}
	h.x += h.vx * DT;
	h.y += h.vy * DT;
}

function actuar(p: Partida, i: number, e: Entrada) {
	const h = p.heroes[i];
	for (const k of ['cadencia', 'tajo', 'recargaEsquive', 'invulnerable', 'esquive', 'impulso', 'comboReloj', 'remate', 'arranque'] as const) h[k] = Math.max(0, h[k] - DT);
	h.recargas = h.recargas.map((x) => Math.max(0, x - DT));

	if (e.orden && e.orden.hueco >= 0 && e.orden.hueco < 4 && puedeArmar(h, e.orden.hechizo)) {
		h.hechizos[e.orden.hueco] = { ...e.orden.hechizo };
		// Cambiar no sirve para saltarse la recarga.
		h.recargas[e.orden.hueco] = Math.max(h.recargas[e.orden.hueco], 1);
	}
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
		h.esquive = ESQUIVE.dura;
		h.esquiveDir = largo > 0.2 ? Math.atan2(e.my, e.mx) : h.mira;
		h.recargaEsquive = recargaEsquive(h.practica.esquive.nivel);
		h.burlados = [];
		if (h.personaje === 'humano') h.impulso = 1.2;
		p.eventos.push({ tipo: 'esquive', x: h.x, y: h.y });
	}
	moverHeroe(h, e);
	if (e.tomar) tomar(p, i);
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
		p.descanso -= DT;
		if (p.descanso > 0) return;
		p.ola++;
		p.porNacer = componerOla(p, p.ola, p.heroes.length);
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
		for (let i = 0; i < 3 && p.porNacer.length; i++) nacer(p, p.porNacer.shift()!);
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
	p.bichos = p.bichos.filter((b) => b.vida > 0);
	separar(p.bichos);
	moverBotin(p);
	if (!p.terminada) dirigirOlas(p);
}

const TITULOS: Record<Oficio, string> = {
	espada: 'Filo de la noche', varita: 'Chispa con patas', lanza: 'Aguijón paciente', martillo: 'Terremoto con botas',
	dagas: 'Mil cortecitos', arco: 'Ojo que no parpadea', fuego: 'Incendio andante', hielo: 'Invierno en persona',
	rayo: 'Tormenta de bolsillo', sombra: 'Amistad de la oscuridad', luz: 'Farol del pueblo',
	esquive: 'Sombra que no se toca', aguante: 'Muro de carne'
};
/** «Te vuelves lo que practicas»: el oficio más alto da el título; un empate en la cima no define nada. */
export function titulo(h: Heroe): string {
	const orden = [...OFICIOS].sort((a, b) => h.practica[b].nivel - h.practica[a].nivel);
	return h.practica[orden[0]].nivel === h.practica[orden[1]].nivel ? 'Caminante sin oficio' : TITULOS[orden[0]];
}
