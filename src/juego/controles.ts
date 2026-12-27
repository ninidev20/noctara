import { ACCIONES, teclaDe, type Accion, type Ajustes } from './guardado';
import type { Entrada, Partida } from '../nucleo/simulacion';
import type { Escena } from './escena';
import { enPelea } from './mano';

const FIJAS: Record<string, Accion> = {
	ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha',
	Digit1: 'h0', Digit2: 'h1', Digit3: 'h2', Digit4: 'h3'
};

/** Teclado y ratón, pantalla táctil o control de consola. Todo termina en la misma Entrada. */
export class Controles {
	private mapa: Record<string, Accion> = {};
	private teclas = new Set<Accion>();
	private derecho = false;
	private raton: { x: number; y: number } | null = null;
	private ratonAbajo = false;
	/** Momento en que un clic se usó para tocar algo: hasta que se suelte, ese clic no pega. */
	private gastado = 0;
	/** Dedos que podrían ser un toque y no la palanca. */
	private dedos = new Map<number, { x: number; y: number; t: number }>();
	private lona: HTMLElement | null = null;
	private botonesAntes: boolean[] = [];
	private esquivar = false;
	private hechizo = -1;
	private tomar = false;
	private orden: Entrada['orden'] = null;
	/** Botones táctiles que se dejan presionados. */
	pegando = false;
	cargando = false;
	palanca = { id: -1, x: 0, y: 0, mx: 0, my: 0 };
	activo = false;
	/** Clic o toque corto en el mapa. Dice si ahí había algo que usar. */
	alTocar = (_x: number, _y: number, _dedo: boolean): boolean => false;
	alPausar = () => {};
	alGrimorio = () => {};
	alHoja = () => {};

	constructor() {
		window.addEventListener('keydown', (e) => {
			const a = this.mapa[e.code] ?? FIJAS[e.code];
			if (!this.activo || !a || e.ctrlKey || e.metaKey) return;
			e.preventDefault();
			this.teclas.add(a);
			if (e.repeat) return;
			if (a === 'esquivar') this.esquivar = true;
			else if (/^h\d$/.test(a)) this.hechizo = Number(a[1]);
			else if (a === 'tomar') this.tomar = true;
			else if (a === 'grimorio') this.alGrimorio();
			else if (a === 'hoja') this.alHoja();
		});
		window.addEventListener('keyup', (e) => { const a = this.mapa[e.code] ?? FIJAS[e.code]; if (a) this.teclas.delete(a); });
		window.addEventListener('blur', () => this.soltar());
		window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') return; if (e.button === 0) { this.ratonAbajo = false; this.gastado = 0; } if (e.button === 2) this.derecho = false; });
	}

	usar(ajustes: Ajustes) {
		this.mapa = Object.fromEntries((Object.keys(ACCIONES) as Accion[]).map((a) => [teclaDe(ajustes, a), a]));
		this.soltar();
	}

	pedirEsquive() { this.esquivar = true; }
	pedirHechizo(i: number) { this.hechizo = i; }
	pedirArma() { this.tomar = true; }
	pedir(orden: Entrada['orden']) { this.orden = orden; }

	/** Acción de Svelte para la zona de juego. */
	zona = (el: HTMLElement) => {
		this.lona = el;
		el.addEventListener('pointermove', (e) => {
			if (e.pointerType === 'mouse') { this.raton = { x: e.clientX, y: e.clientY }; this.ratonAbajo = !!(e.buttons & 1) && !this.gastado; this.derecho = !!(e.buttons & 2); }
			else if (e.pointerId === this.palanca.id) {
				const dx = e.clientX - this.palanca.x, dy = e.clientY - this.palanca.y;
				const d = Math.hypot(dx, dy) || 1, r = Math.min(d, 44) / 44;
				this.palanca.mx = d < 8 ? 0 : (dx / d) * r;
				this.palanca.my = d < 8 ? 0 : (dy / d) * r;
			}
		});
		el.addEventListener('pointerdown', (e) => {
			if (e.pointerType === 'mouse') {
				this.raton = { x: e.clientX, y: e.clientY };
				if (e.button === 0) { if (this.alTocar(e.clientX, e.clientY, false)) this.gastado = performance.now(); else this.ratonAbajo = true; }
				if (e.button === 2) this.derecho = true;
				return;
			}
			this.raton = null;
			this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
			if (this.palanca.id !== -1) return;
			// La palanca aparece donde cae el pulgar.
			this.palanca = { id: e.pointerId, x: e.clientX, y: e.clientY, mx: 0, my: 0 };
			el.setPointerCapture(e.pointerId);
		});
		const fin = (e: PointerEvent) => { if (e.pointerId === this.palanca.id) this.palanca = { id: -1, x: 0, y: 0, mx: 0, my: 0 }; };
		el.addEventListener('pointerup', (e) => {
			fin(e);
			// Un toque corto y quieto es para la cosa que está debajo; si se arrastra, es la palanca.
			const d = this.dedos.get(e.pointerId);
			this.dedos.delete(e.pointerId);
			if (d && performance.now() - d.t < 350 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) this.alTocar(d.x, d.y, true);
		});
		el.addEventListener('pointercancel', (e) => { fin(e); this.dedos.delete(e.pointerId); });
		el.addEventListener('contextmenu', (e) => e.preventDefault());
	};
	/** Acciones de Svelte para los botones táctiles que se sostienen. */
	botonPegar = (el: HTMLElement) => this.sostener(el, (v) => (this.pegando = v));
	botonCargar = (el: HTMLElement) => this.sostener(el, (v) => (this.cargando = v));
	private sostener(el: HTMLElement, pon: (v: boolean) => void) {
		el.addEventListener('pointerdown', (e) => {
			e.preventDefault();
			el.setPointerCapture(e.pointerId);
			if (e.pointerType !== 'mouse') this.raton = null;
			pon(true);
		});
		for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => pon(false));
		el.addEventListener('contextmenu', (e) => e.preventDefault());
	}

	/** Dónde está el ratón, si se usa. */
	get puntero() { return this.raton; }
	/** La manito avisa que ahí un clic usa la cosa en vez de pegar. */
	manito(si: boolean) {
		const c = si ? 'pointer' : '';
		if (this.lona && this.lona.style.cursor !== c) this.lona.style.cursor = c;
	}

	soltar() {
		this.teclas.clear();
		this.gastado = 0;
		this.dedos.clear();
		this.ratonAbajo = this.derecho = this.pegando = this.cargando = this.esquivar = this.tomar = false;
		this.hechizo = -1;
		this.palanca = { id: -1, x: 0, y: 0, mx: 0, my: 0 };
	}

	private consola(e: Entrada) {
		const g = navigator.getGamepads?.().find((x) => x?.connected);
		if (!g) return;
		const b = g.buttons.map((x) => x.pressed);
		const nuevo = (i: number) => b[i] && !this.botonesAntes[i];
		const [lx, ly, rx, ry] = g.axes;
		if (Math.hypot(lx, ly) > 0.2) { e.mx += lx; e.my += ly; this.raton = null; }
		if (Math.hypot(rx ?? 0, ry ?? 0) > 0.35) e.mira = Math.atan2(ry, rx);
		e.atacar ||= b[7];
		e.cargar ||= b[2];
		if (nuevo(0)) e.esquivar = true;
		if (nuevo(1)) e.tomar = true;
		[4, 5, 6, 3].forEach((k, i) => { if (nuevo(k)) e.hechizo = i; });
		if (nuevo(9)) this.alPausar();
		if (nuevo(8)) this.alGrimorio();
		this.botonesAntes = b;
	}

	leer(p: Partida, escena: Escena): Entrada {
		// Si en plena pelea el clic sigue presionado, lo que quería era pegar.
		if (this.gastado && performance.now() - this.gastado > 350 && enPelea(p, escena.yo)) { this.gastado = 0; this.ratonAbajo = true; }
		const e: Entrada = {
			mx: this.palanca.mx, my: this.palanca.my,
			mira: this.raton ? escena.apuntar(p, this.raton.x, this.raton.y) : null,
			atacar: this.ratonAbajo || this.pegando || this.teclas.has('pegar'),
			cargar: this.derecho || this.cargando || this.teclas.has('cargar'),
			esquivar: this.esquivar, hechizo: this.hechizo, tomar: this.tomar, cosa: null, orden: this.orden
		};
		e.mx += +this.teclas.has('derecha') - +this.teclas.has('izquierda');
		e.my += +this.teclas.has('abajo') - +this.teclas.has('arriba');
		this.esquivar = this.tomar = false;
		this.hechizo = -1;
		this.orden = null;
		this.consola(e);
		return e;
	}
}
