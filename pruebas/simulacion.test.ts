import { expect, test } from 'bun:test';
import { bot } from '../src/nucleo/bot';
import { corto } from '../src/nucleo/numeros';
import { DT, nuevaPartida, paso, titulo, type Entrada, type Evento, type Partida } from '../src/nucleo/simulacion';

const QUIETO: Entrada = { mx: 0, my: 0, mira: null, atacar: false, esquivar: false };

function correr(p: Partida, segundos: number, decidir: (p: Partida) => Entrada) {
	const eventos: Evento[] = [];
	for (let i = 0; i < segundos / DT && !p.terminada; i++) {
		paso(p, decidir(p));
		eventos.push(...p.eventos);
	}
	return eventos;
}
test('sin tocar el botón no hay ataque', () => {
	const ev = correr(nuevaPartida(3), 20, () => QUIETO);
	expect(ev.some((e) => e.tipo === 'tajo')).toBe(false);
});

test('el botón de ataque se puede dejar presionado', () => {
	const ev = correr(nuevaPartida(3), 3, () => ({ ...QUIETO, atacar: true }));
	expect(ev.filter((e) => e.tipo === 'tajo').length).toBeGreaterThanOrEqual(9);
});

test('quedarse quieto termina la partida, pero antes entrena el aguante', () => {
	const p = nuevaPartida(3);
	correr(p, 120, () => QUIETO);
	expect(p.terminada).toBe(true);
	expect(p.heroe.practica.aguante.nivel).toBeGreaterThan(1);
	expect(p.heroe.practica.espada.nivel).toBe(1);
	expect(titulo(p.heroe)).toBe('Muro de carne');
});

test('pegar al aire no sube la espada', () => {
	const p = nuevaPartida(3);
	correr(p, 0.5, () => ({ ...QUIETO, atacar: true }));
	expect(p.heroe.practica.espada).toEqual({ nivel: 1, xp: 0 });
});

test('el tajo respeta la puntería', () => {
	for (const [mira, cae] of [[0, true], [Math.PI, false]] as const) {
		const p = nuevaPartida(1);
		p.ola = 1;
		p.bichos = [{ id: 1, especie: 'murmullo', x: 25, y: 0, ex: 0, ey: 0, vida: 1, vidaMax: 1, fase: 'descansa', reloj: 9, dir: 0, destello: 0, yaPego: false }];
		paso(p, { ...QUIETO, mira, atacar: true });
		expect(p.bichos.length === 0).toBe(cae);
	}
});

test('esquivar atraviesa la embestida sin daño y entrena', () => {
	const p = nuevaPartida(1);
	p.ola = 1;
	p.bichos = [{ id: 1, especie: 'murmullo', x: 14, y: 0, ex: 0, ey: 0, vida: 999, vidaMax: 999, fase: 'embiste', reloj: 0.2, dir: Math.PI, destello: 0, yaPego: false }];
	const vida = p.heroe.vida;
	for (let i = 0; i < 10; i++) paso(p, { ...QUIETO, mx: 1, esquivar: true });
	expect(p.heroe.vida).toBe(vida);
	expect(p.heroe.practica.esquive.xp).toBe(3);
});

test('huir en línea recta no deja atrás a la horda ni sale gratis', () => {
	const p = nuevaPartida(5);
	const ev = correr(p, 60, () => ({ ...QUIETO, mx: 1 }));
	for (const b of p.bichos) expect(Math.hypot(b.x - p.heroe.x, b.y - p.heroe.y)).toBeLessThan(260);
	expect(ev.some((e) => e.tipo === 'herida')).toBe(true);
});

test('misma semilla y mismas entradas dan la misma partida', () => {
	const a = nuevaPartida(42), b = nuevaPartida(42);
	correr(a, 40, bot);
	correr(b, 40, bot);
	expect(a).toEqual(b);
});

test('los números se leen cortos', () => {
	expect([950, 1000, 12345, 999999, 4.2e9].map(corto)).toEqual(['950', '1.00K', '12.3K', '1.00M', '4.20B']);
});

test('una partida decente dura varias olas, y no para siempre', () => {
	const olas = [1, 2, 3, 4, 5, 6].map((s) => {
		const p = nuevaPartida(s);
		correr(p, 1800, bot);
		console.log(`semilla ${s}: ola ${p.ola}, ${Math.round(p.tiempo)} s, bajas ${p.bajas}, golpe ${corto(p.mayorGolpe)}, ${JSON.stringify(p.heroe.practica)}`);
		return p;
	});
	const orden = olas.map((p) => p.ola).sort((a, b) => a - b);
	expect(orden[3]).toBeGreaterThanOrEqual(4);
	expect(olas.every((p) => p.terminada)).toBe(true);
}, 60000);
