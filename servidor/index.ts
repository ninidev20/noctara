// Worker de Noctara: entrega el juego, presenta a dos navegadores para que se conecten directo y
// revisa claves de compra. De quien juega no guarda nada; solo suma totales por día.
import { DurableObject } from 'cloudflare:workers';
import { leerAviso } from '../src/nucleo/pasos';

interface Entorno {
	SALAS: DurableObjectNamespace<Sala>;
	CUENTA: D1Database;
	/** Se llenan al crear el producto en Polar; vacíos, la tienda está apagada. */
	POLAR_ORG?: string;
	POLAR_PAGO?: string;
	PRECIO?: string;
}
const BASE = '/noctara';
const json = (x: unknown, status = 200) => Response.json(x, { status, headers: { 'cache-control': 'no-store' } });

/** Suma uno al total de hoy. Ni IP, ni navegador, ni hora: nada que apunte a una persona. */
async function contar(env: Entorno, [paso, aparato]: [string, string]) {
	const suma = () => env.CUENTA.prepare('INSERT INTO pasos (dia, paso, aparato, n) VALUES (?, ?, ?, 1) ON CONFLICT (dia, paso, aparato) DO UPDATE SET n = n + 1').bind(new Date().toISOString().slice(0, 10), paso, aparato).run();
	try {
		await suma();
	} catch {
		// La primera vez no hay tabla.
		await env.CUENTA.prepare('CREATE TABLE IF NOT EXISTS pasos (dia TEXT NOT NULL, paso TEXT NOT NULL, aparato TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (dia, paso, aparato))').run();
		await suma();
	}
}

export default {
	async fetch(pedido: Request, env: Entorno, ctx: ExecutionContext): Promise<Response> {
		const url = new URL(pedido.url);
		if (url.pathname === BASE) return Response.redirect(`${url.origin}${BASE}/`, 301);
		const ruta = url.pathname.replace(BASE, '');
		const mismo = pedido.headers.get('origin') === url.origin;

		const sala = ruta.match(/^\/sala\/([a-z0-9]{8})$/);
		if (sala) {
			if (pedido.headers.get('upgrade') !== 'websocket') return new Response('Se espera WebSocket', { status: 426 });
			if (!mismo) return new Response('Origen no permitido', { status: 403 });
			return env.SALAS.getByName(sala[1]).fetch(pedido);
		}
		if (ruta === '/cuenta' && pedido.method === 'POST') {
			if (!mismo) return new Response(null, { status: 403 });
			if (Number(pedido.headers.get('content-length') ?? 99) > 40) return new Response(null, { status: 400 });
			const aviso = leerAviso(await pedido.text());
			if (!aviso) return new Response(null, { status: 400 });
			ctx.waitUntil(contar(env, aviso).catch((e) => console.error('cuenta', e)));
			return new Response(null, { status: 204 });
		}
		if (ruta === '/tienda') return json(env.POLAR_ORG && env.POLAR_PAGO ? { pago: env.POLAR_PAGO, precio: env.PRECIO ?? '' } : {});
		if (ruta === '/clave' && pedido.method === 'POST') {
			if (!mismo || !env.POLAR_ORG) return json({ vale: false }, 403);
			const cuerpo = (await pedido.json().catch(() => null)) as { clave?: unknown } | null;
			if (typeof cuerpo?.clave !== 'string' || cuerpo.clave.length > 100) return json({ vale: false }, 400);
			const r = await fetch('https://api.polar.sh/v1/customer-portal/license-keys/validate', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ key: cuerpo.clave.trim(), organization_id: env.POLAR_ORG })
			});
			if (r.status === 404) return json({ vale: false });
			if (!r.ok) return json({ vale: false }, 502);
			return json({ vale: ((await r.json()) as { status?: string }).status === 'granted' });
		}
		return new Response('No encontrado', { status: 404 });
	}
};

/** Una sala: un anfitrión y un invitado que se pasan los datos para conectarse directo. */
export class Sala extends DurableObject<Entorno> {
	async fetch(pedido: Request): Promise<Response> {
		const rol = new URL(pedido.url).searchParams.get('rol') === 'anfitrion' ? 'anfitrion' : 'invitado';
		const { 0: cliente, 1: servidor } = new WebSocketPair();
		const rechazo = this.ctx.getWebSockets(rol).length ? 'llena' : rol === 'invitado' && !this.ctx.getWebSockets('anfitrion').length ? 'vacia' : null;
		if (rechazo) {
			servidor.accept();
			servidor.send(JSON.stringify({ sala: rechazo }));
			servidor.close(4000, rechazo);
		} else {
			this.ctx.acceptWebSocket(servidor, [rol]);
			if (rol === 'invitado') this.ctx.getWebSockets('anfitrion')[0].send(JSON.stringify({ sala: 'llego' }));
		}
		return new Response(null, { status: 101, webSocket: cliente });
	}
	webSocketMessage(ws: WebSocket, m: string | ArrayBuffer) {
		if (typeof m !== 'string' || m.length > 20000) return;
		const otro = this.ctx.getTags(ws)[0] === 'anfitrion' ? 'invitado' : 'anfitrion';
		this.ctx.getWebSockets(otro)[0]?.send(m);
	}
	webSocketClose(ws: WebSocket) {
		ws.close();
	}
}
