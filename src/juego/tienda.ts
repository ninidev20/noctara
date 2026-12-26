// Compra con Polar. Mientras el servidor no tenga producto configurado, el juego va completo y no se
// muestra nada de venta.
import type { Personaje } from '../nucleo/datos';

export interface Tienda { pago: string; precio: string }
export const DEMO = { ola: 10, personajes: ['humano'] as Personaje[] };

const ruta = (r: string) => new URL(r, new URL(import.meta.env.BASE_URL, location.href));

export async function buscarTienda(): Promise<Tienda | null> {
	try {
		const r = await fetch(ruta('tienda'));
		if (!r.ok || !r.headers.get('content-type')?.includes('json')) return null;
		const t = (await r.json()) as { pago?: unknown; precio?: unknown };
		return typeof t?.pago === 'string' && t.pago.startsWith('https://') ? { pago: t.pago, precio: String(t.precio ?? '') } : null;
	} catch {
		return null;
	}
}
export async function revisarClave(clave: string): Promise<'si' | 'no' | 'error'> {
	try {
		const r = await fetch(ruta('clave'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clave }) });
		return r.ok ? (((await r.json()) as { vale?: boolean }).vale ? 'si' : 'no') : 'error';
	} catch {
		return 'error';
	}
}
