import { describe, expect, test } from 'bun:test';
import { alDia } from '../src/juego/guardado';
import { bot } from '../src/nucleo/bot';
import { NOMBRES_PERSONAJE, PIEZAS, RASGOS, TIPOS_ARMA, type Especie, type Efecto, type Elemento, type Forma } from '../src/nucleo/datos';
import { corto } from '../src/nucleo/numeros';
import {
	armaInicial, componerOla, DT, forjar, nacer, nuevaPartida, nuevoHeroe, paso, QUIETO, titulo, vidaMaxima,
	type Bicho, type Entrada, type Evento, type Partida
} from '../src/nucleo/simulacion';

function correr(p: Partida, segundos: number, decidir: (p: Partida, i: number) => Entrada) {
	const eventos: Evento[] = [];
	for (let i = 0; i < segundos / DT && !p.terminada; i++) {
		paso(p, p.heroes.map((_, k) => decidir(p, k)));
		eventos.push(...p.eventos);
	}
	return eventos;
}
/** Partida sin olas, con un solo bicho ya despierto. */
function duelo(especie: Especie, x: number, y = 0, cambios: Partial<Bicho> = {}) {
	const p = nuevaPartida(1);
	p.ola = 1;
	const b = nacer(p, especie, { x, y });
	Object.assign(b, { fase: 'descansa', reloj: 99, espera: 99 }, cambios);
	return { p, b, h: p.heroes[0] };
}

describe('héroe', () => {
	test('sin tocar el botón no hay ataque', () => {
		expect(correr(nuevaPartida(3), 15, () => QUIETO).some((e) => e.tipo === 'tajo')).toBe(false);
	});
	test('el botón de ataque se puede dejar presionado', () => {
		const ev = correr(nuevaPartida(3), 3, () => ({ ...QUIETO, atacar: true }));
		expect(ev.filter((e) => e.tipo === 'tajo').length).toBeGreaterThanOrEqual(9);
	});
	test('quedarse quieto termina la partida, pero antes entrena el aguante', () => {
		const p = nuevaPartida(3);
		correr(p, 200, () => QUIETO);
		expect(p.terminada).toBe(true);
		expect(p.heroes[0].practica.espada.nivel).toBe(1);
		expect(titulo(p.heroes[0])).toBe('Muro de carne');
	});
	test('huir en línea recta no sale gratis', () => {
		const ev = correr(nuevaPartida(5), 60, () => ({ ...QUIETO, mx: 1 }));
		expect(ev.some((e) => e.tipo === 'herida')).toBe(true);
	});
	test('esquivar atraviesa la embestida sin daño y entrena', () => {
		const { p, h } = duelo('murmullo', 14, 0, { fase: 'embiste', reloj: 0.2, dir: Math.PI });
		const vida = h.vida;
		for (let i = 0; i < 10; i++) paso(p, [{ ...QUIETO, mx: 1, esquivar: true }]);
		expect(h.vida).toBe(vida);
		expect(h.practica.esquive.xp).toBe(3);
	});
	test('«???»: lo que ya se supo en otra vida vuelve más rápido', () => {
		const xp = (marcas: object) => {
			const p = nuevaPartida(1, [nuevoHeroe('humano', marcas)]);
			p.ola = 1;
			Object.assign(nacer(p, 'mole', { x: 25, y: 0 }), { fase: 'descansa', reloj: 99 });
			paso(p, [{ ...QUIETO, mira: 0, atacar: true }]);
			return p.heroes[0].practica.espada.xp;
		};
		expect(xp({ espada: 5 })).toBe(xp({}) * 2.5);
	});
});

describe('armas', () => {
	for (const tipo of TIPOS_ARMA) test(`${tipo}: pega a lo que apunta y no a la espalda`, () => {
		for (const [mira, toca] of [[0, true], [Math.PI, false]] as const) {
			const { p, b, h } = duelo('mole', 34);
			h.arma = armaInicial(tipo);
			for (let i = 0; i < 25; i++) paso(p, [{ ...QUIETO, mira, atacar: true }]);
			expect(b.vida < b.vidaMax).toBe(toca);
		}
	});
	test('recoger un arma cambia la tuya y deja la vieja en el suelo', () => {
		const { p, h } = duelo('mole', 200);
		const nueva = forjar(p, 5);
		p.botin.push({ id: 9, x: 5, y: 0, de: 0, arma: nueva, pieza: null, cura: false, edad: 1 });
		paso(p, [{ ...QUIETO, tomar: true }]);
		expect(h.arma).toBe(nueva);
		expect(p.botin[0].arma?.nombre).toBe('Espadita Regalada');
	});
	test('cada ola deja al menos un arma', () => {
		const p = nuevaPartida(4);
		let armas = 0, olas = 0;
		for (const e of correr(p, 90, bot)) {
			if (e.tipo === 'cae') armas++;
			if (e.tipo === 'ola') { if (olas) expect(armas).toBeGreaterThan(0); olas++; armas = 0; }
		}
		expect(olas).toBeGreaterThan(2);
	});
});

describe('golpes', () => {
	const dano = (b: Bicho) => b.vidaMax - b.vida;
	test('dejar el botón presionado encadena uno, dos y tres', () => {
		const ev = correr(nuevaPartida(3), 2, () => ({ ...QUIETO, atacar: true }));
		expect(ev.flatMap((e) => (e.tipo === 'tajo' ? [e.golpe] : [])).slice(0, 4)).toEqual(['uno', 'dos', 'tres', 'uno']);
	});
	for (const tipo of TIPOS_ARMA) test(`${tipo}: el cargado sale al soltar y pega más que el básico`, () => {
		const probar = (cargado: boolean) => {
			const { p, b, h } = duelo('mole', 26);
			h.arma = armaInicial(tipo);
			b.vida = b.vidaMax = 1e9;
			const ev: Evento[] = [];
			for (let i = 0; i < 75; i++) { paso(p, [{ ...QUIETO, mira: 0, cargar: cargado && i < 50, atacar: !cargado && i === 0 }]); ev.push(...p.eventos); if (cargado && i === 49) expect(dano(b)).toBe(0); }
			return { b, ev };
		};
		const c = probar(true);
		expect(c.ev.filter((e) => e.tipo === 'tajo').map((e) => e.golpe)).toEqual(['carga']);
		expect(dano(c.b)).toBeGreaterThan(dano(probar(false).b) * 1.5);
	});
	test('soltar antes de tiempo no gasta nada', () => {
		const p = duelo('mole', 26).p;
		const ev: Evento[] = [];
		for (let i = 0; i < 30; i++) { paso(p, [{ ...QUIETO, mira: 0, cargar: i < 8 }]); ev.push(...p.eventos); }
		expect(ev.some((e) => e.tipo === 'tajo')).toBe(false);
	});
	test('el esquive perfecto frena a la horda y el siguiente golpe es un remate', () => {
		const { p } = duelo('murmullo', 14, 0, { fase: 'embiste', reloj: 0.2, dir: Math.PI });
		const lejos = Object.assign(nacer(p, 'murmullo', { x: -150, y: 0 }), { fase: 'camina' as const, reloj: 0 });
		paso(p, [{ ...QUIETO, mx: 1, esquivar: true }]);
		for (let i = 0; i < 4 && !p.freno; i++) paso(p, [{ ...QUIETO, mx: 1 }]);
		expect(p.freno).toBeGreaterThan(0);
		const x = lejos.x;
		paso(p, [QUIETO]);
		expect(Math.abs(lejos.x - x)).toBeLessThan(0.3);
		const ev: Evento[] = [];
		for (let i = 0; i < 20; i++) { paso(p, [{ ...QUIETO, atacar: true }]); ev.push(...p.eventos); }
		expect(ev.find((e) => e.tipo === 'tajo')).toMatchObject({ golpe: 'remate' });
	});
	test('quien sale volando lastima al que tiene detrás', () => {
		const { p, h } = duelo('murmullo', 24);
		p.bichos[0].vida = p.bichos[0].vidaMax = 1e9;
		const b = Object.assign(nacer(p, 'murmullo', { x: 52, y: 0 }), { fase: 'descansa' as const, reloj: 99 });
		h.combo = 2;
		h.comboReloj = 1;
		const ev: Evento[] = [];
		for (let i = 0; i < 15; i++) { paso(p, [{ ...QUIETO, mira: 0, atacar: i === 0 }]); ev.push(...p.eventos); }
		expect(ev.some((e) => e.tipo === 'choque')).toBe(true);
		expect(b.vida).toBeLessThan(b.vidaMax);
	});
	test('a un jefe se le rompe la postura con golpes fuertes', () => {
		const { p, b } = duelo('rey', 30);
		b.vida = b.vidaMax = 1e12;
		const ev: Evento[] = [];
		for (let i = 0; i < 600; i++) { paso(p, [{ ...QUIETO, mira: Math.atan2(b.y - p.heroes[0].y, b.x - p.heroes[0].x), cargar: i % 70 < 50 }]); ev.push(...p.eventos); }
		expect(ev.some((e) => e.tipo === 'quiebre')).toBe(true);
	});
	test('una partida guardada en la 0.8 se puede seguir', () => {
		const p = nuevaPartida(5);
		correr(p, 20, bot);
		const vieja = JSON.parse(JSON.stringify(p));
		delete vieja.freno;
		for (const h of vieja.heroes) for (const k of ['combo', 'comboReloj', 'carga', 'remate', 'arranque']) delete h[k];
		for (const b of vieja.bichos) for (const k of ['lanzado', 'lanzadoPor', 'postura']) delete b[k];
		const q = alDia(vieja);
		correr(q, 20, bot);
		expect(Number.isFinite(q.heroes[0].x) && Number.isFinite(q.heroes[0].vida) && Number.isFinite(q.freno)).toBe(true);
	});
});

describe('hechizos', () => {
	const es: Elemento[] = ['fuego', 'hielo', 'rayo', 'sombra', 'luz'], fs: Forma[] = ['proyectil', 'cono', 'circulo', 'lluvia'], xs: Efecto[] = ['quema', 'empuja', 'salta', 'drena'];
	test('las 80 combinaciones hacen daño', () => {
		for (const e of es) for (const f of fs) for (const x of xs) {
			const { p, h } = duelo('mole', 45);
			p.descanso = 99;
			for (const y of [-30, 30]) Object.assign(nacer(p, 'mole', { x: 60, y }), { fase: 'descansa', reloj: 99 });
			h.hechizos[0] = { e, f, x };
			paso(p, [{ ...QUIETO, mira: 0, hechizo: 0 }]);
			for (let i = 0; i < 110; i++) paso(p, [{ ...QUIETO, mira: 0 }]);
			if (!p.bichos.some((b) => b.vida < b.vidaMax) && p.bichos.length === 3) throw new Error(`${e} ${f} ${x} no hizo nada`);
		}
	});
	test('no se arma un hechizo con piezas que no tienes', () => {
		const { p, h } = duelo('mole', 200);
		paso(p, [{ ...QUIETO, orden: { hueco: 1, hechizo: { e: 'rayo', f: 'cono', x: 'quema' } } }]);
		expect(h.hechizos[1]).toBeNull();
		h.piezas.push('rayo');
		paso(p, [{ ...QUIETO, orden: { hueco: 1, hechizo: { e: 'rayo', f: 'cono', x: 'quema' } } }]);
		expect(h.hechizos[1]).toEqual({ e: 'rayo', f: 'cono', x: 'quema' });
	});
});

describe('horda', () => {
	test('el escudo para el golpe de frente y no el de espaldas', () => {
		for (const [dir, pasa] of [[Math.PI, false], [0, true]] as const) {
			const { p, b } = duelo('escudero', 25, 0, { dir });
			paso(p, [{ ...QUIETO, mira: 0, atacar: true }]);
			expect(b.vida < b.vidaMax).toBe(pasa);
		}
	});
	test('cada especie ataca a su manera', () => {
		const prueba = (especie: Especie, x: number) => {
			const { p } = duelo(especie, x, 0, { fase: 'camina', espera: 0, reloj: 0 });
			let balas = false, marcas = false, max = 0;
			for (let i = 0; i < 130; i++) { paso(p, [QUIETO]); balas ||= p.balas.length > 0; marcas ||= p.eventos.some((e) => e.tipo === 'estallido'); max = Math.max(max, p.bichos.length); }
			return { balas, marcas, max };
		};
		expect(prueba('escupidor', 110).balas).toBe(true);
		expect(prueba('saltarin', 90).marcas).toBe(true);
		expect(prueba('hinchado', 30).marcas).toBe(true);
		expect(prueba('llamador', 130).max).toBe(4);
	});
	test('las especies nuevas se estrenan en su ola, y hay jefe cada cinco', () => {
		const p = { azar: 5 };
		for (const [e, r] of Object.entries(RASGOS)) if (r.ola < 99 && r.ola > 1 && r.ola % 5) expect(componerOla(p, r.ola)).toContain(e as Especie);
		expect([5, 10, 15, 20].map((o) => componerOla(p, o)[0])).toEqual(['rey', 'madre', 'farero', 'rey']);
	});
});

describe('dos héroes', () => {
	const pareja = () => nuevaPartida(8, [nuevoHeroe('humano'), nuevoHeroe('elfo')]);
	test('uno caído no termina la partida y el otro lo levanta', () => {
		const p = pareja();
		p.ola = 1;
		p.descanso = 99;
		Object.assign(p.heroes[1], { caido: true, vida: 0, x: 0 });
		correr(p, 3, () => QUIETO);
		expect(p.terminada).toBe(false);
		expect(p.heroes[1].caido).toBe(false);
	});
	test('el botín de uno no se lo lleva el otro', () => {
		const p = pareja();
		p.botin.push({ id: 9, x: p.heroes[0].x, y: 0, de: 1, arma: forjar(p, 3), pieza: null, cura: false, edad: 1 });
		paso(p, [{ ...QUIETO, tomar: true }, QUIETO]);
		expect(p.heroes[0].arma.nombre).toBe('Espadita Regalada');
	});
});

test('misma semilla y mismas entradas dan la misma partida', () => {
	const a = nuevaPartida(42), b = nuevaPartida(42);
	correr(a, 60, bot);
	correr(b, 60, bot);
	expect(a).toEqual(b);
});
test('se empieza pegando poquito y con cien de vida', () => {
	const { p, h } = duelo('mole', 25);
	paso(p, [{ ...QUIETO, mira: 0, atacar: true }]);
	const g = p.eventos.find((e) => e.tipo === 'golpe');
	expect(g?.tipo === 'golpe' && g.dano / (g.critico ? 3 : 1)).toBeLessThan(25);
	expect(h.vidaMax).toBe(100);
});
test('derrotar bichos da experiencia, sube de nivel y hace más fuerte', () => {
	const p = nuevaPartida(3), h = p.heroes[0];
	const ev = correr(p, 40, bot);
	expect(ev.some((e) => e.tipo === 'sube')).toBe(true);
	expect(h.nivel).toBeGreaterThan(1);
	expect(vidaMaxima({ ...h, nivel: h.nivel + 5 }, 1)).toBeGreaterThan(vidaMaxima(h, 1));
});
test('una partida guardada con los números viejos se pasa a la escala nueva', () => {
	const p = nuevaPartida(3), h = p.heroes[0] as Partial<typeof p.heroes[0]>;
	h.vida = 5000; h.vidaMax = 10000; delete h.nivel; delete h.xp;
	const q = alDia(p);
	expect([q.heroes[0].vida, q.heroes[0].vidaMax, q.heroes[0].nivel]).toEqual([50, 100, 1]);
	expect(alDia(q)).toEqual(q);
});
test('los números se leen cortos', () => {
	expect([950, 1000, 12345, 999999, 4.2e9].map(corto)).toEqual(['950', '1.00K', '12.3K', '1.00M', '4.20B']);
});
test('balance: con cualquier personaje se pasa del primer jefe y ninguna partida es eterna', () => {
	for (const personaje of NOMBRES_PERSONAJE) {
		const ps = [1, 2, 3, 4, 5, 6, 7].map((s) => { const p = nuevaPartida(s, [nuevoHeroe(personaje)]); correr(p, 2400, bot); return p; });
		console.log(personaje, ps.map((p) => `ola ${p.ola} ${Math.round(p.tiempo / 6) / 10}min ${corto(p.mayorGolpe)} ${p.heroes[0].arma.tipo}+${p.heroes[0].piezas.length}`).join(' | '));
		expect(ps.map((p) => p.ola).sort((a, b) => a - b)[3]).toBeGreaterThanOrEqual(6);
		expect(ps.filter((p) => !p.terminada).length).toBeLessThanOrEqual(1);
	}
	expect(PIEZAS.length).toBe(13);
}, 300000);
