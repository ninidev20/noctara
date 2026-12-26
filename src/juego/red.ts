// Partida con un amigo: los dos navegadores se conectan directo (WebRTC) y sin registro. El servidor
// solo los presenta; por él no pasa la partida.
import { ELEMENTOS, ELITES, ESPECIES, type RasgoElite, type Elemento, type Personaje } from '../nucleo/datos';
import type { Bicho, Entrada, Evento, Fase, Heroe, Partida } from '../nucleo/simulacion';

export type Mensaje =
	| { t: 'hola'; personaje: Personaje; marcas: Heroe['marcas'] }
	| { t: 'e'; e: Entrada }
	| { t: 'p'; p: ReturnType<typeof empacar> }
	| { t: 'adios' };

export interface Lazo {
	enviar(m: Mensaje): void;
	cerrar(): void;
	/** Lo que llegó antes de escuchar se entrega en ese momento. */
	escuchar(alMensaje: (m: Mensaje) => void, alCerrar: (motivo: string) => void): void;
}
const ICE: RTCIceServer[] = [{ urls: 'stun:stun.cloudflare.com:3478' }];
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const codigoNuevo = () => [...crypto.getRandomValues(new Uint8Array(8))].map((n) => LETRAS[n % LETRAS.length]).join('');
export const enlaceDe = (codigo: string) => `${location.origin}${location.pathname}#sala-${codigo}`;
export const codigoDelEnlace = () => location.hash.match(/^#sala-([a-z0-9]{8})$/)?.[1] ?? null;

export function conectar(codigo: string, rol: 'anfitrion' | 'invitado', alEstado: (e: 'esperando' | 'conectando') => void): Promise<Lazo> {
	return new Promise((listo, falla) => {
		const url = new URL(`sala/${codigo}?rol=${rol}`, new URL(import.meta.env.BASE_URL, location.href));
		url.protocol = url.protocol.replace('http', 'ws');
		let pc: RTCPeerConnection | null = null, ws: WebSocket, hecho = false, reloj = 0;
		const pendientes: RTCIceCandidateInit[] = [];
		const fallar = (m: string) => {
			if (hecho) return;
			hecho = true;
			clearTimeout(reloj);
			pc?.close();
			ws?.close();
			falla(new Error(m));
		};
		try {
			ws = new WebSocket(url);
		} catch {
			return fallar('Aquí no se puede abrir una sala. Prueba desde la web de Noctara.');
		}
		const decir = (m: object) => ws.readyState === 1 && ws.send(JSON.stringify(m));
		const lazoDe = (canal: RTCDataChannel) => {
			canal.onopen = () => {
				hecho = true;
				clearTimeout(reloj);
				ws.close();
				let cerrado = false;
				// Oyentes en variables, no en propiedades del lazo: Rollup borraba la llamada a la función vacía
				// de arranque y en producción nadie se enteraba de la desconexión.
				let oyentes: { mensaje: (m: Mensaje) => void; cierre: (m: string) => void } | null = null;
				const cola: Mensaje[] = [];
				let ultimo = Date.now();
				const irse = () => lazo.enviar({ t: 'adios' });
				const soltar = () => { cerrado = true; clearInterval(guardia); removeEventListener('pagehide', irse); };
				const cerrar = (m: string) => { if (!cerrado) { soltar(); pc?.close(); oyentes?.cierre(m); } };
				// Si el otro se apaga sin avisar, el silencio lo delata.
				const guardia = setInterval(() => Date.now() - ultimo > 15000 && cerrar('Se perdió la conexión con tu amigo.'), 1000);
				addEventListener('pagehide', irse);
				const lazo: Lazo = {
					enviar: (m) => { if (canal.readyState === 'open') canal.send(JSON.stringify(m)); },
					cerrar: () => { irse(); soltar(); setTimeout(() => pc?.close(), 200); },
					escuchar(mensaje, cierre) { oyentes = { mensaje, cierre }; cola.splice(0).forEach(mensaje); }
				};
				canal.onmessage = (e) => { ultimo = Date.now(); const m = JSON.parse(e.data) as Mensaje; if (m.t === 'adios') cerrar('Tu amigo salió de la partida.'); else if (oyentes) oyentes.mensaje(m); else cola.push(m); };
				canal.onclose = () => cerrar('Se cortó la conexión con tu amigo.');
				listo(lazo);
			};
		};
		const preparar = () => {
			alEstado('conectando');
			pc = new RTCPeerConnection({ iceServers: ICE });
			pc.onicecandidate = (e) => e.candidate && decir({ hielo: e.candidate });
			pc.onconnectionstatechange = () => pc?.connectionState === 'failed' && fallar('Tu red y la de tu amigo no dejaron conectarse directo. Prueben con otra red.');
			reloj = window.setTimeout(() => fallar('La conexión tardó demasiado. Prueben con otra red.'), 20000);
			return pc;
		};
		ws.onopen = () => alEstado(rol === 'anfitrion' ? 'esperando' : 'conectando');
		ws.onerror = () => fallar('No se pudo abrir la sala. Revisa tu conexión.');
		ws.onclose = () => fallar('La sala se cerró antes de conectar.');
		ws.onmessage = async (ev) => {
			try {
				const m = JSON.parse(ev.data);
				if (m.sala === 'llena') return fallar('Esa sala ya está completa.');
				if (m.sala === 'vacia') return fallar('Esa sala ya no existe. Pide un enlace nuevo.');
				if (m.sala === 'llego') {
					const c = preparar();
					lazoDe(c.createDataChannel('noctara'));
					await c.setLocalDescription(await c.createOffer());
					decir({ trato: c.localDescription });
				} else if (m.trato) {
					const c = pc ?? preparar();
					c.ondatachannel = (e) => lazoDe(e.channel);
					await c.setRemoteDescription(m.trato);
					for (const h of pendientes.splice(0)) await c.addIceCandidate(h);
					if (m.trato.type === 'offer') {
						await c.setLocalDescription(await c.createAnswer());
						decir({ trato: c.localDescription });
					}
				} else if (m.hielo) {
					if (pc?.remoteDescription) await pc.addIceCandidate(m.hielo);
					else pendientes.push(m.hielo);
				}
			} catch {
				fallar('No se pudo completar la conexión.');
			}
		};
	});
}

// ── Estado comprimido ──────────────────────────────────────────────────────────
const RASGOS_ELITE = Object.keys(ELITES) as RasgoElite[];
const AURAS = Object.keys(ELEMENTOS) as Elemento[];
const FASES: Fase[] = ['nace', 'camina', 'avisa', 'embiste', 'salta', 'descansa'];
const r1 = (n: number) => Math.round(n * 10) / 10, r2 = (n: number) => Math.round(n * 100) / 100;
/** Lo que el invitado necesita ver. Los bichos van como listas cortas porque son casi todo el peso. */
export function empacar(p: Partida, eventos: Evento[]) {
	return {
		...p, porNacer: [], suelo: [], eventos,
		heroes: p.heroes.map((h) => ({ ...h, marcas: {} })),
		bichos: p.bichos.map((b) => [
			b.id, ESPECIES.indexOf(b.especie), r1(b.x), r1(b.y), r2(b.vida / b.vidaMax), FASES.indexOf(b.fase), r2(b.reloj), r2(b.dir),
			(b.destello > 0 ? 1 : 0) | (b.lento > 0 ? 2 : 0) | (b.aturdido > 0 ? 4 : 0) | (b.ardor > 0 ? 8 : 0) | (b.auraReloj > 0 && b.aura ? (AURAS.indexOf(b.aura) + 1) << 4 : 0),
			b.elite.map((e) => RASGOS_ELITE.indexOf(e)).reduce((n, k) => n | (1 << k), 0), r1(b.aspira)
		]),
		balas: p.balas.map((b) => ({ ...b, x: r1(b.x), y: r1(b.y), vx: r1(b.vx), vy: r1(b.vy), tocados: [] })),
		marcas: p.marcas.map((m) => ({ ...m, x: r1(m.x), y: r1(m.y), reloj: r2(m.reloj) }))
	};
}
export function desempacar(q: ReturnType<typeof empacar>): Partida {
	return {
		...q,
		bichos: q.bichos.map(([id, e, x, y, vida, f, reloj, dir, x4, el, asp]): Bicho => ({
			id, especie: ESPECIES[e], x, y, ex: 0, ey: 0, vida, vidaMax: 1, fase: FASES[f], reloj, dir,
			destello: x4 & 1, lento: x4 & 2, aturdido: x4 & 4, ardor: x4 & 8, aura: AURAS[(x4 >> 4) - 1] ?? null, auraReloj: x4 >> 4, aspira: asp, prisa: 0, elite: RASGOS_ELITE.filter((_, k) => el & (1 << k)), ardorDano: 0, yaPego: false, espera: 0, turno: 0, lanzado: 0, lanzadoPor: -1, postura: 0
		}))
	};
}
