import { describe, expect, test } from 'bun:test';
import { juntar, type Guardado } from '../src/juego/guardado';
import { nuevaPartida, nuevoHeroe } from '../src/nucleo/simulacion';

const ajustes = { efectos: 1, musica: 1, temblor: 1, numeros: 1, teclas: {}, contar: true };
const g = (x: Partial<Guardado> = {}): Guardado => ({ abiertos: ['humano'], marcas: {}, mejorOla: 0, ajustes, guia: false, pendiente: null, reacciones: [], reto: null, logros: [], ascenso: false, tocado: 0, borrado: 0, contado: [], estreno: null, ...x });
const enOla = (ola: number) => ({ ...nuevaPartida(1, [nuevoHeroe('humano')]), ola });

describe('juntar dos aparatos', () => {
	test('lo ganado en cualquiera de los dos se conserva', () => {
		const r = juntar(g({ abiertos: ['humano', 'ave'], logros: ['saco'], mejorOla: 13, tocado: 5 }), g({ abiertos: ['humano', 'elfo'], logros: ['saco', 'rico', 'inventado'], mejorOla: 9, tocado: 9 }));
		expect([...r.abiertos].sort()).toEqual(['ave', 'elfo', 'humano']);
		expect(r.logros).toEqual(['saco', 'rico']);
		expect(r.mejorOla).toBe(13);
	});
	test('sigue la partida más reciente, y morir también cuenta', () => {
		expect(juntar(g({ pendiente: enOla(3), tocado: 1 }), g({ pendiente: enOla(11), tocado: 2 })).pendiente?.ola).toBe(11);
		expect(juntar(g({ pendiente: enOla(3), tocado: 1 }), g({ tocado: 2 })).pendiente).toBeNull();
	});
	test('juntar lo mismo muchas veces no multiplica las marcas de «???»', () => {
		const a = g({ marcas: { humano: { esquive: [30, 12, 12] } }, tocado: 1 }), b = g({ marcas: { humano: { esquive: [30, 12] } , elfo: { fuego: [4] } }, tocado: 2 });
		const r = juntar(juntar(a, b), b);
		expect(r.marcas).toEqual({ humano: { esquive: [30, 12, 12] }, elfo: { fuego: [4] } });
	});
	test('borrar la memoria no la resucita la copia de la cuenta', () => {
		const vieja = g({ marcas: { humano: { esquive: [30] } }, mejorOla: 20, pendiente: enOla(8), tocado: 100 });
		for (const r of [juntar(g({ tocado: 200, borrado: 200 }), vieja), juntar(vieja, g({ tocado: 200, borrado: 200 }))]) {
			expect(r.marcas).toEqual({}); expect(r.mejorOla).toBe(0); expect(r.pendiente).toBeNull();
		}
	});
	test('los ajustes son de cada aparato y una copia vacía no rompe nada', () => {
		const a = g({ mejorOla: 4 });
		expect(juntar(a, {})).toEqual(a);
	});
});
