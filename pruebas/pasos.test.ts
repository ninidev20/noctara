import { expect, test } from 'bun:test';
import { caidaEn, leerAviso } from '../src/nucleo/pasos';

test('solo se cuenta lo que está en la lista', () => {
	expect(leerAviso('ola5 telefono')).toEqual(['ola5', 'telefono']);
	for (const malo of ['', 'ola5', 'ola5 nevera', 'inventado telefono', 'ola5 telefono 190.1.1.1']) expect(leerAviso(malo)).toBeNull();
});
test('cada caída cae en su tramo', () => {
	expect([1, 2, 3, 5, 6, 10, 11, 20, 21, 90].map(caidaEn)).toEqual(['cae1', 'cae1', 'cae3', 'cae3', 'cae6', 'cae6', 'cae11', 'cae11', 'cae21', 'cae21']);
	for (const o of [1, 4, 8, 15, 40]) expect(leerAviso(`${caidaEn(o)} computadora`)).not.toBeNull();
});
