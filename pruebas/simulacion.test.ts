import { describe, expect, test } from 'bun:test';
import { alDia, retoDe } from '../src/juego/guardado';
import { bot } from '../src/nucleo/bot';
import { EFECTOS, FORMAS, jefeDe, REACCIONES, UNICAS, type Unica, type Hechizo, NOMBRES_PERSONAJE, PIEZAS, RASGOS, TIPOS_ARMA, type Material, type Especie, type Efecto, type Elemento, type Forma } from '../src/nucleo/datos';
import { corto } from '../src/nucleo/numeros';
import {
	armaInicial, componerOla, DT, forjar, nacer, nuevaPartida, nuevoHeroe, paso, QUIETO, titulo, ayudaDe, danoHechizo, fuerzaDe, numeroDon, obedecer, conjuntoDe, formaHeroe, vidaMaxima, recargaHechizo, OFICIOS, puntosDe, salidas, type Heroe,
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
		expect(p.heroes[0].practica.espada).toBe(0);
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
		expect(h.practica.esquive).toBe(1);
	});
	test('no hay niveles: cada golpe que pega suma un punto a esa arma', () => {
		const { p, h } = duelo('mole', 25);
		paso(p, [{ ...QUIETO, mira: 0, atacar: true }]);
		expect(h.practica.espada).toBe(1);
	});
	test('«???»: el ejemplo del cuento, con marcas 10, 8, 12, 4 y 2', () => {
		const m = { espada: [10, 8, 12, 4, 2] };
		expect([0, 2, 4, 8, 10, 12].map((n) => ayudaDe(m, 'espada', n))).toEqual([6, 5, 4, 3, 2, 1]);
		expect(numeroDon({ espada: [10, 12], aguante: [4] })).toBe(16);
	});
});

describe('armas', () => {
	for (const tipo of TIPOS_ARMA) test(`${tipo}: pega a lo que apunta y no a la espalda`, () => {
		for (const [mira, toca] of [[0, true], [Math.PI, tipo === 'campana']] as const) {
			// La campana suena a la redonda.
			const { p, b, h } = duelo('mole', 34);
			h.arma = armaInicial(tipo);
			for (let i = 0; i < 25; i++) paso(p, [{ ...QUIETO, mira, atacar: true }]);
			expect(b.vida < b.vidaMax).toBe(toca);
		}
	});
	test('recoger un arma cambia la tuya y deja la vieja en el suelo', () => {
		const { p, h } = duelo('mole', 200);
		const nueva = forjar(p, 5);
		p.botin.push({ id: 9, x: 5, y: 0, de: 0, arma: nueva, prenda: null, pieza: null, cura: false, edad: 1 });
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
		for (const [e, r] of Object.entries(RASGOS)) if (r.ola < 99 && r.ola > 1 && r.ola % 5 && r.zona === undefined) expect(componerOla(p, r.ola)).toContain(e as Especie);
		expect([5, 10, 15, 20].map((o) => componerOla(p, o)[0])).toEqual(['rey', 'madre', 'farero', 'reina']);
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
		p.botin.push({ id: 9, x: p.heroes[0].x, y: 0, de: 1, arma: forjar(p, 3), prenda: null, pieza: null, cura: false, edad: 1 });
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
test('se empieza pegando poquito y con casi cien de vida', () => {
	const { p, h } = duelo('mole', 25);
	paso(p, [{ ...QUIETO, mira: 0, atacar: true }]);
	const g = p.eventos.find((e) => e.tipo === 'golpe');
	expect(g?.tipo === 'golpe' && g.dano / (g.critico ? 3 : 1)).toBeLessThan(25);
	expect(h.vidaMax).toBe(95);
});
test('puntos y fuerza se convierten de ida y vuelta', () => {
	for (const o of OFICIOS) for (const f of [1, 2, 5, 12]) expect(fuerzaDe(o, puntosDe(o, f))).toBeCloseTo(f, 0);
});
test('una partida de una versión vieja se pone al día', () => {
	const p = nuevaPartida(3) as any, h = p.heroes[0];
	for (const k of ['lugar', 'portal', 'vetas', 'olaMax', 'suelo', 'tienda']) delete p[k];
	for (const k of ['equipo', 'materiales', 'oro']) delete h[k];
	h.practica = Object.fromEntries(['espada', 'aguante'].map((o) => [o, { nivel: 3, xp: 0 }]));
	h.marcas = { espada: 4 }; h.vida = 5000; h.vidaMax = 10000;
	const q = alDia(p), y = q.heroes[0];
	expect([q.lugar, y.practica.espada, y.practica.fuego, y.vida / y.vidaMax]).toEqual(['noche', puntosDe('espada', 3), 0, 0.5]);
	expect(y.marcas.espada).toEqual([puntosDe('espada', 4)]);
	expect(y.vidaMax).toBeLessThan(200);
	expect(alDia(q)).toEqual(q);
	correr(q, 5, bot);
});

describe('magia', () => {
	const con = (hechizo: Hechizo, x = 30) => {
		const d = duelo('mole', x);
		d.b.vida = d.b.vidaMax = 1e9;
		d.h.hechizos[0] = hechizo;
		return d;
	};
	test('todas las formas y efectos llegan a pegar', () => {
		for (const f of Object.keys(FORMAS) as Forma[]) for (const x of Object.keys(EFECTOS) as Efecto[]) {
			const { p, b, h } = con({ e: 'agua', f, x }, f === 'orbe' ? 38 : f === 'muro' ? 46 : 30);
			paso(p, [{ ...QUIETO, mira: 0, hechizo: 0 }]);
			correr(p, 2.5, () => ({ ...QUIETO, mira: 0 }));
			expect(b.vida).toBeLessThan(1e9);
			expect(h.practica.agua).toBeGreaterThan(0);
		}
	});
	test('las quince reacciones salen, en cualquier orden, y gastan la huella', () => {
		expect(Object.keys(REACCIONES).length).toBe(15);
		for (const [k, r] of Object.entries(REACCIONES)) for (const [a, b2] of [r.de, [...r.de].reverse()] as [Elemento, Elemento][]) {
			const { p, b } = con({ e: b2, f: 'cono', x: 'empuja' });
			b.aura = a; b.auraReloj = 4;
			paso(p, [{ ...QUIETO, mira: 0, hechizo: 0 }]);
			expect(p.eventos.find((e) => e.tipo === 'reaccion')).toMatchObject({ cual: k });
			expect(b.aura).toBeNull();
		}
	});
	test('el mismo elemento no reacciona consigo mismo', () => {
		const { p, b } = con({ e: 'fuego', f: 'cono', x: 'empuja' });
		b.aura = 'fuego'; b.auraReloj = 4;
		paso(p, [{ ...QUIETO, mira: 0, hechizo: 0 }]);
		expect(p.eventos.some((e) => e.tipo === 'reaccion')).toBe(false);
	});
	test('los modificadores dan y cobran', () => {
		const h = nuevoHeroe('humano'), s: Hechizo = { e: 'fuego', f: 'cono', x: 'quema' };
		expect(danoHechizo(h, { ...s, m: 'sei' })).toBeGreaterThan(danoHechizo(h, s));
		expect(danoHechizo(h, { ...s, m: 'lau' })).toBeLessThan(danoHechizo(h, s));
		expect(recargaHechizo(h, { ...s, m: 'vei' })).toBeGreaterThan(recargaHechizo(h, s));
	});
	test('el camino se escoge una sola vez y con 100 puntos', () => {
		const p = nuevaPartida(1), h = p.heroes[0];
		obedecer(p, 0, { camino: 'fuego', cual: 'furia' });
		expect(h.caminos.fuego).toBeUndefined();
		h.practica.fuego = 100;
		obedecer(p, 0, { camino: 'fuego', cual: 'furia' });
		obedecer(p, 0, { camino: 'fuego', cual: 'eco' });
		expect(h.caminos.fuego).toBe('furia');
	});
});

describe('horda y caminos', () => {
	test('salen élites, y el dividido deja dos más', () => {
		const p = nuevaPartida(4);
		p.ola = 9; p.heroes[0].practica.aguante = 1e7; p.heroes[0].vida = p.heroes[0].vidaMax = 1e12;
		let hubo = false;
		for (let i = 0; i < 60 * 40 && !hubo; i++) { paso(p, [QUIETO]); hubo = p.bichos.some((b) => b.elite.length > 0); }
		expect(hubo).toBe(true);
		const d = duelo('murmullo', 15, 0, { elite: ['dividido'], vida: 1 });
		paso(d.p, [{ ...QUIETO, mira: 0, atacar: true }]);
		expect(d.p.bichos.length).toBe(2);
	});
	test('tras el jefe hay dos puertas; cruzar una da y cobra hasta el siguiente jefe', () => {
		const p = nuevaPartida(5), h = p.heroes[0];
		p.ola = p.olaMax = 5; p.descanso = 3;
		paso(p, [QUIETO]);
		expect(p.puertas.length).toBe(2);
		p.puertas[0].pacto = 'cristal';
		Object.assign(h, { x: p.puertas[0].x, y: p.puertas[0].y });
		paso(p, [{ ...QUIETO, tomar: true }]);
		expect(p.pacto).toEqual({ cual: 'cristal', hasta: 10 });
		expect(h.vidaMax).toBeLessThan(vidaMaxima(h, 5));
		expect(p.puertas.length + +!!p.portal).toBe(0);
	});
	test('los tres encuentros se pueden usar', () => {
		for (const clase of ['cofre', 'altar', 'mercader'] as const) {
			const p = nuevaPartida(2), h = p.heroes[0];
			p.ola = p.olaMax = 6; p.descanso = 99; h.oro = 999;
			p.encuentro = { clase, x: 10, y: 0 };
			paso(p, [{ ...QUIETO, tomar: true }]);
			expect(p.encuentro).toBeNull();
			expect(p.eventos.some((e) => e.tipo === 'encuentro')).toBe(true);
		}
	});
	test('el reto del día es igual para todos y cambia con la fecha', () => {
		expect(retoDe('2026-12-25')).toEqual(retoDe('2026-12-25'));
		expect(retoDe('2026-12-25').semilla).not.toBe(retoDe('2026-12-26').semilla);
	});
});

describe('bichos, jefes y zonas nuevas', () => {
	const NUEVOS = ['topo', 'bostezo', 'tejedor', 'copion', 'racimo', 'ladron', 'cangrejo', 'medusa', 'erizo', 'vela', 'cometa', 'cascara'] as const;
	test('todos los que atacan llegan a lastimar a quien se queda quieto', () => {
		for (const e of [...NUEVOS, 'reina', 'sapo', 'abuela', 'relojero', 'noche'] as const) {
			const p = nuevaPartida(3), h = p.heroes[0];
			p.ola = 1; p.descanso = 1e9; h.oro = 100;
			nacer(p, e, { x: 60, y: 0 });
			const ev = correr(p, 14, () => QUIETO);
			if (!ev.some((x) => x.tipo === 'herida')) throw new Error(`${e} no hace nada`);
		}
	});
	test('cada maña hace lo suyo', () => {
		const c = duelo('cascara', 15, 0, { vida: 1 });
		paso(c.p, [{ ...QUIETO, mira: 0, atacar: true }]);
		expect([c.p.bichos.length, c.b.turno, c.b.vida > 0]).toEqual([1, 1, true]);
		const q = duelo('racimo', 15, 0, { vida: 1 });
		paso(q.p, [{ ...QUIETO, mira: 0, atacar: true }]);
		expect(q.p.bichos.map((b) => b.especie)).toEqual(['murmullo', 'murmullo', 'murmullo']);
		const m = duelo('curandero', 60, 0, { fase: 'camina', espera: 0 }), herido = nacer(m.p, 'mole', { x: 70, y: 0 });
		Object.assign(herido, { fase: 'descansa', reloj: 99, vida: 1 });
		correr(m.p, 2, () => QUIETO);
		expect(herido.vida).toBeGreaterThan(1);
	});
	test('la ruta cambia de una vida a otra, pasa por las seis zonas y empieza en el prado', () => {
		const rutas = [1, 2, 3, 4, 5, 6].map((n) => nuevaPartida(n).ruta);
		for (const x of rutas) { expect(x[0]).toBe(0); expect([...x].sort()).toEqual([0, 1, 2, 3, 4, 5]); }
		expect(new Set(rutas.map(String)).size).toBeGreaterThan(3);
	});
	test('en la 35 está el Relojero, en la 50 La Noche, y vencerla amanece', () => {
		expect([35, 50].map((o) => jefeDe(o))).toEqual(['relojero', 'noche']);
		const { p, b } = duelo('noche', 20);
		b.vida = 1;
		paso(p, [{ ...QUIETO, mira: 0, atacar: true }]);
		expect(p.amanecio).toBe(true);
		expect(p.terminada).toBe(false);
	});
});

describe('botín con alma y razas', () => {
	const enForja = () => { const p = nuevaPartida(5), h = p.heroes[0]; p.lugar = 'pueblo'; p.ola = p.olaMax = 6; h.oro = 9999; return { p, h }; };
	test('entrar al arma: cada piso la hace más fuerte y caer la pierde', () => {
		const { p, h } = enForja();
		h.arma = { ...forjar(p, 6, 2, 'lanza') };
		obedecer(p, 0, { entrar: true });
		expect(p.lugar).toBe('arma');
		const antes = h.arma.poder;
		correr(p, 3, () => QUIETO);
		expect(p.piso).toBe(1);
		p.porNacer = []; p.bichos = [];
		paso(p, [QUIETO]);
		expect(h.arma.poder).toBeGreaterThan(antes);
		expect(p.portal).not.toBeNull();
		p.bichos = []; h.vida = 0.5; h.invulnerable = 0;
		p.marcas.push({ x: h.x, y: h.y, r: 30, reloj: 0.01, total: 1, dano: 50, de: -1, hechizo: null, aTodos: false });
		paso(p, [QUIETO]);
		expect([p.lugar, h.arma.nombre, h.caido, p.terminada]).toEqual(['pueblo', 'Lanza Regalada', false, false]);
	});
	test('fundir pasa la mejor virtud y gasta lo del suelo', () => {
		const { p, h } = enForja();
		p.botin.push({ id: 77, x: 0, y: 0, de: 0, arma: { ...forjar(p, 3, 1, 'arco'), extras: [{ clase: 'critico', valor: 15 }] }, prenda: null, pieza: null, cura: false, edad: 0 });
		obedecer(p, 0, { fundir: 77 });
		expect(h.arma.extras).toEqual([{ clase: 'critico', valor: 15 }]);
		expect(p.botin.length).toBe(0);
	});
	test('dos prendas del mismo trofeo despiertan un conjunto', () => {
		const { p, h } = enForja();
		for (const m in h.materiales) h.materiales[m as Material] = 999;
		obedecer(p, 0, { hacer: 'anillo', trofeo: 'farol' });
		expect(conjuntoDe(h)).toBeNull();
		const r = recargaHechizo(h, h.hechizos[0]!);
		obedecer(p, 0, { hacer: 'collar', trofeo: 'farol' });
		expect(conjuntoDe(h)).toBe('farol');
		expect(recargaHechizo(h, h.hechizos[0]!)).toBeLessThan(r);
	});
	test('las nueve armas y las seis únicas pegan', () => {
		expect(TIPOS_ARMA.length).toBe(9);
		for (const arma of [...TIPOS_ARMA.map((t) => armaInicial(t)), ...(Object.keys(UNICAS) as Unica[]).map((u) => ({ ...armaInicial(UNICAS[u].tipo), unica: u }))]) {
			const { p, b, h } = duelo('mole', 20);
			h.arma = arma;
			correr(p, 1.5, () => ({ ...QUIETO, mira: 0, atacar: true }));
			expect(b.vida).toBeLessThan(b.vidaMax);
		}
	});
	test('cada raza esquiva a su manera', () => {
		const lejos = NOMBRES_PERSONAJE.map((r) => { const p = nuevaPartida(1, [nuevoHeroe(r)]); p.descanso = 99; paso(p, [{ ...QUIETO, mx: 1, esquivar: true }]); correr(p, 0.5, () => QUIETO); return Math.round(p.heroes[0].x); });
		expect(new Set(lejos).size).toBeGreaterThanOrEqual(6);
	});
	test('la forma sale de la «???» de las vidas anteriores', () => {
		expect([{}, { espada: [120] }, { espada: [900], fuego: [200] }].map((m) => formaHeroe(nuevoHeroe('elfo', m)))).toEqual([0, 1, 2]);
	});
});

describe('pueblo', () => {
	const enPueblo = () => {
		const p = nuevaPartida(5), h = p.heroes[0];
		p.ola = p.olaMax = 5;
		p.descanso = 3;
		paso(p, [QUIETO]);
		h.x = p.portal!.x; h.y = p.portal!.y;
		paso(p, [{ ...QUIETO, tomar: true }]);
		return { p, h };
	};
	const rico = (h: Heroe) => { h.oro = 1e6; for (const m in h.materiales) h.materiales[m as Material] = 9999; };
	test('tras el jefe se abre un portal y cruzarlo lleva al pueblo, sin bichos', () => {
		const { p } = enPueblo();
		expect(p.lugar).toBe('pueblo');
		correr(p, 20, () => QUIETO);
		expect([p.bichos.length, p.ola]).toEqual([0, 5]);
	});
	test('fabricar cobra, se pone solo, deja lo viejo en el suelo y enseña el oficio', () => {
		const { p, h } = enPueblo();
		obedecer(p, 0, { hacer: 'martillo', trofeo: null });
		expect(h.arma.tipo).toBe('espada');
		rico(h);
		obedecer(p, 0, { hacer: 'martillo', trofeo: 'corona' });
		expect(h.arma.tipo).toBe('martillo');
		expect(h.arma.rareza).toBeGreaterThanOrEqual(3);
		expect(h.practica.herreria).toBeGreaterThan(0);
		expect(h.materiales.corona).toBe(9998);
		expect(p.botin[0].arma?.nombre).toBe('Espadita Regalada');
	});
	test('la armadura da vida, el anillo golpes y el collar hechizos', () => {
		const { p, h } = enPueblo();
		rico(h);
		const antes = h.vidaMax, magia = danoHechizo(h, h.hechizos[0]!);
		obedecer(p, 0, { hacer: 'armadura', trofeo: null });
		expect(h.vidaMax).toBeGreaterThan(antes);
		obedecer(p, 0, { hacer: 'collar', trofeo: null });
		expect(danoHechizo(h, h.hechizos[0]!)).toBeGreaterThan(magia);
		const poder = h.equipo.armadura!.poder;
		obedecer(p, 0, { mejorar: 'armadura' });
		expect(h.equipo.armadura!.poder).toBeGreaterThan(poder);
	});
	test('comprar, vender y volver a la ola que se escoja', () => {
		const { p, h } = enPueblo();
		rico(h);
		const oro = h.oro;
		obedecer(p, 0, { comprar: 0 });
		expect(p.tienda.length).toBe(3);
		expect(h.oro).toBeLessThan(oro);
		const o2 = h.oro;
		obedecer(p, 0, { vender: 'cuerno' });
		expect(h.oro).toBeGreaterThan(o2);
		obedecer(p, 0, { salir: 9 });
		expect(p.lugar).toBe('pueblo');
		expect(salidas(p)).toEqual([6, 1]);
		obedecer(p, 0, { salir: 6 });
		correr(p, 3, () => QUIETO);
		expect([p.lugar, p.ola]).toEqual(['noche', 6]);
	});
	test('en la noche no se puede fabricar', () => {
		const p = nuevaPartida(1), h = p.heroes[0];
		rico(h);
		obedecer(p, 0, { hacer: 'arco', trofeo: null });
		expect(h.arma.tipo).toBe('espada');
	});
	test('recolectar da materiales', () => {
		const p = nuevaPartida(1), h = p.heroes[0];
		p.ola = 1; p.descanso = 99;
		p.vetas.push({ id: 1, x: 20, y: 0, clase: 'madera', vida: 2, golpe: 0 });
		correr(p, 1.5, () => ({ ...QUIETO, mira: 0, atacar: true }));
		expect(h.materiales.madera).toBeGreaterThan(0);
		expect(h.practica.recoleccion).toBe(2);
	});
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
	expect(PIEZAS.length).toBe(28);
}, 300000);
