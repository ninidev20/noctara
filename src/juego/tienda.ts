// La compra y la cuenta viven en ninidev20.dev/cuenta, una sola para todos los juegos. Mientras allá
// no esté encendida la venta, el juego va completo y no se muestra nada de comprar. Si allá dice `pronto`,
// se juega la demo y todavía no se puede comprar.
import type { Personaje } from '../nucleo/datos';
import { juntar, type Guardado } from './guardado';

export interface Tienda { precio: string; pronto: boolean }
export interface Cuenta { nombre: string; comprado: boolean }
export const DEMO = { ola: 10, aviso: 8, personajes: ['humano'] as Personaje[] };
export const COMPRAR = '/cuenta?comprar=noctara';
/** Al entrar, la web devuelve al juego. */
export const ENTRAR = '/cuenta?volver=noctara';

/** Solo la versión publicada tiene cuenta; los archivos sueltos van completos. */
export const publicado = import.meta.env.BASE_URL.startsWith('/noctara');
/** La casa de todos los juegos. Los archivos sueltos no la tienen al lado. */
const casa = publicado ? '' : 'https://ninidev20.dev';
export const RECREO = `${casa}/recreo/`, LOGO = `${casa}/favicon.png`;
const api = '/cuenta/api/';
const mandar = (accion: string, x: unknown) => fetch(api + accion, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x) });

export async function buscarCuenta(): Promise<{ tienda: Tienda | null; cuenta: Cuenta | null; hay: boolean }> {
	const nada = { tienda: null, cuenta: null, hay: false };
	if (!publicado) return nada;
	try {
		const r = await fetch(`${api}yo`);
		if (!r.ok || !r.headers.get('content-type')?.includes('json')) return nada;
		const j = (await r.json()) as { ventas?: { noctara?: { precio?: unknown; pronto?: unknown } }; cuenta?: { nombre: string; juegos: string[] } | null; puertas?: Record<string, unknown> };
		const v = j.ventas?.noctara;
		return { tienda: v ? { precio: String(v.precio ?? ''), pronto: v.pronto === true } : null, cuenta: j.cuenta ? { nombre: j.cuenta.nombre, comprado: j.cuenta.juegos.includes('noctara') } : null, hay: Object.values(j.puertas ?? {}).some(Boolean) };
	} catch {
		return nada;
	}
}

/** Lo que viaja a la cuenta: los ajustes y las cuentas anónimas son de cada aparato. */
const viaja = ({ ajustes: _a, contado: _c, estreno: _e, ...g }: Guardado) => g;
let version = 0;
/** Junta lo de este aparato con lo de la cuenta y guarda el resultado allá. `null`: no se pudo, se sigue igual. */
export async function sincronizar(g: Guardado): Promise<Guardado | null> {
	try {
		for (let i = 0; i < 3; i++) {
			const r = await fetch(`${api}partida?juego=noctara`);
			if (!r.ok) return null;
			const n = (await r.json()) as { datos: Partial<Guardado> | null; version: number };
			const junto = n.datos ? juntar(g, n.datos) : g;
			const s = await mandar('partida', { juego: 'noctara', datos: viaja(junto), version: n.version });
			if (s.ok) { version = ((await s.json()) as { version: number }).version; return junto; }
			// Otro aparato guardó en medio: se vuelve a leer.
			if (s.status !== 409) return null;
		}
	} catch { /* Sin red: queda en el navegador. */ }
	return null;
}
/** Guarda sin leer primero. Si otro aparato se adelantó, junta. */
export async function subir(g: Guardado): Promise<Guardado | null> {
	try {
		const r = await mandar('partida', { juego: 'noctara', datos: viaja(g), version });
		if (r.ok) { version = ((await r.json()) as { version: number }).version; return null; }
		return r.status === 409 ? await sincronizar(g) : null;
	} catch {
		return null;
	}
}
