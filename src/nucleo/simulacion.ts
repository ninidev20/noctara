// Reglas de Noctara, sin pantalla ni reloj propio: mismo estado + mismas entradas = mismo resultado.
// Así se prueba sin navegador y más adelante puede correr igual para dos jugadores.

export const DT = 1 / 60;

export interface Entrada {
	/** Dirección de movimiento, de largo 0 a 1. */
	mx: number;
	my: number;
	/** Ángulo de puntería en radianes; null apunta al bicho más cercano. */
	mira: number | null;
	atacar: boolean;
	esquivar: boolean;
}

export type Oficio = 'espada' | 'esquive' | 'aguante';
export const OFICIOS: Oficio[] = ['espada', 'esquive', 'aguante'];
export interface Practica {
	nivel: number;
	xp: number;
}

export type Especie = 'murmullo' | 'zarpa' | 'mole';
interface Rasgos {
	vida: number;
	dano: number;
	velocidad: number;
	radio: number;
	peso: number;
	/** Segundos de aviso antes de embestir. */
	aviso: number;
}
export const RASGOS: Record<Especie, Rasgos> = {
	murmullo: { vida: 1, dano: 1, velocidad: 46, radio: 6, peso: 1, aviso: 0.45 },
	zarpa: { vida: 0.6, dano: 0.8, velocidad: 78, radio: 6, peso: 0.8, aviso: 0.32 },
	mole: { vida: 7, dano: 2.4, velocidad: 30, radio: 12, peso: 5, aviso: 0.75 }
};

export type Fase = 'nace' | 'camina' | 'avisa' | 'embiste' | 'descansa';
export interface Bicho {
	id: number;
	especie: Especie;
	x: number;
	y: number;
	ex: number;
	ey: number;
	vida: number;
	vidaMax: number;
	fase: Fase;
	reloj: number;
	/** Dirección de la embestida, fijada al avisar para que se pueda esquivar. */
	dir: number;
	destello: number;
	yaPego: boolean;
}

export interface Heroe {
	x: number;
	y: number;
	vx: number;
	vy: number;
	mira: number;
	vida: number;
	vidaMax: number;
	/** Tiempo que falta para poder dar otro tajo; el botón se puede dejar presionado. */
	cadencia: number;
	tajo: number;
	mano: 1 | -1;
	esquive: number;
	esquiveDir: number;
	recargaEsquive: number;
	invulnerable: number;
	/** Bichos ya esquivados en este esquive, para no contar dos veces. */
	burlados: number[];
	practica: Record<Oficio, Practica>;
}

export type Evento =
	| { tipo: 'tajo'; x: number; y: number; dir: number; alcance: number; mano: 1 | -1 }
	| { tipo: 'golpe'; x: number; y: number; dano: number; critico: boolean }
	| { tipo: 'muerte'; x: number; y: number; especie: Especie }
	| { tipo: 'herida'; x: number; y: number; dano: number }
	| { tipo: 'esquive'; x: number; y: number }
	| { tipo: 'burla'; x: number; y: number }
	| { tipo: 'nivel'; oficio: Oficio; nivel: number; x: number; y: number }
	| { tipo: 'ola'; ola: number }
	| { tipo: 'fin' };

export interface Partida {
	tiempo: number;
	azar: number;
	heroe: Heroe;
	bichos: Bicho[];
	siguienteId: number;
	ola: number;
	porNacer: Especie[];
	relojNacer: number;
	descanso: number;
	bajas: number;
	danoTotal: number;
	mayorGolpe: number;
	terminada: boolean;
	eventos: Evento[];
}

export const TAJO = { alcance: 34, medioArco: 1.15, cadencia: 0.3, dura: 0.16 };
export const ESQUIVE = { dura: 0.2, velocidad: 330, recarga: 0.85 };
const VELOCIDAD = 98;
const RADIO_HEROE = 5;
const MAX_VIVOS = 90;
const LEJOS = 240;

// Números grandes desde el primer golpe, y creciendo por multiplicación.
export const danoEspada = (nivel: number) => 1200 * 1.7 ** (nivel - 1);
export const vidaMaxima = (nivel: number) => 10000 * 1.3 ** (nivel - 1);
export const recargaEsquive = (nivel: number) => ESQUIVE.recarga * Math.max(0.4, 0.96 ** (nivel - 1));
export const vidaBicho = (ola: number) => 2000 * 1.75 ** (ola - 1);
export const danoBicho = (ola: number) => 1100 * 1.27 ** (ola - 1);
export const xpPara = (oficio: Oficio, nivel: number) =>
	oficio === 'espada' ? 14 + nivel * 7 : oficio === 'esquive' ? 5 + nivel * 2 : Math.round(4 * 1.45 ** (nivel - 1));

export function nuevaPartida(semilla = 1): Partida {
	return {
		tiempo: 0,
		azar: semilla >>> 0 || 1,
		heroe: {
			x: 0, y: 0, vx: 0, vy: 0, mira: 0,
			vida: vidaMaxima(1), vidaMax: vidaMaxima(1),
			cadencia: 0, tajo: 0, mano: 1,
			esquive: 0, esquiveDir: 0, recargaEsquive: 0, invulnerable: 0, burlados: [],
			practica: {
				espada: { nivel: 1, xp: 0 },
				esquive: { nivel: 1, xp: 0 },
				aguante: { nivel: 1, xp: 0 }
			}
		},
		bichos: [], siguienteId: 1,
		ola: 0, porNacer: [], relojNacer: 0, descanso: 0.6,
		bajas: 0, danoTotal: 0, mayorGolpe: 0,
		terminada: false, eventos: []
	};
}

/** mulberry32: azar repetible guardado en la propia partida. */
function azar(p: Partida): number {
	p.azar = (p.azar + 0x6d2b79f5) >>> 0;
	let t = p.azar;
	t = Math.imul(t ^ (t >>> 15), t | 1);
	t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const difAngulo = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function componerOla(ola: number): Especie[] {
	const lista: Especie[] = [];
	const total = Math.min(160, 8 + ola * 4);
	for (let i = 0; i < total; i++) lista.push(ola >= 2 && i % 4 === 3 ? 'zarpa' : 'murmullo');
	if (ola >= 3) for (let i = 0; i < Math.min(10, Math.floor(ola / 3)); i++) lista.splice((i + 1) * 5, 0, 'mole');
	return lista;
}

function practicar(p: Partida, oficio: Oficio, xp: number) {
	const h = p.heroe;
	const pr = h.practica[oficio];
	pr.xp += xp;
	while (pr.xp >= xpPara(oficio, pr.nivel)) {
		pr.xp -= xpPara(oficio, pr.nivel);
		pr.nivel++;
		if (oficio === 'aguante') {
			const antes = h.vidaMax;
			h.vidaMax = vidaMaxima(pr.nivel);
			// Solo media subida cura: si no, dejarse pegar sería invencible.
			h.vida += (h.vidaMax - antes) / 2;
		}
		p.eventos.push({ tipo: 'nivel', oficio, nivel: pr.nivel, x: h.x, y: h.y });
	}
}

function lugar(p: Partida) {
	const h = p.heroe;
	// Si el héroe va corriendo, brotan por delante; si no, por cualquier lado.
	const a = Math.hypot(h.vx, h.vy) > 60 ? Math.atan2(h.vy, h.vx) + (azar(p) - 0.5) * 2 : azar(p) * Math.PI * 2;
	const d = 95 + azar(p) * 85;
	return { x: p.heroe.x + Math.cos(a) * d, y: p.heroe.y + Math.sin(a) * d };
}

/** Hace brotar un bicho del suelo cerca del héroe. */
export function nacer(p: Partida, especie: Especie) {
	const { x, y } = lugar(p);
	const vida = vidaBicho(p.ola) * RASGOS[especie].vida;
	p.bichos.push({
		id: p.siguienteId++, especie,
		x, y,
		ex: 0, ey: 0, vida, vidaMax: vida,
		fase: 'nace', reloj: 0.7, dir: 0, destello: 0, yaPego: false
	});
}

function masCercano(p: Partida): Bicho | null {
	let mejor: Bicho | null = null;
	let min = Infinity;
	for (const b of p.bichos) {
		if (b.fase === 'nace') continue;
		const d = (b.x - p.heroe.x) ** 2 + (b.y - p.heroe.y) ** 2;
		if (d < min) { min = d; mejor = b; }
	}
	return mejor;
}

function darTajo(p: Partida) {
	const h = p.heroe;
	h.cadencia = TAJO.cadencia;
	h.tajo = TAJO.dura;
	h.mano = h.mano === 1 ? -1 : 1;
	p.eventos.push({ tipo: 'tajo', x: h.x, y: h.y, dir: h.mira, alcance: TAJO.alcance, mano: h.mano });
	const base = danoEspada(h.practica.espada.nivel);
	let tocados = 0;
	for (const b of p.bichos) {
		if (b.fase === 'nace') continue;
		const r = RASGOS[b.especie];
		const dx = b.x - h.x, dy = b.y - h.y, d = Math.hypot(dx, dy);
		if (d > TAJO.alcance + r.radio) continue;
		const dir = Math.atan2(dy, dx);
		// Pegado al héroe siempre toca: a esa distancia el ángulo ya no dice nada.
		if (d > 10 && Math.abs(difAngulo(dir, h.mira)) > TAJO.medioArco) continue;
		const critico = azar(p) < 0.12;
		const dano = Math.round(base * (0.85 + azar(p) * 0.3) * (critico ? 3 : 1));
		b.vida -= dano;
		b.destello = 0.1;
		b.ex += (Math.cos(dir) * (critico ? 260 : 170)) / r.peso;
		b.ey += (Math.sin(dir) * (critico ? 260 : 170)) / r.peso;
		tocados++;
		p.danoTotal += dano;
		p.mayorGolpe = Math.max(p.mayorGolpe, dano);
		p.eventos.push({ tipo: 'golpe', x: b.x, y: b.y, dano, critico });
		if (b.vida <= 0) {
			p.bajas++;
			p.eventos.push({ tipo: 'muerte', x: b.x, y: b.y, especie: b.especie });
		}
	}
	p.bichos = p.bichos.filter((b) => b.vida > 0);
	// Pegarle al aire no enseña nada; barrer un grupo enseña más, con tope.
	if (tocados) practicar(p, 'espada', Math.min(tocados, 4));
}

function herir(p: Partida, dano: number) {
	const h = p.heroe;
	const d = Math.round(dano);
	h.vida -= d;
	h.invulnerable = 0.55;
	p.eventos.push({ tipo: 'herida', x: h.x, y: h.y, dano: d });
	if (h.vida <= 0) {
		h.vida = 0;
		p.terminada = true;
		p.eventos.push({ tipo: 'fin' });
		return;
	}
	practicar(p, 'aguante', 1);
}

function moverBicho(p: Partida, b: Bicho) {
	const h = p.heroe;
	const r = RASGOS[b.especie];
	const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy) || 1;
	b.reloj -= DT;
	b.destello = Math.max(0, b.destello - DT);
	b.x += b.ex * DT;
	b.y += b.ey * DT;
	b.ex *= 0.86;
	b.ey *= 0.86;
	switch (b.fase) {
		case 'nace':
			if (b.reloj <= 0) b.fase = 'camina';
			return;
		case 'camina':
			// Correr siempre hacia un lado no deja atrás a la horda: se hunde y brota cerca.
			if (d > LEJOS) {
				Object.assign(b, lugar(p), { fase: 'nace', reloj: 0.7, ex: 0, ey: 0 });
				return;
			}
			b.x += (dx / d) * r.velocidad * DT;
			b.y += (dy / d) * r.velocidad * DT;
			if (d < 30 + r.radio) {
				b.fase = 'avisa';
				b.reloj = r.aviso;
				b.dir = Math.atan2(dy, dx);
			}
			return;
		case 'avisa':
			if (b.reloj <= 0) {
				b.fase = 'embiste';
				b.reloj = 0.22;
				b.yaPego = false;
			}
			return;
		case 'embiste': {
			b.x += Math.cos(b.dir) * 210 * DT;
			b.y += Math.sin(b.dir) * 210 * DT;
			if (!b.yaPego && d < r.radio + RADIO_HEROE + 2) {
				if (h.esquive > 0) {
					if (!h.burlados.includes(b.id)) {
						h.burlados.push(b.id);
						p.eventos.push({ tipo: 'burla', x: h.x, y: h.y });
						practicar(p, 'esquive', 3);
					}
				} else if (h.invulnerable <= 0) {
					b.yaPego = true;
					herir(p, danoBicho(p.ola) * r.dano);
				}
			}
			if (b.reloj <= 0) {
				b.fase = 'descansa';
				b.reloj = 0.6;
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
		for (let j = i + 1; j < bichos.length; j++) {
			const b = bichos[j];
			const min = RASGOS[a.especie].radio + RASGOS[b.especie].radio + 3;
			const dx = b.x - a.x, dy = b.y - a.y;
			if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
			const d = Math.hypot(dx, dy) || 0.01;
			if (d >= min) continue;
			const pa = RASGOS[a.especie].peso, pb = RASGOS[b.especie].peso;
			const f = ((min - d) * 0.3) / (d * (pa + pb));
			a.x -= dx * f * pb; a.y -= dy * f * pb;
			b.x += dx * f * pa; b.y += dy * f * pa;
		}
	}
}

/** Avanza un tic de 1/60 s. Los eventos del tic quedan en p.eventos. */
export function paso(p: Partida, e: Entrada) {
	p.eventos = [];
	if (p.terminada) return;
	p.tiempo += DT;
	const h = p.heroe;

	for (const k of ['cadencia', 'tajo', 'recargaEsquive', 'invulnerable', 'esquive'] as const) h[k] = Math.max(0, h[k] - DT);

	const largo = Math.hypot(e.mx, e.my);
	const mx = largo > 1 ? e.mx / largo : e.mx, my = largo > 1 ? e.my / largo : e.my;

	if (e.mira !== null) h.mira = e.mira;
	else {
		const c = e.atacar ? masCercano(p) : null;
		if (c && Math.hypot(c.x - h.x, c.y - h.y) < 80) h.mira = Math.atan2(c.y - h.y, c.x - h.x);
		else if (largo > 0.2) h.mira = Math.atan2(my, mx);
	}

	if (e.esquivar && h.recargaEsquive <= 0) {
		h.esquive = ESQUIVE.dura;
		h.esquiveDir = largo > 0.2 ? Math.atan2(my, mx) : h.mira;
		h.recargaEsquive = recargaEsquive(h.practica.esquive.nivel);
		h.burlados = [];
		p.eventos.push({ tipo: 'esquive', x: h.x, y: h.y });
	}
	if (h.esquive > 0) {
		h.vx = Math.cos(h.esquiveDir) * ESQUIVE.velocidad;
		h.vy = Math.sin(h.esquiveDir) * ESQUIVE.velocidad;
	} else {
		const v = VELOCIDAD * (h.tajo > 0 ? 0.6 : 1);
		h.vx += (mx * v - h.vx) * 0.35;
		h.vy += (my * v - h.vy) * 0.35;
	}
	h.x += h.vx * DT;
	h.y += h.vy * DT;

	if (e.atacar && h.cadencia <= 0 && h.esquive <= 0) darTajo(p);

	if (p.porNacer.length === 0 && p.bichos.length === 0) {
		p.descanso -= DT;
		if (p.descanso <= 0) {
			p.ola++;
			p.porNacer = componerOla(p.ola);
			p.relojNacer = 0;
			p.descanso = 2;
			if (p.ola > 1) h.vida = Math.min(h.vidaMax, h.vida + h.vidaMax * 0.3);
			p.eventos.push({ tipo: 'ola', ola: p.ola });
		}
	} else if (p.porNacer.length && p.bichos.length < MAX_VIVOS) {
		p.relojNacer -= DT;
		if (p.relojNacer <= 0) {
			for (let i = 0; i < 3 && p.porNacer.length; i++) nacer(p, p.porNacer.shift()!);
			p.relojNacer = Math.max(0.35, 1.1 - p.ola * 0.05);
		}
	}

	for (const b of p.bichos) {
		moverBicho(p, b);
		if (p.terminada) return;
	}
	separar(p.bichos);
}

const TITULOS: Record<Oficio, string> = {
	espada: 'Filo de la noche',
	esquive: 'Sombra que no se toca',
	aguante: 'Muro de carne'
};
/** «Te vuelves lo que practicas»: el oficio más alto da el título; un empate en la cima no define nada. */
export function titulo(h: Heroe): string {
	const orden = [...OFICIOS].sort((a, b) => h.practica[b].nivel - h.practica[a].nivel);
	const [uno, dos] = orden.map((o) => h.practica[o].nivel);
	return uno === dos ? 'Caminante sin oficio' : TITULOS[orden[0]];
}
