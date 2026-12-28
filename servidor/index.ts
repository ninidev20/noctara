// Worker de Noctara: entrega el juego, presenta a dos navegadores para que se conecten directo.
// De quien juega no guarda nada; solo suma totales por día. Las cuentas y las compras viven en
// ninidev20.dev/cuenta (repo ninidev20.dev).
import { DurableObject } from 'cloudflare:workers';
import { leerAviso } from '../src/nucleo/pasos';

interface Entorno {
	SALAS: DurableObjectNamespace<Sala>;
	CUENTA: D1Database;
}
const BASE = '/noctara';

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
		// La página de reembolsos ya no existe; quien tenga el enlace viejo cae en los términos.
		if (/^\/reembolsos(\.html)?$/.test(ruta)) return Response.redirect(`${url.origin}${BASE}/terminos`, 302);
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
		return new Response('No encontrado', { status: 404 });
	}
};

/** Una sala: un anfitrión y un invitado que se pasan los datos para conectarse directo. */
export class Sala extends DurableObject<Entorno> {
	async fetch(pedido: Request): Promise<Response> {
		const q = new URL(pedido.url).searchParams, rol = q.get('rol') === 'anfitrion' ? 'anfitrion' : 'invitado';
		const yo = q.get('yo')?.match(/^[a-z0-9]{8}$/)?.[0] ?? '';
		const { 0: cliente, 1: servidor } = new WebSocketPair();
		const abiertos = (quien: string) => this.ctx.getWebSockets(quien).filter((w) => w.readyState === WebSocket.OPEN);
		// Quien vuelve de otra app deja atrás una conexión congelada: se cierra y recupera su lugar.
		const [suyos, ajenos] = [abiertos(rol).filter((w) => yo && this.ctx.getTags(w)[1] === yo), abiertos(rol).filter((w) => !yo || this.ctx.getTags(w)[1] !== yo)];
		if (ajenos.length) {
			servidor.accept();
			servidor.send(JSON.stringify({ sala: 'llena' }));
			servidor.close(4000, 'llena');
		} else {
			for (const w of suyos) w.close(4001, 'volvio');
			this.ctx.acceptWebSocket(servidor, [rol, yo]);
			const anfitrion = rol === 'anfitrion' ? servidor : abiertos('anfitrion')[0];
			if (abiertos('invitado').length || rol === 'invitado') {
				if (anfitrion) anfitrion.send(JSON.stringify({ sala: 'llego' }));
				else servidor.send(JSON.stringify({ sala: 'espera' }));
			}
		}
		return new Response(null, { status: 101, webSocket: cliente });
	}
	webSocketMessage(ws: WebSocket, m: string | ArrayBuffer) {
		if (typeof m !== 'string' || m.length > 20000) return;
		const otro = this.ctx.getTags(ws)[0] === 'anfitrion' ? 'invitado' : 'anfitrion';
		// La última es la que vale: las anteriores se están cerrando.
		this.ctx.getWebSockets(otro).filter((w) => w.readyState === WebSocket.OPEN).at(-1)?.send(m);
	}
	webSocketClose(ws: WebSocket) {
		ws.close();
	}
}
