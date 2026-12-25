// Dibuja una partida en un lienzo de baja resolución que el CSS agranda con píxeles nítidos.
import { corto } from '../nucleo/numeros';
import { RASGOS, TAJO, type Partida } from '../nucleo/simulacion';
import { crearFiguras, lienzo, numero } from './sprites';

interface Chispa { x: number; y: number; vx: number; vy: number; vida: number; color: string }
interface Cifra { x: number; y: number; texto: string; vida: number; color: string; tam: number }
interface Arco { x: number; y: number; dir: number; vida: number; mano: number }

const PASTO = ['#264d4b', '#284f4d', '#254a47'];
const LOSA = 16;

const ruido = (x: number, y: number) => {
	let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
	n = Math.imul(n ^ (n >>> 13), 1274126177);
	return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

export class Escena {
	private ctx: CanvasRenderingContext2D;
	private figuras = crearFiguras();
	private chispas: Chispa[] = [];
	private cifras: Cifra[] = [];
	private arcos: Arco[] = [];
	private estela: { x: number; y: number; vida: number; lado: 0 | 1 }[] = [];
	private sombra: HTMLCanvasElement | null = null;
	private temblor = 0;
	private paso = 0;
	private camara = { x: 0, y: 0 };
	private foco = { x: 0.5, y: 0.5 };
	/** Punto de la pantalla (0 a 1) donde se coloca al héroe. */
	focoDeseado = { x: 0.5, y: 0.5 };
	escala = 3;
	ancho = 0;
	alto = 0;

	constructor(private cv: HTMLCanvasElement, private calma: boolean) {
		this.ctx = cv.getContext('2d', { alpha: false })!;
		this.medir();
	}

	medir() {
		const w = innerWidth, h = innerHeight;
		this.escala = Math.max(2, Math.round(Math.min(w / 190, h / 210)));
		this.ancho = this.cv.width = Math.ceil(w / this.escala);
		this.alto = this.cv.height = Math.ceil(h / this.escala);
		this.cv.style.width = `${this.ancho * this.escala}px`;
		this.cv.style.height = `${this.alto * this.escala}px`;
		this.sombra = null;
	}

	limpiar() {
		this.chispas = [];
		this.cifras = [];
		this.arcos = [];
		this.estela = [];
	}

	/** Ángulo del héroe a un punto de la ventana. */
	apuntar(p: Partida, px: number, py: number) {
		return Math.atan2(py / this.escala - (p.heroe.y - 7 - this.camara.y), px / this.escala - (p.heroe.x - this.camara.x));
	}

	private explotar(x: number, y: number, n: number, color: string, fuerza = 90) {
		for (let i = 0; i < n && this.chispas.length < 400; i++) {
			const a = Math.random() * Math.PI * 2, v = fuerza * (0.3 + Math.random());
			this.chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0.25 + Math.random() * 0.35, color });
		}
	}

	/** Convierte lo que pasó en el tic en cosas que se ven. Devuelve segundos de pausa por impacto. */
	recibir(p: Partida): number {
		let pausa = 0;
		for (const e of p.eventos) {
			switch (e.tipo) {
				case 'tajo':
					this.arcos.push({ x: e.x, y: e.y, dir: e.dir, vida: TAJO.dura, mano: e.mano });
					break;
				case 'golpe':
					if (this.cifras.length < 70) this.cifras.push({
						x: e.x + (Math.random() - 0.5) * 12, y: e.y - 16, texto: corto(e.dano),
						vida: e.critico ? 0.9 : 0.6, color: e.critico ? '#ffd34d' : '#fff8e0', tam: e.critico ? 2 : 1
					});
					this.explotar(e.x, e.y - 6, e.critico ? 8 : 3, '#fff3c4', 80);
					if (e.critico) { this.temblor = Math.max(this.temblor, 2.5); pausa = 0.045; }
					break;
				case 'muerte':
					this.explotar(e.x, e.y - 5, e.especie === 'mole' ? 40 : 11, e.especie === 'zarpa' ? '#6f9fb0' : e.especie === 'mole' ? '#b7b88c' : '#a65d97', 110);
					if (e.especie === 'mole') { this.temblor = 5; pausa = 0.08; }
					break;
				case 'herida':
					this.cifras.push({ x: e.x, y: e.y - 26, texto: '-' + corto(e.dano), vida: 0.9, color: '#ff6a55', tam: 1 });
					this.temblor = 4;
					this.explotar(e.x, e.y - 8, 10, '#e8573a');
					pausa = 0.05;
					break;
				case 'burla': this.explotar(e.x, e.y - 8, 12, '#a8e6e1', 130); break;
				case 'nivel': this.explotar(e.x, e.y - 10, 22, '#ffd34d', 120); break;
			}
		}
		return pausa;
	}

	dibujar(p: Partida, dt: number) {
		const { ctx, ancho, alto } = this;
		const h = p.heroe;
		const f = Math.min(1, dt * 4);
		this.foco.x += (this.focoDeseado.x - this.foco.x) * f;
		this.foco.y += (this.focoDeseado.y - this.foco.y) * f;
		this.temblor = this.calma ? 0 : Math.max(0, this.temblor - dt * 14);
		this.camara.x = Math.round(h.x - ancho * this.foco.x + (Math.random() - 0.5) * this.temblor);
		this.camara.y = Math.round(h.y - 8 - alto * this.foco.y + (Math.random() - 0.5) * this.temblor);
		const cx = this.camara.x, cy = this.camara.y;

		this.suelo(cx, cy);

		// Avisos de embestida: van bajo todos para que siempre se lean.
		for (const b of p.bichos) {
			if (b.fase !== 'avisa') continue;
			const t = 1 - b.reloj / RASGOS[b.especie].aviso;
			ctx.fillStyle = '#ff7a4a';
			for (let k = 6; k < 6 + 40 * t; k += 4) ctx.fillRect(Math.round(b.x + Math.cos(b.dir) * k - cx), Math.round(b.y + Math.sin(b.dir) * k - cy), 2, 2);
		}

		this.estela = this.estela.filter((s) => (s.vida -= dt) > 0);
		const lado = Math.cos(h.mira) < 0 ? 1 : 0;
		if (h.esquive > 0) this.estela.push({ x: h.x, y: h.y, vida: 0.18, lado });
		for (const s of this.estela) {
			ctx.globalAlpha = s.vida * 2.5;
			this.poner(this.figuras.heroe.cuadros[1].blanco[s.lado], s.x, s.y, 1, 1, cx, cy);
		}
		ctx.globalAlpha = 1;

		const orden = p.bichos.filter((b) => b.x > cx - 20 && b.x < cx + ancho + 20 && b.y > cy - 10 && b.y < cy + alto + 30).sort((a, b) => a.y - b.y);
		let heroePuesto = false;
		for (const b of orden) {
			if (!heroePuesto && b.y > h.y) { this.heroe(p, lado, dt, cx, cy); heroePuesto = true; }
			const fig = this.figuras[b.especie];
			const r = RASGOS[b.especie].radio;
			const brinco = Math.abs(Math.sin(p.tiempo * (b.especie === 'zarpa' ? 13 : 8) + b.id));
			const nacido = b.fase === 'nace' ? 1 - b.reloj / 0.7 : 1;
			ctx.fillStyle = 'rgba(8,18,22,.45)';
			ctx.fillRect(Math.round(b.x - r - cx), Math.round(b.y - 1 - cy), r * 2, 3);
			const cuadro = fig.cuadros[Math.floor(p.tiempo * 7 + b.id) % 2];
			const img = (b.destello > 0 ? cuadro.blanco : cuadro.normal)[h.x < b.x ? 1 : 0];
			if (nacido < 1) {
				// Brota: solo se ve la parte que ya salió del suelo.
				const ver = Math.max(1, Math.round(fig.alto * nacido));
				ctx.drawImage(img, 0, 0, fig.ancho, ver, Math.round(b.x - fig.ancho / 2 - cx), Math.round(b.y - ver - cy), fig.ancho, ver);
				ctx.fillStyle = '#16302e';
				ctx.fillRect(Math.round(b.x - r - 2 - cx), Math.round(b.y - 1 - cy), r * 2 + 4, 2);
				continue;
			}
			const aplasta = b.fase === 'avisa' ? 0.8 : b.fase === 'embiste' ? 1.12 : 1;
			this.poner(img, b.x, b.y - (b.fase === 'camina' ? brinco * 3 : 0), 2 - aplasta, aplasta, cx, cy);
			if (b.vida < b.vidaMax && b.especie === 'mole') {
				ctx.fillStyle = '#10191f';
				ctx.fillRect(Math.round(b.x - 11 - cx), Math.round(b.y - 27 - cy), 22, 4);
				ctx.fillStyle = '#ff7a4a';
				ctx.fillRect(Math.round(b.x - 10 - cx), Math.round(b.y - 26 - cy), Math.ceil(20 * (b.vida / b.vidaMax)), 2);
			}
		}
		if (!heroePuesto) this.heroe(p, lado, dt, cx, cy);

		for (const a of this.arcos) this.arco(a, h.x, h.y, cx, cy);
		this.arcos = this.arcos.filter((a) => (a.vida -= dt) > 0);

		this.chispas = this.chispas.filter((c) => {
			c.vida -= dt;
			c.x += c.vx * dt;
			c.y += c.vy * dt;
			c.vx *= 0.92;
			c.vy *= 0.92;
			ctx.fillStyle = c.color;
			const t = c.vida > 0.25 ? 2 : 1;
			ctx.fillRect(Math.round(c.x - cx), Math.round(c.y - cy), t, t);
			return c.vida > 0;
		});

		this.penumbra(Math.round(h.x - cx), Math.round(h.y - 8 - cy));

		this.cifras = this.cifras.filter((c) => {
			c.vida -= dt;
			c.y -= dt * 26;
			numero(ctx, c.texto, c.x - cx, c.y - cy, c.color, c.tam);
			return c.vida > 0;
		});
	}

	private poner(img: HTMLCanvasElement, x: number, y: number, ex: number, ey: number, cx: number, cy: number) {
		const w = Math.round(img.width * ex), h = Math.round(img.height * ey);
		this.ctx.drawImage(img, Math.round(x - w / 2 - cx), Math.round(y - h + 1 - cy), w, h);
	}

	private heroe(p: Partida, lado: 0 | 1, dt: number, cx: number, cy: number) {
		const h = p.heroe, { ctx } = this;
		const v = Math.hypot(h.vx, h.vy);
		this.paso = v > 12 ? this.paso + dt * v * 0.11 : 0;
		ctx.fillStyle = 'rgba(8,18,22,.5)';
		ctx.fillRect(Math.round(h.x - 6 - cx), Math.round(h.y - 1 - cy), 12, 3);
		if (p.terminada) {
			ctx.save();
			ctx.translate(Math.round(h.x - cx), Math.round(h.y - cy));
			ctx.rotate(Math.PI / 2);
			ctx.drawImage(this.figuras.heroe.cuadros[0].normal[0], -9, -8);
			ctx.restore();
			return;
		}
		const cuadro = this.figuras.heroe.cuadros[v > 12 ? 1 + (Math.floor(this.paso) % 2) : 0];
		const parpadea = h.invulnerable > 0 && Math.floor(p.tiempo * 20) % 2 === 0;
		const brinco = v > 12 ? Math.abs(Math.sin(this.paso * Math.PI)) * 2 : 0;
		const respira = v > 12 ? 1 : 1 + Math.sin(p.tiempo * 3) * 0.03;
		// La espada barre el arco durante el tajo y descansa al costado el resto del tiempo.
		const t = h.tajo / TAJO.dura;
		const ang = h.tajo > 0 ? h.mira + h.mano * (0.5 - t) * 2.3 : lado ? Math.PI * 0.8 : Math.PI * 0.2;
		const espada = () => {
			for (let k = 5; k < 19; k++) {
				const x = Math.round(h.x + Math.cos(ang) * k - cx), y = Math.round(h.y - 7 - brinco + Math.sin(ang) * k - cy);
				ctx.fillStyle = '#10191f';
				ctx.fillRect(x - 1, y - 1, 4, 4);
			}
			for (let k = 5; k < 19; k++) {
				ctx.fillStyle = k < 8 ? '#e0b04c' : '#eaf6ef';
				ctx.fillRect(Math.round(h.x + Math.cos(ang) * k - cx), Math.round(h.y - 7 - brinco + Math.sin(ang) * k - cy), 2, 2);
			}
		};
		const atras = Math.sin(ang) < 0;
		if (atras) espada();
		this.poner((parpadea ? cuadro.blanco : cuadro.normal)[lado], h.x, h.y - brinco, 1, respira, cx, cy);
		if (!atras) espada();
	}

	private arco(a: Arco, x: number, y: number, cx: number, cy: number) {
		const { ctx } = this;
		const t = 1 - a.vida / TAJO.dura;
		const hasta = Math.min(1, t * 1.8), desde = Math.max(0, t * 1.8 - 0.8);
		for (let s = desde; s < hasta; s += 0.03) {
			const ang = a.dir + a.mano * (s - 0.5) * TAJO.medioArco * 2;
			const grosor = 9 * Math.sin(Math.PI * s) * (1 - t * 0.6);
			for (let r = 0; r < grosor; r += 2) {
				ctx.fillStyle = r < 3 ? '#fffbe8' : '#ffb27a';
				ctx.fillRect(Math.round(x + Math.cos(ang) * (TAJO.alcance - r) - cx), Math.round(y - 5 + Math.sin(ang) * (TAJO.alcance - r) - cy), 2, 2);
			}
		}
	}

	private suelo(cx: number, cy: number) {
		const { ctx } = this;
		const x0 = Math.floor(cx / LOSA), y0 = Math.floor(cy / LOSA);
		for (let j = y0; j <= y0 + Math.ceil(this.alto / LOSA) + 1; j++) {
			for (let i = x0; i <= x0 + Math.ceil(this.ancho / LOSA) + 1; i++) {
				const x = i * LOSA - cx, y = j * LOSA - cy;
				const zona = ruido(Math.floor(i / 3), Math.floor(j / 2));
				ctx.fillStyle = zona < 0.25 ? PASTO[2] : zona > 0.72 ? PASTO[1] : PASTO[0];
				ctx.fillRect(x, y, LOSA, LOSA);
				const n = ruido(i + 999, j - 77), a = Math.floor(ruido(i, j + 5) * 10), b = Math.floor(ruido(i + 5, j) * 10);
				if (n < 0.3) {
					ctx.fillStyle = '#3b6d5c';
					ctx.fillRect(x + a, y + b + 1, 1, 3);
					ctx.fillRect(x + a + 2, y + b, 1, 4);
					ctx.fillRect(x + a + 4, y + b + 2, 1, 2);
				} else if (n < 0.35) {
					ctx.fillStyle = '#17302f';
					ctx.fillRect(x + a, y + b + 1, 7, 4);
					ctx.fillStyle = '#6d8a83';
					ctx.fillRect(x + a, y + b, 6, 3);
					ctx.fillStyle = '#94aca0';
					ctx.fillRect(x + a + 1, y + b, 3, 1);
				} else if (n < 0.39) {
					ctx.fillStyle = '#3b6d5c';
					ctx.fillRect(x + a + 1, y + b + 2, 1, 3);
					ctx.fillStyle = '#dbe8c8';
					ctx.fillRect(x + a, y + b + 1, 3, 1);
					ctx.fillRect(x + a + 1, y + b, 1, 3);
				}
			}
		}
	}

	/** Noche por anillos alrededor de la luz del héroe, sin degradado liso. */
	private penumbra(hx: number, hy: number) {
		const lado = Math.ceil(Math.hypot(this.ancho, this.alto)) * 2;
		if (!this.sombra) {
			const [c, x] = lienzo(lado, lado);
			const base = Math.max(this.ancho, this.alto);
			for (let k = 0; k < 6; k++) {
				x.fillStyle = 'rgba(9,20,32,.17)';
				x.beginPath();
				x.rect(0, 0, lado, lado);
				x.arc(lado / 2, lado / 2, base * (0.26 + k * 0.07), 0, Math.PI * 2, true);
				x.fill();
			}
			this.sombra = c;
		}
		this.ctx.drawImage(this.sombra, hx - lado / 2, hy - lado / 2);
	}
}
