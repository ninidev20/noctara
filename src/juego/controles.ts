import type { Hechizo } from '../nucleo/datos';
import type { Entrada, Partida } from '../nucleo/simulacion';
import type { Escena } from './escena';

const TECLAS: Record<string, [number, number]> = {
	KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
	KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0]
};
const HECHIZOS: Record<string, number> = { KeyQ: 0, KeyE: 1, KeyR: 2, KeyF: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };

/** Teclado y ratón, pantalla táctil o control de consola. Todo termina en la misma Entrada. */
export class Controles {
	private teclas = new Set<string>();
	private raton: { x: number; y: number } | null = null;
	private ratonAbajo = false;
	private botonesAntes: boolean[] = [];
	private esquivar = false;
	private hechizo = -1;
	private tomar = false;
	private orden: Entrada['orden'] = null;
	/** Botón táctil de pegar. */
	pegando = false;
	palanca = { id: -1, x: 0, y: 0, mx: 0, my: 0 };
	activo = false;
	alPausar = () => {};
	alGrimorio = () => {};

	constructor() {
		window.addEventListener('keydown', (e) => {
			if (!this.activo) return;
			if (e.code in TECLAS || ['Space', 'KeyJ', 'Tab'].includes(e.code)) e.preventDefault();
			this.teclas.add(e.code);
			if (e.repeat) return;
			if (e.code === 'Space' || e.code === 'KeyK') this.esquivar = true;
			else if (e.code in HECHIZOS && !e.ctrlKey && !e.metaKey) this.hechizo = HECHIZOS[e.code];
			else if (e.code === 'KeyG') this.tomar = true;
			else if (e.code === 'Tab') this.alGrimorio();
		});
		window.addEventListener('keyup', (e) => this.teclas.delete(e.code));
		window.addEventListener('blur', () => this.soltar());
		window.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') this.ratonAbajo = false; });
	}

	pedirEsquive() { this.esquivar = true; }
	pedirHechizo(i: number) { this.hechizo = i; }
	pedirArma() { this.tomar = true; }
	armar(hueco: number, hechizo: Hechizo) { this.orden = { hueco, hechizo }; }

	/** Acción de Svelte para la zona de juego. */
	zona = (el: HTMLElement) => {
		el.addEventListener('pointermove', (e) => {
			if (e.pointerType === 'mouse') this.raton = { x: e.clientX, y: e.clientY };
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
				if (e.button === 0) this.ratonAbajo = true;
				if (e.button === 2) this.esquivar = true;
				return;
			}
			this.raton = null;
			if (this.palanca.id !== -1) return;
			// La palanca aparece donde cae el pulgar.
			this.palanca = { id: e.pointerId, x: e.clientX, y: e.clientY, mx: 0, my: 0 };
			el.setPointerCapture(e.pointerId);
		});
		const fin = (e: PointerEvent) => { if (e.pointerId === this.palanca.id) this.palanca = { id: -1, x: 0, y: 0, mx: 0, my: 0 }; };
		el.addEventListener('pointerup', fin);
		el.addEventListener('pointercancel', fin);
		el.addEventListener('contextmenu', (e) => e.preventDefault());
	};
	/** Acción de Svelte para el botón táctil de pegar. */
	boton = (el: HTMLElement) => {
		el.addEventListener('pointerdown', (e) => {
			e.preventDefault();
			el.setPointerCapture(e.pointerId);
			if (e.pointerType !== 'mouse') this.raton = null;
			this.pegando = true;
		});
		for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => (this.pegando = false));
		el.addEventListener('contextmenu', (e) => e.preventDefault());
	};

	soltar() {
		this.teclas.clear();
		this.ratonAbajo = this.pegando = this.esquivar = this.tomar = false;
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
		e.atacar ||= b[7] || b[2];
		if (nuevo(0)) e.esquivar = true;
		if (nuevo(1)) e.tomar = true;
		[4, 5, 6, 3].forEach((k, i) => { if (nuevo(k)) e.hechizo = i; });
		if (nuevo(9)) this.alPausar();
		if (nuevo(8)) this.alGrimorio();
		this.botonesAntes = b;
	}

	leer(p: Partida, escena: Escena): Entrada {
		const e: Entrada = {
			mx: this.palanca.mx, my: this.palanca.my,
			mira: this.raton ? escena.apuntar(p, this.raton.x, this.raton.y) : null,
			atacar: this.ratonAbajo || this.pegando || this.teclas.has('KeyJ'),
			esquivar: this.esquivar, hechizo: this.hechizo, tomar: this.tomar, orden: this.orden
		};
		for (const t of this.teclas) {
			const d = TECLAS[t];
			if (d) { e.mx += d[0]; e.my += d[1]; }
		}
		this.esquivar = this.tomar = false;
		this.hechizo = -1;
		this.orden = null;
		this.consola(e);
		return e;
	}
}
