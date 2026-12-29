import { plugin } from 'bun';
import { beforeEach, describe, expect, test } from 'bun:test';
import { compile, compileModule } from 'svelte/compiler';
import { render } from 'svelte/server';
import { alDia } from '../src/juego/guardado';
import { nuevaPartida, nuevoHeroe, paso, QUIETO } from '../src/nucleo/simulacion';

// Las piezas de Svelte se compilan como para el servidor: sin pantalla, pero con la lógica de verdad.
plugin({
	name: 'svelte',
	setup(b) {
		const ts = new Bun.Transpiler({ loader: 'ts' });
		b.onLoad({ filter: /\.svelte\.ts$/ }, async ({ path }) => ({ loader: 'js', contents: compileModule(ts.transformSync(await Bun.file(path).text()), { generate: 'server', filename: path }).js.code }));
		b.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ loader: 'js', contents: compile(await Bun.file(path).text(), { generate: 'server', filename: path }).js.code }));
	}
});
process.env.BASE_URL ??= './';
const cajon = new Map<string, string>(), viajes: string[] = [];
const caja = { getItem: (k: string) => cajon.get(k) ?? null, setItem: (k: string, v: string) => void cajon.set(k, v), removeItem: (k: string) => void cajon.delete(k) };
Object.assign(globalThis, {
	localStorage: caja, sessionStorage: caja, window: globalThis, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
	document: { hidden: false, activeElement: null, addEventListener() {}, body: { classList: { toggle() {} } } },
	location: { hash: '', pathname: '/noctara/', search: '', origin: 'https://ninidev20.dev', href: 'https://ninidev20.dev/noctara/', assign: (a: string) => void viajes.push(a) }
});
const { Juego } = await import('../src/interfaz/juego.svelte');
const { default: Panel } = await import('../src/interfaz/Panel.svelte');
const { default: Landing } = await import('../src/interfaz/Landing.svelte');

let juego: any;
const clic = (x: object = {}) => { const e = { button: 0, frenado: false, preventDefault() { e.frenado = true; }, ...x }; return e; };
beforeEach(() => {
	cajon.clear(); viajes.length = 0;
	juego = new Juego();
	juego.partida = nuevaPartida(7, [nuevoHeroe('humano')]);
	juego.yo = 0;
	juego.modo = 'pausa';
});

describe('salir a NiniDev20 desde la pausa', () => {
	test('a media ola guarda la partida tal como va y no pregunta', () => {
		juego.partida.ola = 4;
		for (let i = 0; i < 600; i++) paso(juego.partida, [QUIETO]);
		const antes = structuredClone(juego.partida);
		expect(juego.alSalir()).toBe('');
		const vuelta = alDia(JSON.parse(JSON.stringify(juego.guardado.pendiente)));
		expect(vuelta.ola).toBe(antes.ola);
		expect(vuelta.tiempo).toBe(antes.tiempo);
		expect(vuelta.bichos.length).toBe(antes.bichos.length);
		expect(vuelta.heroes[0].vida).toBeCloseTo(antes.heroes[0].vida, 5);
		// Y desde ahí se sigue jugando.
		for (let i = 0; i < 300; i++) paso(vuelta, [QUIETO]);
		expect(vuelta.tiempo).toBeGreaterThan(antes.tiempo);
	});
	test('avisa cuando algo se pierde: ola 1, reto, adentro del arma y con un amigo', () => {
		expect(juego.alSalir()).toContain('ola 2');
		juego.partida.ola = 5; juego.partida.reto = '2026-12-29';
		expect(juego.alSalir()).toContain('reto');
		juego.partida.reto = ''; juego.partida.lugar = 'arma';
		expect(juego.alSalir()).toContain('arma');
		juego.partida.lugar = 'noche'; juego.enLinea = true;
		expect(juego.alSalir()).toContain('amigo');
		juego.modo = 'fin';
		expect(juego.alSalir()).toContain('amigo');
		expect(juego.guardado.pendiente).toBeNull();
	});
	test('salir en la ola 1 no pisa la partida que ya estaba guardada', () => {
		const otra = { ...nuevaPartida(3, [nuevoHeroe('humano')]), ola: 8 };
		juego.guardado = { ...juego.guardado, pendiente: otra };
		expect(juego.alSalir()).not.toBe('');
		expect(juego.guardado.pendiente.ola).toBe(8);
	});
	test('sin nada por subir sigue el enlace; con algo por subir espera y luego va', async () => {
		const e = clic();
		await juego.irse(e);
		expect(e.frenado).toBe(false);
		let subio = false;
		juego.subida = 1; juego.subirYa = async () => { subio = true; };
		const f = clic();
		await juego.irse(f);
		expect([f.frenado, subio]).toEqual([true, true]);
		expect(viajes[0]).toEndWith('/recreo/');
	});
	test('con un amigo se despide de la sala antes de irse', async () => {
		let adios = false;
		juego.escena = { limpiar() {}, enfocar() {}, medir() {} };
		juego.enfocar = () => {};
		juego.lazo = { cerrar: () => { adios = true; } };
		juego.enLinea = true;
		await juego.irse(clic());
		expect(adios).toBe(true);
		expect(viajes[0]).toEndWith('/recreo/');
	});
	test('abrir en otra pestaña no toca la partida', async () => {
		juego.subida = 1;
		const e = clic({ ctrlKey: true });
		await juego.irse(e);
		expect(e.frenado).toBe(false);
		expect(viajes).toEqual([]);
	});
});

describe('la salida se ve', () => {
	const enlace = (html: string, texto: string) => new RegExp(`<a[^>]*href="[^"]*/recreo/"[^>]*>(?:<img[^>]*>)?${texto}</a>`).test(html);
	test('en la portada, junto a la cuenta', () => {
		juego.conCuentas = true;
		const { body } = render(Landing, { props: { juego } });
		expect(enlace(body, 'Más juegos')).toBe(true);
		expect(body).toContain('Iniciar sesión');
	});
	test('en la pausa y al terminar', () => {
		expect(enlace(render(Panel, { props: { juego } }).body, 'Salir a NiniDev<span class="num">20</span>')).toBe(true);
		juego.modo = 'fin';
		juego.resumen = { titulo: 'x', texto: 'x', guarda: [], abiertos: [], logros: [], record: false, reto: false, ascendio: false };
		expect(enlace(render(Panel, { props: { juego } }).body, 'Más juegos')).toBe(true);
	});
});
