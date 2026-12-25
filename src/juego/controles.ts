import type { Entrada, Partida } from '../nucleo/simulacion';
import type { Escena } from './escena';

const TECLAS: Record<string, [number, number]> = {
	KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
	KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0]
};

/** Teclado y ratón, o palanca y botones táctiles. Los dos terminan en la misma Entrada. */
export class Controles {
	private teclas = new Set<string>();
	private raton: { x: number; y: number } | null = null;
	private ratonAbajo = false;
	private ataqueTactil = false;
	private pedido = false;
	private palanca = { id: -1, x: 0, y: 0, mx: 0, my: 0 };
	activo = false;

	constructor(zona: HTMLElement, perilla: HTMLElement, base: HTMLElement, atacar: HTMLElement, esquivar: HTMLElement) {
		window.addEventListener('keydown', (e) => {
			if (!this.activo) return;
			if (e.code in TECLAS || e.code === 'Space' || e.code === 'KeyJ') e.preventDefault();
			if (!e.repeat && (e.code === 'Space' || e.code === 'KeyK')) this.pedido = true;
			this.teclas.add(e.code);
		});
		window.addEventListener('keyup', (e) => this.teclas.delete(e.code));
		addEventListener('blur', () => this.soltar());

		zona.addEventListener('pointermove', (e) => {
			if (e.pointerType === 'mouse') this.raton = { x: e.clientX, y: e.clientY };
			else if (e.pointerId === this.palanca.id) this.mover(e, perilla);
		});
		zona.addEventListener('pointerdown', (e) => {
			if (e.pointerType === 'mouse') {
				this.raton = { x: e.clientX, y: e.clientY };
				if (e.button === 0) this.ratonAbajo = true;
				if (e.button === 2) this.pedido = true;
				return;
			}
			this.raton = null;
			if (this.palanca.id !== -1) return;
			// La palanca aparece donde cae el pulgar.
			this.palanca = { id: e.pointerId, x: e.clientX, y: e.clientY, mx: 0, my: 0 };
			zona.setPointerCapture(e.pointerId);
			base.style.translate = `${e.clientX}px ${e.clientY}px`;
			base.classList.add('viva');
			perilla.style.translate = '0 0';
		});
		const fin = (e: PointerEvent) => {
			if (e.pointerType === 'mouse') this.ratonAbajo = false;
			if (e.pointerId === this.palanca.id) {
				this.palanca = { id: -1, x: 0, y: 0, mx: 0, my: 0 };
				base.classList.remove('viva');
			}
		};
		addEventListener('pointerup', fin);
		addEventListener('pointercancel', fin);
		zona.addEventListener('contextmenu', (e) => e.preventDefault());

		atacar.addEventListener('pointerdown', (e) => {
			e.preventDefault();
			atacar.setPointerCapture(e.pointerId);
			this.raton = null;
			this.ataqueTactil = true;
		});
		for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) atacar.addEventListener(t, () => (this.ataqueTactil = false));
		esquivar.addEventListener('pointerdown', (e) => {
			e.preventDefault();
			this.pedido = true;
		});
		for (const b of [atacar, esquivar]) b.addEventListener('contextmenu', (e) => e.preventDefault());
	}

	private mover(e: PointerEvent, perilla: HTMLElement) {
		const dx = e.clientX - this.palanca.x, dy = e.clientY - this.palanca.y;
		const d = Math.hypot(dx, dy) || 1, r = Math.min(d, 44);
		this.palanca.mx = d < 8 ? 0 : ((dx / d) * r) / 44;
		this.palanca.my = d < 8 ? 0 : ((dy / d) * r) / 44;
		perilla.style.translate = `${(dx / d) * r}px ${(dy / d) * r}px`;
	}

	soltar() {
		this.teclas.clear();
		this.ratonAbajo = this.ataqueTactil = this.pedido = false;
	}

	leer(p: Partida, escena: Escena): Entrada {
		let mx = this.palanca.mx, my = this.palanca.my;
		for (const t of this.teclas) {
			const d = TECLAS[t];
			if (d) { mx += d[0]; my += d[1]; }
		}
		const e: Entrada = {
			mx, my,
			mira: this.raton ? escena.apuntar(p, this.raton.x, this.raton.y) : null,
			atacar: this.ratonAbajo || this.ataqueTactil || this.teclas.has('KeyJ'),
			esquivar: this.pedido
		};
		this.pedido = false;
		return e;
	}
}
