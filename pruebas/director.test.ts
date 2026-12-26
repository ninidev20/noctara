import { expect, test } from 'bun:test';
import { Director } from '../src/juego/director';

test('el fondo de la portada nunca se detiene, aunque la horda tumbe al héroe', () => {
	for (const hasta of [0.3, 0.8, 1]) {
		const d = new Director();
		for (let i = 0; i < 60 * 90; i++) {
			d.avance = Math.min(hasta, i / 900);
			const antes = d.partida.tiempo;
			d.tic();
			expect(d.partida.tiempo).toBeGreaterThan(antes);
		}
	}
});
