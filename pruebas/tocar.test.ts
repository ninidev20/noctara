import { beforeAll, describe, expect, test } from 'bun:test';
import type { Controles as TipoControles } from '../src/juego/controles';
import type { Escena } from '../src/juego/escena';
import { cargar } from '../src/juego/guardado';
import { Mano, type Punto } from '../src/juego/mano';
import { LAMINAS2 } from '../src/juego/laminas2';
import { SITIOS, type Sitio } from '../src/nucleo/datos';
import { armaInicial, coser, nacer, nuevaPartida, nuevoHeroe, paso, QUIETO, type Entrada, type Partida } from '../src/nucleo/simulacion';
import { tocableEn, tocables } from '../src/nucleo/tocar';

/** Partida sin olas, con una mano que juega por el héroe `yo`. */
function mesa(preparar: (p: Partida) => void = () => {}, yo = 0, heroes = 1) {
	const p = nuevaPartida(1, Array.from({ length: heroes }, () => nuevoHeroe('humano'))), mano = new Mano();
	p.ola = 1; p.descanso = 999;
	preparar(p);
	let abierto: Sitio | null = null;
	const tic = (cambios: Partial<Entrada> = {}, raton: Punto | null = null) => {
		const e = { ...QUIETO, ...cambios };
		abierto = mano.guiar(p, yo, e, raton) ?? abierto;
		paso(p, p.heroes.map((_, k) => (k === yo ? e : QUIETO)));
		return e;
	};
	const pasar = (s: number, cambios: Partial<Entrada> = {}) => { for (let k = 0; k < s * 60; k++) tic(cambios); };
	const tocar = (x: number, y: number, dedo = false) => mano.tocar(p, yo, { x, y, minimo: dedo ? 22 : 13 }, dedo);
	pasar(0.8);
	return { p, h: p.heroes[yo], mano, tic, pasar, tocar, abierto: () => abierto };
}
const arma = (p: Partida, x: number, y: number, de = 0) => p.botin.push({ id: p.siguienteId++, x, y, de, arma: armaInicial('martillo'), prenda: null, pieza: null, cura: false, edad: 1 });
const prenda = (p: Partida, x: number, y: number) => p.botin.push({ id: p.siguienteId++, x, y, de: 0, arma: null, prenda: coser(p, 1, 0, 'anillo'), pieza: null, cura: false, edad: 1 });

describe('tocar las cosas del mapa', () => {
	test('un portal lejano: camina hasta ahí y lo cruza', () => {
		const m = mesa((p) => (p.portal = { x: 120, y: -30 }));
		expect(m.tocar(120, -50)).toBe(true);
		m.pasar(0.3);
		expect(m.p.lugar).toBe('noche');
		m.pasar(2);
		expect(m.p.lugar).toBe('pueblo');
	});
	test('un arma se cambia y un doble clic no la devuelve', () => {
		const m = mesa((p) => arma(p, 60, 0));
		m.tocar(60, -10);
		m.pasar(1);
		expect(m.h.arma.tipo).toBe('martillo');
		expect(m.tocar(60, -10)).toBe(false);
		m.pasar(0.5);
		expect(m.h.arma.tipo).toBe('martillo');
	});
	test('una prenda se pone', () => {
		const m = mesa((p) => prenda(p, -40, 20));
		m.tocar(-40, 14);
		m.pasar(1);
		expect(m.h.equipo.anillo).not.toBeNull();
	});
	test('entre dos armas toma la señalada, no la más cercana', () => {
		const m = mesa((p) => { arma(p, 6, 0); arma(p, -20, 0); p.botin[1].arma = armaInicial('arco'); });
		m.tocar(-20, -10);
		m.pasar(0.2);
		expect(m.h.arma.tipo).toBe('arco');
	});
	test('lo que cobra primero te acerca y se acepta con otro clic', () => {
		for (const pon of [(p: Partida) => (p.encuentro = { clase: 'altar', x: 100, y: 0 }), (p: Partida) => p.puertas.push({ x: 100, y: 0, pacto: 'furia' })]) {
			const m = mesa((p) => { pon(p); });
			m.tocar(100, -10);
			m.pasar(2);
			expect(m.p.encuentro || m.p.puertas.length).toBeTruthy();
			expect(m.mano.foco?.cobra).toBe(true);
			expect(m.tocar(100, -10)).toBe(true);
			m.pasar(0.1);
			expect(m.p.encuentro).toBeNull();
			expect(m.p.puertas.length).toBe(0);
		}
	});
	test('cada puesto del pueblo se abre al tocarlo, también tocando a quien atiende', () => {
		for (const k of Object.keys(SITIOS) as Sitio[]) {
			const s = SITIOS[k], m = mesa((p) => { p.lugar = 'pueblo'; p.heroes[0].y = 26; });
			expect(m.tocar(s.x, s.y - 20, true)).toBe(true);
			m.pasar(2.5);
			expect(m.abierto()).toBe(k);
		}
		const m = mesa((p) => { p.lugar = 'pueblo'; });
		m.tocar(SITIOS.forja.x + 36, SITIOS.forja.y - 8);
		m.pasar(2);
		expect(m.abierto()).toBe('forja');
	});
	test('adentro del arma, el portal saca al pueblo', () => {
		const m = mesa((p) => { p.lugar = 'arma'; p.piso = 1; p.portal = { x: 46, y: -14 }; });
		m.tocar(46, -30, true);
		m.pasar(1);
		expect(m.p.lugar).toBe('pueblo');
	});
	test('la tecla sigue usando lo que está cerca, y nada si no hay', () => {
		const m = mesa((p) => arma(p, 10, 0));
		m.tic({ tomar: true });
		expect(m.h.arma.tipo).toBe('martillo');
		const lejos = mesa((p) => arma(p, 100, 0));
		lejos.tic({ tomar: true });
		lejos.pasar(2);
		expect(lejos.h.arma.tipo).toBe('espada');
	});
	test('el amigo toca lo suyo, no lo del otro', () => {
		const m = mesa((p) => { arma(p, 80, 0, 0); arma(p, 80, 60, 1); }, 1, 2);
		expect(m.tocar(80, -10)).toBe(false);
		m.tocar(80, 50);
		m.pasar(2);
		expect(m.h.arma.tipo).toBe('martillo');
		expect(m.p.heroes[0].arma.tipo).toBe('espada');
	});
	test('pedir algo que está lejos no sirve, aunque llegue por la red', () => {
		const m = mesa((p) => (p.portal = { x: 200, y: 0 }));
		paso(m.p, [{ ...QUIETO, tomar: true, cosa: 'portal' }]);
		expect(m.p.lugar).toBe('noche');
	});
});

describe('pelear manda', () => {
	test('con un bicho en ese punto, el clic es un golpe', () => {
		const m = mesa((p) => { p.portal = { x: 60, y: 0 }; Object.assign(nacer(p, 'murmullo', { x: 66, y: -4 }), { fase: 'descansa', reloj: 99, espera: 99 }); });
		expect(m.tocar(60, -10)).toBe(false);
		m.tic({}, { x: 60, y: -10, minimo: 13 });
		expect(m.mano.apuntada).toBeNull();
	});
	test('el letrero habla de lo marcado, también con la horda encima', () => {
		const m = mesa((p) => { arma(p, 6, 0); arma(p, 50, 0); Object.assign(nacer(p, 'murmullo', { x: -40, y: 0 }), { fase: 'descansa', reloj: 99, espera: 99 }); });
		m.tic({}, { x: 50, y: -10, minimo: 13 });
		expect(m.mano.foco?.x).toBe(50);
		expect(m.mano.senalada).toBe(m.mano.foco);
		m.tic({ atacar: true }, { x: 50, y: -10, minimo: 13 });
		expect(m.mano.foco?.x).toBe(6);
	});
	test('un portal que acaba de abrirse no se cruza con el clic que venía pegando', () => {
		const m = mesa();
		m.p.portal = { x: 46, y: -14 };
		m.pasar(0.2);
		expect(m.tocar(46, -20)).toBe(false);
		m.pasar(0.6);
		expect(m.tocar(46, -20)).toBe(true);
	});
	test('moverse a otro lado, pegar, esquivar o recibir un golpe cancela la caminata', () => {
		for (const e of [{ mx: -1 }, { atacar: true }, { cargar: true }, { esquivar: true }]) {
			const m = mesa((p) => (p.portal = { x: 150, y: 0 }));
			m.tocar(150, -10);
			m.pasar(0.2);
			expect(m.mano.caminando).toBe(true);
			m.tic(e);
			expect(m.mano.caminando).toBe(false);
			m.pasar(2);
			expect(m.p.lugar).toBe('noche');
		}
		const m = mesa((p) => (p.portal = { x: 150, y: 0 }));
		m.tocar(150, -10);
		m.pasar(0.2);
		m.h.golpes++;
		m.tic();
		expect(m.mano.caminando).toBe(false);
	});
	test('quien ya venía corriendo llega igual, y tocar el suelo cancela', () => {
		const m = mesa((p) => (p.portal = { x: 100, y: 0 }));
		m.tocar(100, -10);
		m.pasar(2, { my: 1 });
		expect(m.p.lugar).toBe('pueblo');
		const n = mesa((p) => (p.portal = { x: 150, y: 0 }));
		n.tocar(150, -10);
		n.pasar(0.2);
		expect(n.tocar(-80, 60)).toBe(false);
		expect(n.mano.caminando).toBe(false);
	});
	test('si se cierra el portal mientras camina, se queda donde está', () => {
		const m = mesa((p) => (p.portal = { x: 150, y: 0 }));
		m.tocar(150, -10);
		m.pasar(0.3);
		m.p.portal = null;
		m.pasar(0.2);
		expect(m.mano.caminando).toBe(false);
	});
});

test('los blancos cubren el dibujo y le quedan cómodos al dedo', () => {
	const mide = (n: keyof typeof LAMINAS2) => [LAMINAS2[n][1] / 2, LAMINAS2[n][2].split('/').length / 2];
	const p = nuevaPartida(1);
	p.lugar = 'pueblo';
	p.portal = { x: 500, y: 0 };
	const l = tocables(p, 0);
	for (const k of ['forja', 'telar', 'joyas', 'mercado'] as const) {
		const c = l.find((x) => x.clave === `sitio:${k}`)!, [w, h] = mide(k);
		expect(Math.abs(c.ancho - w)).toBeLessThan(2);
		expect(c.alto).toBeGreaterThanOrEqual(h - 2);
	}
	expect(l.find((x) => x.clave === 'portal')!.ancho).toBe(mide('pPueblo')[0]);
	// Un anillo mide 11 unidades; con el dedo el blanco pasa de 22.
	p.botin.push({ id: 9, x: 900, y: 0, de: 0, arma: null, prenda: coser(p, 1, 0, 'anillo'), pieza: null, cura: false, edad: 1 });
	const m = tocables(p, 0);
	expect(tocableEn(m, 910, -8, 22)?.clave).toBe('botin:9');
	expect(tocableEn(m, 930, -8, 22)).toBeNull();
});

describe('ratón y dedo', () => {
	let c: TipoControles, toques: [number, number, boolean][], hay = true;
	const oye: Record<string, (e: object) => void> = {}, ventana: Record<string, (e: object) => void> = {};
	const lona = { style: { cursor: '' }, addEventListener: (t: string, f: (e: object) => void) => (oye[t] = f), setPointerCapture() {} };
	const escena = { yo: 0, apuntar: () => 0 } as unknown as Escena;
	const evento = (tipo: string, x: number, y: number, id = 1, mas = {}) => ({ pointerType: tipo, clientX: x, clientY: y, pointerId: id, button: 0, buttons: 1, ...mas });
	beforeAll(async () => {
		Object.assign(globalThis, { window: { addEventListener: (t: string, f: (e: object) => void) => (ventana[t] = f) } });
		const { Controles } = await import('../src/juego/controles');
		c = new Controles();
		c.usar(cargar().ajustes);
		c.zona(lona as unknown as HTMLElement);
		c.alTocar = (x, y, dedo) => (toques.push([x, y, dedo]), hay);
		toques = [];
	});
	test('el clic en una cosa no pega, aunque el ratón se mueva sin soltar', () => {
		const p = nuevaPartida(1);
		oye.pointerdown(evento('mouse', 50, 60));
		oye.pointermove(evento('mouse', 52, 60));
		expect(toques).toEqual([[50, 60, false]]);
		expect(c.leer(p, escena).atacar).toBe(false);
		ventana.pointerup(evento('mouse', 52, 60));
		hay = false;
		oye.pointerdown(evento('mouse', 50, 60));
		expect(c.leer(p, escena).atacar).toBe(true);
		ventana.pointerup(evento('mouse', 50, 60));
		expect(c.leer(p, escena).atacar).toBe(false);
	});
	test('en plena pelea, dejarlo presionado vuelve a pegar', async () => {
		const p = nuevaPartida(1);
		hay = true;
		oye.pointerdown(evento('mouse', 50, 60));
		nacer(p, 'murmullo', { x: 40, y: 0 });
		await Bun.sleep(400);
		expect(c.leer(p, escena).atacar).toBe(true);
		c.soltar();
	});
	test('un toque corto usa la cosa; arrastrar mueve, también con el otro dedo en la palanca', () => {
		const p = nuevaPartida(1);
		toques = [];
		oye.pointerdown(evento('touch', 100, 300, 1));
		oye.pointermove(evento('touch', 140, 300, 1));
		expect(c.leer(p, escena).mx).toBeGreaterThan(0.5);
		oye.pointerdown(evento('touch', 250, 200, 2));
		oye.pointerup(evento('touch', 252, 201, 2));
		expect(toques).toEqual([[250, 200, true]]);
		expect(c.leer(p, escena).mx).toBeGreaterThan(0.5);
		oye.pointerup(evento('touch', 140, 300, 1));
		expect(toques.length).toBe(1);
		expect(c.leer(p, escena).mx).toBe(0);
	});
	test('un dedo que se queda no es un toque', async () => {
		toques = [];
		oye.pointerdown(evento('touch', 100, 300, 1));
		await Bun.sleep(400);
		oye.pointerup(evento('touch', 100, 300, 1));
		expect(toques.length).toBe(0);
	});
});
