// El puente entre el motor (canvas) y la interfaz (Svelte): modos, bucle y lo que se enseña.
import { conAmigos } from '../juego/amigos';
import { empezoPartida } from '../juego/latido';
import { Controles } from '../juego/controles';
import { avisar as avisarCuenta } from '../juego/cuenta';
import { Director } from '../juego/director';
import { Escena } from '../juego/escena';
import { Mano } from '../juego/mano';
import { arteListo } from '../juego/figuras';
import { ACCIONES, cargar, guardar, hoy, juntar, LOGROS, recuerdos, retoDe, nombreTecla, porAbrir, recordar, teclaDe, type Accion, type Ajustes, type Guardado } from '../juego/guardado';
import { recordarSala, salaPendiente, codigoDelEnlace, codigoNuevo, conectar, desempacar, empacar, enlaceDe, type Lazo } from '../juego/red';
import { despertar, fanfarria, musica, ponerVolumen, sonar } from '../juego/sonido';
import { buscarCuenta, DEMO, RECREO, sincronizar, subir, type Cuenta, type Tienda } from '../juego/tienda';
import { ARMAS, ELEMENTOS, ENCUENTROS, nombrePieza, PACTOS, type ClaseEncuentro, type Pacto, REACCIONES, PERSONAJES, RASGOS, ZONAS, OLAS_POR_ZONA, zonaDe, type Hechizo, type Material, type Personaje, type Sitio } from '../nucleo/datos';
import { corto } from '../nucleo/numeros';
import { caidaEn, type Paso } from '../nucleo/pasos';
import {
	armaInicial, formaHeroe, vidaMaxima, ayudaDe, CARGA, DT, moverHeroe, nombreOficio, nuevaPartida, nuevoHeroe, numeroDon, obedecer, OFICIOS, paso, QUIETO, recargaHechizo, titulo,
	type Arma, type Botin, type Entrada, type Evento, type Heroe, type Oferta, type Oficio, type Orden, type Partida, type Prenda
} from '../nucleo/simulacion';

export type Modo = 'ajustes' | 'landing' | 'elegir' | 'sala' | 'jugando' | 'pausa' | 'grimorio' | 'hoja' | 'taller' | 'amanece' | 'fin' | 'demo';
export interface Vista {
	vida: number; vidaMax: number; ola: number; bichos: number; caido: boolean;
	arma: Arma; cerca: Arma | Prenda | null; portal: boolean; puerta: Pacto | null; pacto: Pacto | null; encuentro: ClaseEncuentro | null; sitio: Sitio | null; lugar: Partida['lugar'];
	/** Lo que miran los paneles; es el héroe de verdad, no una copia. */
	heroe: Heroe; oro: number; don: number; olaMax: number; tienda: Oferta[]; sueltas: Botin[]; piso: number; ruta: number[];
	hechizos: (Hechizo | null)[]; recargas: number[]; esquive: number; carga: number; piezas: Heroe['piezas'];
	oficios: { oficio: Oficio; puntos: number; ayuda: number }[];
	jefe: { nombre: string; vida: number } | null;
	amigo: { nombre: string; vida: number; caido: boolean } | null;
}
/** Lo que se enseña en la primera partida; cada paso se cierra haciéndolo. */
const GUIA = ['mover', 'pegar', 'tres', 'esquivar', 'hechizo', 'cargar', 'remate'] as const;
export type PasoGuia = (typeof GUIA)[number];
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Juego {
	modo = $state<Modo>('landing');
	vista = $state.raw<Vista | null>(null);
	landing = $state.raw({ horda: 0, ola: 1, golpe: 0, avance: 0 });
	anuncio = $state.raw<{ texto: string; sub: string; n: number } | null>(null);
	avisos = $state.raw<{ id: number; texto: string; color: string }[]>([]);
	resumen = $state.raw<{ titulo: string; texto: string; guarda: string[]; logros: string[]; reto: boolean; ascendio: boolean; abiertos: Personaje[]; record: boolean } | null>(null);
	guardado = $state.raw(cargar());
	/** El logro que se está celebrando; si caen varios, hacen fila. */
	logro = $state.raw<{ id: string; nombre: string; nota: string } | null>(null);
	private filaLogros: { id: string; nombre: string; nota: string }[] = [];
	private deEstaVida: string[] = [];
	private vueltas = 0;
	/** Materiales recién recogidos, para el letrero de la orilla. */
	ganado = $state.raw<{ material: Material; n: number; hasta: number }[]>([]);
	sitio = $state<Sitio | null>(null);
	copiado = $state(false);
	/** Renacer recordándolo todo, si ya se ganó. */
	ascender = $state(false);
	palanca = $state.raw({ x: 0, y: 0, mx: 0, my: 0, viva: false });
	tienda = $state.raw<Tienda | null>(null);
	/** La cuenta NiniDev20 de quien juega, si entró. */
	cuenta = $state.raw<Cuenta | null>(null);
	/** Si las cuentas ya abrieron: antes no se ofrecen. */
	conCuentas = $state(false);
	/** Código de la sala a la que invitaron a esta persona. */
	invitacion = $state<string | null>(codigoDelEnlace());
	enlace = $state('');
	/** Llegó desde su lista de amigos: escoge personaje y abre la sala. */
	paraAmigos = $state(false);
	estadoSala = $state('');
	fallaSala = $state('');
	enLinea = $state(false);
	guia = $state<PasoGuia | null>(null);
	private antesDeAjustes: Modo = 'pausa';

	readonly controles = new Controles();
	private readonly mano = new Mano();
	private escena!: Escena;
	private director = new Director();
	private partida: Partida = this.director.partida;
	private yo = 0;
	private lazo: Lazo | null = null;
	private intento = 0;
	private alto?: AbortController;
	private entradaAmigo: Entrada = { ...QUIETO };
	private llegada: Partida | null = null;
	private porEnviar: Evento[] = [];
	private tics = 0;
	private scrollAntes = 0;
	private golpeLanding = 0;
	private reloj = 0;
	private avisoId = 0;
	private subida = 0;
	private ultimaSubida = 0;

	get completa() { return !this.tienda || !!this.cuenta?.comprado; }
	disponible(p: Personaje) { return this.guardado.abiertos.includes(p) && (this.completa || DEMO.personajes.includes(p)); }

	/** Suma este navegador a los totales anónimos, una sola vez por paso. */
	contar(paso: Paso) {
		if (!this.guardado.ajustes.contar || this.guardado.contado.includes(paso)) return;
		this.guardado = { ...this.guardado, contado: [...this.guardado.contado, paso] };
		guardar(this.guardado);
		avisarCuenta(paso);
	}

	arrancar(lienzo: HTMLCanvasElement) {
		this.escena = new Escena(lienzo, calma);
		this.controles.alPausar = () => (this.modo === 'pausa' ? this.seguir() : this.pausar());
		this.controles.alGrimorio = () => (this.modo === 'grimorio' ? this.seguir() : this.abrirGrimorio());
		this.controles.alHoja = () => (this.modo === 'hoja' ? this.seguir() : this.abrirHoja());
		this.controles.alTocar = (x, y, dedo) => this.modo === 'jugando' && !this.partida.terminada && this.mano.tocar(this.partida, this.yo, this.punto(x, y, dedo), dedo);
		this.aplicar();
		if (this.invitacion) this.modo = 'elegir';
		else if (conAmigos()) { this.paraAmigos = true; this.modo = 'elegir'; }
		else { const s = salaPendiente(); if (s) void this.abrirSala(s.personaje in PERSONAJES ? s.personaje : 'humano', s.codigo); }
		if (this.guardado.estreno && this.guardado.estreno !== hoy()) this.contar('vuelve');
		if (!this.guardado.estreno) this.guardado = { ...this.guardado, estreno: hoy() };
		this.contar('abre');
		void this.buscarCuenta();
		// Al volver con «atrás» la página revive tal como estaba: pudo entrar o salir de su cuenta.
		window.addEventListener('pageshow', (e) => { if (e.persisted) void this.buscarCuenta(); });
		addEventListener('scroll', () => this.leerScroll(), { passive: true });
		// Una partida que empezó sola, al volver a la página, suena con el primer toque.
		addEventListener('pointerdown', () => this.enPartida && despertar(), { passive: true });
		addEventListener('resize', () => { this.escena.medir(); this.enfocar(); });
		addEventListener('hashchange', () => { const c = codigoDelEnlace(); if (c && !this.lazo) { this.invitacion = c; this.modo = 'elegir'; } });
		document.addEventListener('visibilitychange', () => {
			if (!document.hidden) return;
			this.pausar();
			if (this.subida) void this.subirYa();
			// Al esconder la pestaña el bucle se detiene: que el héroe no siga corriendo solo.
			if (this.lazo && this.yo === 1) this.lazo.enviar({ t: 'e', e: QUIETO });
		});
		window.addEventListener('keydown', (e) => {
			// El Tab que abrió el grimorio no debe cerrarlo en el mismo instante.
			if (e.defaultPrevented) return;
			if (e.code !== 'Escape' && e.code !== 'KeyP' && !(e.code === 'Tab' && this.modo === 'grimorio')) return;
			if (this.modo === 'ajustes') { if (e.code === 'Escape') this.cerrarAjustes(); }
			else if (['pausa', 'grimorio', 'hoja', 'taller', 'amanece'].includes(this.modo)) { e.preventDefault(); this.seguir(); }
			else if (this.modo === 'jugando') this.pausar();
		});
		this.enfocar();
		let antes = performance.now(), sobra = 0, congelado = 0, sinPintar = 0, letrero = 0;
		const cuadro = (ahora: number) => {
			// Se pide primero: si un cuadro falla, el siguiente llega igual.
			requestAnimationFrame(cuadro);
			const dt = Math.min(0.1, (ahora - antes) / 1000);
			antes = ahora;
			// Con un amigo conectado la partida no se detiene en los menús.
			const corre = ['landing', 'elegir', 'sala', 'jugando'].includes(this.modo) || (this.modo === 'ajustes' && !this.enPartida) || (this.enLinea && this.modo !== 'fin');
			if (corre) {
				const quieto = congelado > 0;
				let tics = 0;
				if (quieto) congelado -= dt;
				else sobra += dt;
				// Tras un tirón largo se perdona lo atrasado: alcanzarlo todo de golpe sería otro tirón.
				if (sobra > DT * 4) sobra = DT * 4;
				while (sobra >= DT) {
					sobra -= DT;
					tics++;
					const pausa = this.tic();
					if (pausa && !calma && !this.enLinea) { congelado = pausa; sobra = 0; }
				}
				sinPintar += dt;
				// En pantallas de 90 o 120 Hz no se repite un dibujo que no cambió: el teléfono se calienta y se frena.
				if (!tics && !quieto) return;
				this.escena.dibujar(this.partida, sinPintar);
				sinPintar = 0;
				if (this.enPartida) musica(this.partida.lugar !== 'noche' ? 0 : zonaDe(this.partida.ola, this.partida.ruta), this.partida.bichos.some((b) => RASGOS[b.especie].jefe));
				this.moverPalanca();
				// Los letreros cambian veinte veces por segundo; lo demás lo pinta el lienzo.
				if (ahora - letrero > 48) { letrero = ahora; this.mostrar(); }
			}
		};
		requestAnimationFrame(cuadro);
	}

	private get enPartida() { return ['jugando', 'pausa', 'grimorio', 'hoja', 'taller', 'amanece', 'fin', 'demo'].includes(this.modo) || (this.modo === 'ajustes' && this.antesDeAjustes === 'pausa'); }

	/** Un punto de la pantalla, en el mundo. El blanco más chico es de 28 px con ratón y de 48 con el dedo. */
	private punto(x: number, y: number, dedo: boolean) { return { ...this.escena.mundo(x, y), minimo: (dedo ? 48 : 28) / this.escena.escala }; }

	private tic(): number {
		if (!this.enPartida) {
			this.director.tic();
			for (const e of this.partida.eventos) if (e.tipo === 'golpe') this.golpeLanding = Math.max(this.golpeLanding, e.dano);
			return this.escena.recibir(this.partida);
		}
		const p = this.partida;
		const mia = this.modo === 'jugando' ? this.controles.leer(p, this.escena) : { ...QUIETO, orden: this.modo === 'grimorio' || this.modo === 'taller' ? this.controles.leer(p, this.escena).orden : null };
		if (this.modo === 'jugando') {
			const r = this.controles.puntero, s = this.mano.guiar(p, this.yo, mia, r && this.punto(r.x, r.y, false));
			this.escena.senalada = this.mano.senalada;
			this.controles.manito(!!this.mano.apuntada);
			if (s) { this.sitio = s; this.abrir('taller'); }
		}
		if (this.lazo && this.yo === 1) return this.ticInvitado(mia);
		paso(p, this.lazo ? [mia, this.entradaAmigo] : [mia]);
		if (this.lazo) {
			// Lo que se pide una vez se consume; el movimiento sigue hasta que llegue otro.
			this.entradaAmigo = { ...this.entradaAmigo, esquivar: false, tomar: false, cosa: null, hechizo: -1, orden: null };
			this.porEnviar.push(...p.eventos);
			if (++this.tics % 3 === 0) this.lazo.enviar({ t: 'p', p: empacar(p, this.porEnviar.splice(0)) });
		}
		this.atender(p.eventos);
		return this.escena.recibir(p);
	}

	/** El invitado manda sus entradas, mueve a su héroe sin esperar y va alcanzando lo que dice el anfitrión. */
	private ticInvitado(mia: Entrada): number {
		this.lazo!.enviar({ t: 'e', e: mia });
		const p = this.partida;
		p.eventos = [];
		if (this.llegada) {
			const q = this.llegada, antes = new Map(p.bichos.map((b) => [b.id, b]));
			this.llegada = null;
			for (const b of q.bichos) {
				const a = antes.get(b.id);
				if (a && Math.hypot(a.x - b.x, a.y - b.y) < 60) { b.ex = b.x; b.ey = b.y; b.x = a.x; b.y = a.y; } else { b.ex = b.x; b.ey = b.y; }
			}
			q.heroes.forEach((h, i) => {
				const a = p.heroes[i];
				if (!a) return;
				const lejos = Math.hypot(a.x - h.x, a.y - h.y);
				const k = lejos > 70 ? 1 : i === this.yo ? 0.12 : 0.4;
				h.x = a.x + (h.x - a.x) * k;
				h.y = a.y + (h.y - a.y) * k;
				if (i === this.yo && !h.caido) { h.vx = a.vx; h.vy = a.vy; h.mira = a.mira; }
			});
			this.partida = q;
			this.atender(q.eventos);
		} else for (const v of p.balas) { v.x += v.vx * DT; v.y += v.vy * DT; }
		const q = this.partida;
		q.tiempo += DT;
		for (const b of q.bichos) { b.x += (b.ex - b.x) * 0.3; b.y += (b.ey - b.y) * 0.3; }
		const yo = q.heroes[this.yo];
		if (mia.mira !== null) yo.mira = mia.mira;
		if (!yo.caido) moverHeroe(yo, mia);
		return this.escena.recibir(q);
	}

	private atender(eventos: Evento[]) {
		sonar(eventos, this.yo);
		this.ensenar(eventos);
		for (const e of eventos) {
			if (e.tipo === 'ola') {
				const z = zonaDe(e.ola, this.partida.ruta);
				const entra = (e.ola - 1) % OLAS_POR_ZONA === 0;
				this.anunciar(`Ola ${e.ola}`, entra ? `${ZONAS[z].nombre}. ${ZONAS[z].aviso}` : this.partida.encuentro ? `Hay algo cerca: ${ENCUENTROS[this.partida.encuentro.clase].nombre.toLowerCase()}` : '');
				this.guardarOla(e.ola);
				for (const [ola, paso] of [[3, 'ola3'], [5, 'ola5'], [10, 'ola10'], [20, 'ola20']] as const) if (e.ola >= ola) this.contar(paso);
				if (!this.completa && this.yo === 0) {
					// Que sea una meta y no una emboscada.
					if (e.ola === DEMO.aviso) this.avisar(`La demo llega hasta vencer al jefe de la ola ${DEMO.ola}.`, '#ffd34d');
					if (e.ola > DEMO.ola) this.acabarDemo();
				}
			} else if (e.tipo === 'jefe') this.anunciar(RASGOS[e.especie].nombre, 'Jefe');
			else if (e.tipo === 'jefeCae') this.anunciar(`Cayó ${RASGOS[e.especie].nombre.replace(/^E/, 'e').replace(/^L/, 'l')}`, 'Recoge lo que dejó');
			else if (e.tipo === 'pieza' && e.h === this.yo) this.avisar(`Pieza nueva: ${nombrePieza(e.pieza)}. Úsala en el grimorio.`, '#e08bff');
			else if (e.tipo === 'caido' && this.partida.heroes.length > 1) this.avisar(e.h === this.yo ? 'Caíste. Tu amigo puede levantarte.' : 'Tu amigo cayó. Párate a su lado.', '#ff6a55');
			else if (e.tipo === 'material' && e.h === this.yo) {
				const ya = this.ganado.find((g) => g.material === e.material), ahora = performance.now();
				this.ganado = [...this.ganado.filter((g) => g !== ya && g.hasta > ahora), { material: e.material, n: (ya && ya.hasta > ahora ? ya.n : 0) + e.n, hasta: ahora + 2600 }].slice(-5);
			}
			else if (e.tipo === 'marca' && e.h === this.yo) this.avisar(`${nombreOficio(e.oficio)} ${e.puntos}: pasaste la mejor de tus vidas.`, '#ffd34d');
			else if (e.tipo === 'reaccion' && !this.guardado.reacciones.includes(e.cual)) {
				const x = REACCIONES[e.cual];
				this.guardado = { ...this.guardado, reacciones: [...this.guardado.reacciones, e.cual] };
				guardar(this.guardado);
				this.anunciar(x.nombre, `${ELEMENTOS[x.de[0]].nombre} y ${ELEMENTOS[x.de[1]].nombre.toLowerCase()}. Quedó en tu grimorio.`);
			}
			else if (e.tipo === 'portal') this.anunciar(this.partida.puertas.length ? 'Tres caminos' : 'Se abrió un portal', this.partida.puertas.length ? 'Toca el portal al pueblo, o una puerta que da y cobra' : 'Tócalo para volver al pueblo, o quédate por más');
			else if (e.tipo === 'piso') this.anunciar(e.bien ? `Piso ${e.piso} vencido` : 'El arma se quedó adentro', e.bien ? 'Tu arma pega 16 % más. Sal, o sigue bajando.' : `Caíste en el piso ${e.piso}`);
			else if (e.tipo === 'robo' && e.h === this.yo) this.avisar(`Te robaron ${e.oro} de oro. ¡Que no se escape!`, '#ffd34d');
			else if (e.tipo === 'amanece') { this.contar('final'); setTimeout(() => this.amanecer(), 2600); }
			else if (e.tipo === 'pacto') this.anunciar(PACTOS[e.cual].nombre, `Hasta el próximo jefe: ${PACTOS[e.cual].promete}, pero ${PACTOS[e.cual].cobra}`);
			else if (e.tipo === 'encuentro') this.avisar(e.clase === 'cofre' ? '¡Era una trampa! Pero el premio es de verdad.' : e.clase === 'altar' ? 'El altar quedó satisfecho.' : e.bien ? 'Pues sí era buena persona.' : 'Salió corriendo con tu oro.', '#ffd34d');
			else if (e.tipo === 'llega') {
				if (e.lugar === 'arma') { this.anunciar('Adentro del arma', this.partida.heroes[0].arma.nombre); continue; }
				if (e.lugar === 'pueblo' && !eventos.some((x) => x.tipo === 'piso')) this.anunciar('El pueblo', 'Toca un puesto para abrirlo, y el portal para salir');
				this.guardarOla(Math.max(2, this.partida.ola));
			}
			else if (e.tipo === 'fin') setTimeout(() => this.terminar(), 1000);
		}
	}
	private anunciar(texto: string, sub: string) {
		this.anuncio = { texto, sub, n: (this.anuncio?.n ?? 0) + 1 };
		clearTimeout(this.reloj);
		this.reloj = window.setTimeout(() => (this.anuncio = null), 2000);
	}
	private avisar(texto: string, color: string) {
		const id = ++this.avisoId;
		this.avisos = [...this.avisos.slice(-2), { id, texto, color }];
		setTimeout(() => (this.avisos = this.avisos.filter((a) => a.id !== id)), 4500);
	}

	/** Los logros saltan en el momento, no al morir. */
	private revisarLogros() {
		const p = this.partida, h = p.heroes[this.yo], g = this.guardado;
		if (!h || p.terminada) return;
		const nuevos = Object.keys(LOGROS).filter((k) => !g.logros.includes(k) && LOGROS[k].cumple(p, h, g));
		if (!nuevos.length) return;
		this.deEstaVida.push(...nuevos);
		this.anotar({ ...g, logros: [...g.logros, ...nuevos] });
		this.filaLogros.push(...nuevos.map((id) => ({ id, ...LOGROS[id] })));
		const total = Object.keys(LOGROS).length;
		if (this.guardado.logros.length === total) this.filaLogros.push({ id: 'platino', nombre: 'Platino', nota: `Los ${total} logros de Noctara. Se acabó: eres la noche.` });
		if (!this.logro) this.celebrar();
	}
	private celebrar() {
		this.logro = this.filaLogros.shift() ?? null;
		if (!this.logro) return;
		fanfarria();
		setTimeout(() => this.celebrar(), 4200);
	}

	private moverPalanca() {
		const { palanca: t } = this.controles, a = this.palanca, viva = t.id !== -1;
		if (this.enPartida && (a.viva !== viva || (viva && (a.x !== t.x || a.y !== t.y || a.mx !== t.mx || a.my !== t.my)))) this.palanca = { x: t.x, y: t.y, mx: t.mx, my: t.my, viva };
	}
	private mostrar() {
		const p = this.partida;
		if (this.modo === 'landing') {
			this.landing = { horda: p.bichos.length, ola: this.director.nivel, golpe: this.golpeLanding, avance: this.director.avance };
			return;
		}
		if (!this.enPartida) return;
		// Dos veces por segundo sobra.
		if (++this.vueltas % 10 === 0) this.revisarLogros();
		const h = p.heroes[this.yo], o = p.heroes[1 - this.yo];
		const j = p.bichos.find((b) => RASGOS[b.especie].jefe), { foco } = this.mano;
		const usados: Oficio[] = [h.arma.tipo, ...new Set(h.hechizos.filter((s) => !!s).map((s) => s.e)), 'esquive', 'aguante'];
		if (this.ganado.length && this.ganado[0].hasta < performance.now()) this.ganado = this.ganado.filter((g) => g.hasta > performance.now());
		this.vista = {
			vida: h.vida, vidaMax: h.vidaMax, ola: Math.max(1, p.ola), bichos: p.bichos.length, caido: h.caido,
			arma: h.arma, cerca: ((b) => b?.arma ?? b?.prenda ?? null)(p.botin.find((b) => `botin:${b.id}` === foco?.clave)), portal: foco?.clase === 'portal', puerta: p.puertas.find((q) => `puerta:${q.pacto}` === foco?.clave)?.pacto ?? null, pacto: p.pacto?.cual ?? null, encuentro: foco?.clase === 'encuentro' ? (p.encuentro?.clase ?? null) : null, sitio: foco?.sitio ?? null, lugar: p.lugar,
			heroe: h, oro: h.oro, don: numeroDon(h.marcas), olaMax: p.olaMax, tienda: p.tienda, piso: p.piso, ruta: p.ruta, sueltas: p.lugar === 'pueblo' ? p.botin.filter((b) => b.de === this.yo && (b.arma || b.prenda)) : [],
			hechizos: h.hechizos, recargas: h.recargas.map((r, i) => (h.hechizos[i] ? Math.min(1, r / recargaHechizo(h, h.hechizos[i]!)) : 0)),
			esquive: Math.min(1, h.recargaEsquive / 0.85), carga: Math.min(1, h.carga / CARGA.llena), piezas: h.piezas,
			oficios: usados.map((x) => ({ oficio: x, puntos: h.practica[x], ayuda: ayudaDe(h.marcas, x, h.practica[x]) })),
			jefe: j ? { nombre: RASGOS[j.especie].nombre, vida: j.vida / j.vidaMax } : null,
			amigo: o ? { nombre: PERSONAJES[o.personaje].nombre, vida: o.vida / o.vidaMax, caido: o.caido } : null
		};
	}

	// ── Landing ──
	private leerScroll() {
		if (this.modo !== 'landing') return;
		const total = document.documentElement.scrollHeight - innerHeight;
		const d = this.director;
		if (total > 0) d.avance = Math.max(d.avance, Math.min(1, scrollY / total));
		d.empuje = Math.max(-1, Math.min(1, d.empuje + (scrollY - this.scrollAntes) / 260));
		this.scrollAntes = scrollY;
	}
	private enfocar() {
		this.escena.focoDeseado = this.enPartida ? { x: 0.5, y: 0.5 } : innerWidth <= 720 ? { x: 0.5, y: 0.3 } : { x: 0.7, y: 0.5 };
	}

	// ── Navegación ──
	elegir() { this.fallaSala = ''; this.modo = 'elegir'; }
	private entrar(p: Partida, yo: number) {
		despertar();
		this.partida = p;
		this.yo = this.escena.yo = yo;
		this.escena.limpiar();
		this.controles.soltar();
		this.mano.limpiar();
		this.controles.activo = true;
		this.resumen = null;
		this.deEstaVida = [];
		this.avisos = [];
		this.anuncio = null;
		this.guia = null;
		this.modo = 'jugando';
		this.contar('empieza');
		if (this.enLinea) this.contar('amigo');
		if (this.guardado.ajustes.contar) empezoPartida();
		this.enfocar();
		this.mostrar();
	}
	private ultimo: Personaje = 'humano';
	async jugar(personaje: Personaje) {
		await arteListo;
		this.ultimo = personaje;
		this.entrar(nuevaPartida((Math.random() * 2 ** 32) >>> 0, [this.nacer(personaje)]), 0);
		// Quien ya jugaba solo ve lo nuevo.
		if (!this.guardado.guia) this.guia = this.guardado.mejorOla ? 'cargar' : 'mover';
	}
	private nacer(raza: Personaje): Heroe {
		const h = nuevoHeroe(raza, { ...this.guardado.marcas[raza] });
		if (!this.ascender || !this.guardado.ascenso) return h;
		h.ascendido = true;
		Object.assign(h.practica, recuerdos(this.guardado));
		h.vida = h.vidaMax = vidaMaxima(h, 1);
		return h;
	}
	get reto() { return { fecha: hoy(), ...retoDe(hoy()), mejor: this.guardado.reto?.fecha === hoy() ? this.guardado.reto.ola : 0 }; }
	async jugarReto() {
		await arteListo;
		const r = this.reto, h = nuevoHeroe(r.raza);
		h.arma = armaInicial(r.arma);
		const p = nuevaPartida(r.semilla, [h]);
		p.reto = r.fecha;
		this.ultimo = r.raza;
		this.entrar(p, 0);
		this.anunciar('Reto del día', `${PERSONAJES[r.raza].nombre} con ${ARMAS[r.arma].nombre.toLowerCase()}, sin «???»`);
	}
	async compartirReto() {
		const texto = `Noctara, reto del ${this.reto.fecha}: llegué a la ola ${this.reto.mejor} con ${PERSONAJES[this.reto.raza].nombre} y ${ARMAS[this.reto.arma].nombre.toLowerCase()}. ${location.origin}${location.pathname}`;
		try {
			if (navigator.share) await navigator.share({ text: texto });
			else { await navigator.clipboard.writeText(texto); this.copiado = true; setTimeout(() => (this.copiado = false), 2500); }
		} catch { /* Se arrepintió de compartir. */ }
	}
	async continuar() {
		const p = this.guardado.pendiente;
		if (!p) return;
		await arteListo;
		if (!this.completa && p.ola > DEMO.ola) return this.elegir();
		this.ultimo = p.heroes[0].personaje;
		this.entrar(structuredClone(p), 0);
		this.anunciar(p.lugar === 'pueblo' ? 'El pueblo' : `Ola ${p.ola}`, 'Sigues donde quedaste');
	}
	otraVez() {
		if (this.lazo && this.yo === 0) {
			const [a, b] = this.partida.heroes;
			this.entrar(nuevaPartida((Math.random() * 2 ** 32) >>> 0, [nuevoHeroe(a.personaje, a.marcas), nuevoHeroe(b.personaje, b.marcas)]), 0);
		} else if (this.partida.reto) this.jugarReto();
		else this.jugar(this.ultimo);
	}
	pausar() {
		if (this.modo !== 'jugando' || this.partida.terminada) return;
		this.controles.activo = false;
		this.controles.soltar();
		this.mano.soltar();
		this.modo = 'pausa';
	}
	abrirGrimorio() { this.abrir('grimorio'); }
	abrirHoja() { this.abrir('hoja'); }
	private abrir(modo: 'grimorio' | 'hoja' | 'taller') {
		if ((this.modo !== 'jugando' && this.modo !== 'pausa') || this.partida.terminada) return;
		this.controles.activo = false;
		this.controles.soltar();
		this.mano.soltar();
		this.modo = modo;
	}
	seguir() {
		this.modo = 'jugando';
		this.controles.activo = true;
		(document.activeElement as HTMLElement | null)?.blur();
	}
	armar(hueco: number, h: Hechizo) { this.pedir({ hueco, hechizo: h }); }
	pedir(o: Orden) {
		if (this.lazo) return this.controles.pedir(o);
		// En solitario la partida está detenida: se cumple de una vez.
		const p = this.partida;
		p.eventos = [];
		obedecer(p, 0, o);
		this.atender(p.eventos);
		this.escena.recibir(p);
		p.eventos = [];
		if (p.lugar === 'pueblo') this.guardarOla(Math.max(2, p.ola));
		this.mostrar();
	}
	private terminar() {
		if (!this.partida.terminada || !['jugando', 'grimorio', 'hoja', 'taller', 'pausa', 'ajustes'].includes(this.modo)) return;
		this.cerrarVida();
		if (!this.lazo && this.guardado.ajustes.contar) avisarCuenta(caidaEn(this.partida.olaMax));
		this.modo = 'fin';
	}
	private cerrarVida(conservar = false) {
		const p = this.partida, h = p.heroes[this.yo];
		this.controles.activo = false;
		this.controles.soltar();
		const g = { ...this.guardado };
		const abiertos = porAbrir(g, p, h);
		const record = p.olaMax > g.mejorOla;
		if (p.reto) { if (g.reto?.fecha !== p.reto || p.olaMax > g.reto.ola) g.reto = { fecha: p.reto, ola: p.olaMax }; }
		else recordar(g, h);
		const logros = Object.keys(LOGROS).filter((k) => !g.logros.includes(k) && LOGROS[k].cumple(p, h, g));
		g.logros = [...g.logros, ...logros];
		logros.unshift(...this.deEstaVida.splice(0));
		const ascendio = !g.ascenso && !p.reto && p.jefes >= 3 && formaHeroe(h) === 2;
		g.ascenso ||= ascendio;
		g.abiertos = [...g.abiertos, ...abiertos];
		g.mejorOla = Math.max(g.mejorOla, p.olaMax);
		if (!this.lazo && !conservar && !p.reto && (this.completa || (g.pendiente?.ola ?? 0) <= DEMO.ola)) g.pendiente = null;
		this.anotar(g);
		const m = Math.floor(p.tiempo / 60), s = Math.floor(p.tiempo % 60);
		this.resumen = {
			titulo: titulo(h), abiertos, record, logros, reto: !!p.reto, ascendio,
			guarda: [...OFICIOS].filter((o) => h.practica[o]).sort((a, b) => h.practica[b] - h.practica[a]).slice(0, 5).map((o) => `${nombreOficio(o)} ${h.practica[o]}`),
			texto: `Eso fue lo que practicaste. Llegaste a la ola ${p.olaMax} en ${m ? `${m} min ` : ''}${s} s, con ${p.bajas} bajas y un golpe máximo de ${corto(p.mayorGolpe)}.`
		};
	}
	/** La Noche cayó: se cuenta el final, y quien quiera sigue sin fin. */
	private amanecer() {
		if (!this.enPartida || this.partida.terminada) return;
		if (this.lazo) return this.anunciar('Amanece', 'Vencieron a La Noche');
		if (!this.guardado.logros.includes('final')) { this.anotar({ ...this.guardado, logros: [...this.guardado.logros, 'final'] }); }
		this.controles.activo = false;
		this.controles.soltar();
		this.modo = 'amanece';
	}
	private guardarOla(ola: number) {
		// El reto se juega de una sentada.
		// Lo de adentro del arma se guarda al salir: así no se puede repetir la caída.
		if (this.lazo || ola < 2 || this.partida.reto || this.partida.lugar === 'arma') return false;
		// La partida que dejó la demo espera a la compra: otra demo no la pisa.
		if (!this.completa && ola <= DEMO.ola && (this.guardado.pendiente?.ola ?? 0) > DEMO.ola) return false;
		this.anotar({ ...this.guardado, pendiente: { ...structuredClone(this.partida), eventos: [] } });
		return true;
	}
	private acabarDemo() {
		// La partida queda guardada: con la clave se sigue desde aquí.
		this.cerrarVida(true);
		this.contar('finDemo');
		this.modo = 'demo';
	}
	volver() {
		this.intento++;
		this.alto?.abort();
		recordarSala(null);
		this.lazo?.cerrar();
		this.lazo = null;
		this.enLinea = false;
		this.controles.activo = false;
		this.partida = this.director.partida;
		this.yo = this.escena.yo = 0;
		this.escena.limpiar();
		this.invitacion = null;
		this.paraAmigos = false;
		if (location.hash) history.replaceState(null, '', location.pathname + location.search);
		this.modo = 'landing';
		this.enfocar();
		queueMicrotask(() => { scrollTo(0, 0); this.scrollAntes = 0; });
	}
	/** Guarda la partida tal como va, a media ola. */
	guardarYa() { return this.guardarOla(this.partida.lugar === 'pueblo' ? Math.max(2, this.partida.ola) : this.partida.ola); }
	/** Guarda lo que se pueda antes de irse a la web. Devuelve lo que se perdería, o nada. */
	alSalir(): string {
		const p = this.partida;
		if (this.enLinea) return this.modo === 'fin' ? 'Si sales, tu amigo se queda sin la sala.' : 'Estás jugando con un amigo. Si sales, se corta la partida que llevan juntos.';
		if (this.modo !== 'pausa' || this.guardarYa()) return '';
		if (p.reto) return 'El reto se juega de una sentada. Si sales, esta vuelta no cuenta.';
		if (p.lugar === 'arma') return 'Adentro del arma no se guarda. Si sales, sigues desde antes de entrar.';
		if (p.ola < 2) return 'Se empieza a guardar en la ola 2. Si sales ahora, pierdes esta vida.';
		return 'Tu partida guardada es la que espera el juego completo. Si sales, pierdes esta otra.';
	}
	/** Con Ctrl, rueda o parecido el enlace abre otra pestaña y aquí no pasa nada. */
	otraPestana = (e: MouseEvent) => e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0;
	/** Sigue el enlace a la web. Si falta subir algo a la cuenta, lo espera un momento: aquí ya está guardado. */
	async irse(e: MouseEvent) {
		if (this.otraPestana(e)) return;
		if (!this.lazo && !this.subida) return;
		e.preventDefault();
		if (this.lazo) this.volver();
		if (this.subida) await Promise.race([this.subirYa(), new Promise((r) => setTimeout(r, 1500))]);
		location.assign(RECREO);
	}
	// ── Ajustes ──
	abrirAjustes() { this.antesDeAjustes = this.modo === 'pausa' ? 'pausa' : 'elegir'; this.modo = 'ajustes'; }
	cerrarAjustes() { this.modo = this.antesDeAjustes; }
	ajustar(cambio: Partial<Ajustes>) {
		this.guardado = { ...this.guardado, ajustes: { ...this.guardado.ajustes, ...cambio } };
		guardar(this.guardado);
		this.aplicar();
	}
	/** Asigna una tecla. Si otra acción la usaba, se la cambian entre sí: ninguna queda sin tecla. */
	ponerTecla(accion: Accion, codigo: string) {
		const a = this.guardado.ajustes, teclas = { ...a.teclas };
		const otra = (Object.keys(ACCIONES) as Accion[]).find((x) => x !== accion && teclaDe(a, x) === codigo);
		if (otra) teclas[otra] = teclaDe(a, accion);
		teclas[accion] = codigo;
		this.ajustar({ teclas });
	}
	tecla(a: Accion) { return nombreTecla(teclaDe(this.guardado.ajustes, a)); }
	private aplicar() {
		const a = this.guardado.ajustes;
		ponerVolumen(a.efectos, a.musica);
		this.escena.sacudida = a.temblor;
		this.escena.numeros = a.numeros;
		this.controles.usar(a);
	}

	// ── Guía ──
	private ensenar(eventos: Evento[]) {
		if (!this.guia || this.lazo) return;
		const h = this.partida.heroes[0];
		// La horda no sale hasta que la persona se haya movido.
		if (this.guia === 'mover') this.partida.descanso = Math.max(this.partida.descanso, 0.6);
		const hecho: Record<PasoGuia, boolean> = {
			mover: Math.hypot(h.x, h.y) > 45,
			pegar: eventos.some((e) => e.tipo === 'golpe' && !!e.arma),
			tres: eventos.some((e) => e.tipo === 'golpe' && e.impacto > 0),
			esquivar: eventos.some((e) => e.tipo === 'esquive'),
			hechizo: eventos.some((e) => e.tipo === 'hechizo'),
			cargar: eventos.some((e) => e.tipo === 'tajo' && e.golpe === 'carga'),
			remate: eventos.some((e) => e.tipo === 'tajo' && e.golpe === 'remate')
		};
		if (!hecho[this.guia]) return;
		this.guia = GUIA[GUIA.indexOf(this.guia) + 1] ?? null;
		if (!this.guia) this.saltarGuia();
	}
	saltarGuia() {
		this.guia = null;
		this.guardado = { ...this.guardado, guia: true };
		guardar(this.guardado);
	}
	// ── Cuenta ──
	private async buscarCuenta() {
		const { tienda, cuenta, hay } = await buscarCuenta();
		this.conCuentas = hay;
		this.tienda = tienda;
		this.cuenta = cuenta;
		if (!cuenta) return;
		if (cuenta.comprado) this.contar('clave');
		this.recibir(await sincronizar(this.guardado));
	}
	/** Lo ganado cambió: se guarda aquí ya, y en la cuenta como mucho una vez por minuto. */
	private anotar(g: Guardado) {
		this.guardado = { ...g, tocado: Date.now() };
		guardar(this.guardado);
		if (this.cuenta) this.subida ||= window.setTimeout(() => void this.subirYa(), Math.max(1500, this.ultimaSubida + 60_000 - Date.now()));
	}
	private subirYa() {
		clearTimeout(this.subida);
		this.subida = 0;
		this.ultimaSubida = Date.now();
		return subir(this.guardado).then((g) => this.recibir(g));
	}
	/** Lo que llega de otro aparato se junta con lo de ahora: mientras viajaba se pudo ganar algo más. */
	private recibir(g: Guardado | null) {
		if (!g) return;
		this.guardado = juntar(this.guardado, g);
		guardar(this.guardado);
	}
	borrarMemoria() {
		this.anotar({ ...this.guardado, marcas: {}, mejorOla: 0, pendiente: null, borrado: Date.now() });
	}

	// ── Con un amigo ──
	async abrirSala(personaje: Personaje, codigo = codigoNuevo()) {
		this.paraAmigos = false;
		despertar();
		recordarSala({ codigo, personaje });
		this.enlace = enlaceDe(codigo);
		await this.unir(codigo, 'anfitrion', personaje);
	}
	async entrarSala(personaje: Personaje) {
		despertar();
		this.enlace = '';
		if (this.invitacion) await this.unir(this.invitacion, 'invitado', personaje);
	}
	private async unir(codigo: string, rol: 'anfitrion' | 'invitado', personaje: Personaje) {
		const intento = ++this.intento;
		const vigente = () => intento === this.intento;
		this.alto?.abort();
		const alto = (this.alto = new AbortController());
		this.fallaSala = '';
		this.ultimo = personaje;
		this.estadoSala = 'Abriendo la sala…';
		this.modo = 'sala';
		try {
			await arteListo;
			const lazo = await conectar(codigo, rol, (e) => vigente() && (this.estadoSala = { esperando: 'Esperando a tu amigo…', conectando: 'Conectando con tu amigo…', ausente: 'Tu amigo todavía no está en la sala. Empieza en cuanto entre.' }[e]), alto.signal);
			recordarSala(null);
			if (!vigente()) return lazo.cerrar();
			this.lazo = lazo;
			this.estadoSala = 'Conectado. Empezando…';
			const alCerrar = (m: string) => this.seFue(m);
			const marcas = { ...this.guardado.marcas[personaje] };
			if (rol === 'invitado') {
				lazo.escuchar((m) => {
					if (m.t !== 'p') return;
					const q = desempacar(m.p);
					// Mis marcas no viajan: ya las tengo aquí.
					q.heroes[1].marcas = marcas;
					if (!this.enPartida || (this.modo === 'fin' && !q.terminada)) { this.enLinea = true; this.entrar(q, 1); }
					// Si llegan dos antes de dibujar, no se pierde lo que pasó en la primera.
					if (this.llegada) q.eventos.unshift(...this.llegada.eventos);
					this.llegada = q;
				}, alCerrar);
				lazo.enviar({ t: 'hola', personaje, marcas });
			} else {
				lazo.escuchar((m) => {
					if (m.t === 'hola') {
						this.enLinea = true;
						this.entradaAmigo = { ...QUIETO };
						this.entrar(nuevaPartida((Math.random() * 2 ** 32) >>> 0, [nuevoHeroe(personaje, marcas), nuevoHeroe(m.personaje in PERSONAJES ? m.personaje : 'humano', m.marcas)]), 0);
					} else if (m.t === 'e') {
						const v = this.entradaAmigo, e = m.e;
						this.entradaAmigo = {
							...e, esquivar: e.esquivar || v.esquivar, tomar: e.tomar || v.tomar, cosa: e.tomar ? e.cosa : v.cosa,
							hechizo: e.hechizo >= 0 ? e.hechizo : v.hechizo, orden: e.orden ?? v.orden
						};
					}
				}, alCerrar);
			}
		} catch (e) {
			if (!vigente()) return;
			recordarSala(null);
			this.fallaSala = (e as Error).message;
		}
	}
	private seFue(motivo: string) {
		this.lazo = null;
		this.enLinea = false;
		if (!this.enPartida || this.modo === 'fin') { if (this.modo === 'sala') this.fallaSala = motivo; return; }
		if (this.yo === 0 && !this.partida.heroes[0].caido) {
			// El anfitrión sigue solo con lo que tiene.
			this.partida.heroes = [this.partida.heroes[0]];
			this.partida.botin = this.partida.botin.filter((b) => b.de === 0);
			this.partida.balas = this.partida.balas.filter((b) => b.de < 1);
			this.partida.marcas = this.partida.marcas.filter((b) => b.de < 1);
			this.avisar(`${motivo} Sigues por tu cuenta.`, '#ff6a55');
			return;
		}
		this.yo = this.escena.yo;
		this.cerrarVida();
		this.resumen = { ...this.resumen!, texto: `${motivo} ${this.resumen!.texto}` };
		this.modo = 'fin';
	}
	/** Solo el anfitrión puede empezar otra; el invitado espera. */
	get esperaAnfitrion() { return this.enLinea && this.yo === 1; }
}
