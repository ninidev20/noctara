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

// ── La sala que quedó esperando ──
// Al salir a mandar el enlace, el teléfono puede cerrar la página para ahorrar memoria. Lo de aquí dura
// lo que la pestaña: al volver se reabre la misma sala, con el mismo enlace.
const ESPERA = 'noctara.sala', DURA = 30 * 60_000;
export function recordarSala(s: { codigo: string; personaje: Personaje } | null) {
	try {
		if (s) sessionStorage.setItem(ESPERA, JSON.stringify({ ...s, cuando: Date.now() }));
		else sessionStorage.removeItem(ESPERA);
	} catch { /* Sin almacenamiento, solo se pierde la comodidad. */ }
}
export function salaPendiente(): { codigo: string; personaje: Personaje } | null {
	try {
		const s = JSON.parse(sessionStorage.getItem(ESPERA) ?? 'null') as { codigo: string; personaje: Personaje; cuando: number } | null;
		return s && /^[a-z0-9]{8}$/.test(s.codigo) && Date.now() - s.cuando < DURA ? s : null;
	} catch {
		return null;
	}
}
/** Quién es esta pestaña ante la sala: al reconectarse ocupa su propio lugar y no el de otro. */
function ficha(): string {
	try {
		const ya = sessionStorage.getItem('noctara.ficha') ?? codigoNuevo();
		sessionStorage.setItem('noctara.ficha', ya);
		return ya;
	} catch {
		return codigoNuevo();
	}
}

/** `alto` corta la espera sin avisar, cuando quien juega cancela. */
export function conectar(codigo: string, rol: 'anfitrion' | 'invitado', alEstado: (e: 'esperando' | 'conectando' | 'ausente') => void, alto: AbortSignal): Promise<Lazo> {
	return new Promise((listo, falla) => {
		const yo = ficha(), url = new URL(`sala/${codigo}?rol=${rol}&yo=${yo}`, new URL(import.meta.env.BASE_URL, location.href));
		url.protocol = url.protocol.replace('http', 'ws');
		let pc: RTCPeerConnection | null = null, ws: WebSocket, hecho = false, reloj = 0, reintento = 0, caidas = 0;
		let pendientes: RTCIceCandidateInit[] = [];
		const terminar = () => {
			hecho = true;
			clearTimeout(reloj);
			clearTimeout(reintento);
			clearTimeout(limite);
			document.removeEventListener('visibilitychange', alVolver);
			alto.removeEventListener('abort', cortar);
		};
		const fallar = (m: string) => {
			if (hecho) return;
			terminar();
			pc?.close();
			ws?.close();
			falla(new Error(m));
		};
		const cortar = () => fallar('');
		// Nadie espera para siempre.
		const limite = window.setTimeout(() => fallar('Tu amigo no llegó. Abre otra sala y mándale el enlace nuevo.'), DURA);
		const decir = (m: object) => ws.readyState === 1 && ws.send(JSON.stringify(m));
		// El teléfono congela o corta la conexión de una página escondida sin avisar: al volver se abre otra.
		const alVolver = () => { if (!document.hidden && !hecho && pc?.connectionState !== 'connecting') { caidas = 0; abrir(); } };
		const lazoDe = (canal: RTCDataChannel) => {
			canal.onopen = () => {
				terminar();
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
			clearTimeout(reloj);
			// Si el otro se reconectó, el intento anterior ya no sirve.
			if (pc) { pc.onconnectionstatechange = pc.onicecandidate = null; pc.close(); pendientes = []; }
			pc = new RTCPeerConnection({ iceServers: ICE });
			pc.onicecandidate = (e) => e.candidate && decir({ hielo: e.candidate });
			pc.onconnectionstatechange = () => pc?.connectionState === 'failed' && fallar('Tu red y la de tu amigo no dejaron conectarse directo. Prueben con otra red.');
			reloj = window.setTimeout(() => fallar('La conexión tardó demasiado. Prueben con otra red.'), 20000);
			return pc;
		};
		const abrir = () => {
			clearTimeout(reintento);
			const vieja = ws;
			try {
				ws = new WebSocket(url);
			} catch {
				return fallar('Aquí no se puede abrir una sala. Prueba desde la web de Noctara.');
			}
			vieja?.close();
			const esta = ws;
			ws.onopen = () => { if (esta === ws) alEstado(rol === 'anfitrion' ? 'esperando' : 'conectando'); };
			ws.onclose = () => {
				if (hecho || esta !== ws || pc?.connectionState === 'connected') return;
				if (++caidas > 6) return fallar('No se pudo abrir la sala. Revisa tu conexión.');
				reintento = window.setTimeout(abrir, Math.min(8000, 500 * 2 ** caidas));
			};
			ws.onmessage = (ev) => { if (esta === ws && !hecho) void recibir(ev.data); };
		};
		const recibir = async (dato: string) => {
			try {
				const m = JSON.parse(dato);
				caidas = 0;
				if (m.sala === 'llena') return fallar('Esa sala ya está completa.');
				if (m.sala === 'espera') {
					clearTimeout(reloj);
					reloj = window.setTimeout(() => fallar('Tu amigo no volvió. Pídele un enlace nuevo.'), 5 * 60_000);
					return alEstado('ausente');
				}
				if (m.sala === 'llego') {
					const c = preparar();
					lazoDe(c.createDataChannel('noctara'));
					await c.setLocalDescription(await c.createOffer());
					if (c === pc) decir({ trato: c.localDescription });
				} else if (m.trato) {
					const c = m.trato.type === 'offer' ? preparar() : pc;
					if (!c) return;
					c.ondatachannel = (e) => lazoDe(e.channel);
					await c.setRemoteDescription(m.trato);
					for (const h of pendientes.splice(0)) await c.addIceCandidate(h).catch(() => {});
					if (m.trato.type === 'offer') {
						await c.setLocalDescription(await c.createAnswer());
						if (c === pc) decir({ trato: c.localDescription });
					}
				} else if (m.hielo) {
					// Un candidato de un intento viejo no debe tumbar el nuevo.
					if (pc?.remoteDescription) await pc.addIceCandidate(m.hielo).catch(() => {});
					else pendientes.push(m.hielo);
				}
			} catch {
				// Pasa si el otro se reconectó a la mitad: manda la sala, que vuelve a presentarlos.
				if (!pc || pc.connectionState === 'failed') fallar('No se pudo completar la conexión.');
			}
		};
		document.addEventListener('visibilitychange', alVolver);
		alto.addEventListener('abort', cortar);
		abrir();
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
