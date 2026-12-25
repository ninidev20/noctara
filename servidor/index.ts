// Worker de Noctara: entrega el juego, presenta a dos navegadores para que se conecten directo y
// revisa claves de compra. No guarda nada de quien juega.
import { DurableObject } from 'cloudflare:workers';

interface Entorno {
	SALAS: DurableObjectNamespace<Sala>;
	/** Se llenan al crear el producto en Polar; vacíos, la tienda está apagada. */
	POLAR_ORG?: string;
	POLAR_PAGO?: string;
	PRECIO?: string;
}
const BASE = '/noctara';
const json = (x: unknown, status = 200) => Response.json(x, { status, headers: { 'cache-control': 'no-store' } });

export default {
	async fetch(pedido: Request, env: Entorno): Promise<Response> {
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
