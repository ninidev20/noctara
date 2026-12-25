// Dibuja una partida en un lienzo de baja resolución que el CSS agranda con píxeles nítidos.
import { ARMAS, ELEMENTOS, GOLPES, RAREZAS, RASGOS, zonaDe, type ClaseGolpe, type Elemento, type Golpe, type TipoArma } from '../nucleo/datos';
import { corto } from '../nucleo/numeros';
import { CARGA, DURA_TAJO, largoDe, type Bicho, type Heroe, type Partida } from '../nucleo/simulacion';
import { figuraDe, lienzo, numero } from './sprites';

interface Chispa { x: number; y: number; vx: number; vy: number; vida: number; color: string }
interface Cifra { x: number; y: number; texto: string; vida: number; color: string; tam: number }
interface Arco { h: number; dir: number; vida: number; dura: number; mano: number; g: Golpe; largo: number; grueso: number; color: string }
interface Onda { x: number; y: number; r: number; vida: number; color: string; claro: string }
interface Trazo { x: number; y: number; hx: number; hy: number; vida: number; color: string }
interface Cono { x: number; y: number; dir: number; vida: number; color: string; claro: string }

/** Suelo y detalles de cada zona. */
const SUELOS = [
	{ pasto: ['#264d4b', '#284f4d', '#254a47'], brizna: '#3b6d5c', piedra: ['#17302f', '#6d8a83', '#94aca0'], flor: '#dbe8c8', noche: '9,20,32', tierra: '#16302e' },
	{ pasto: ['#4a3b3c', '#4d3e3e', '#463839'], brizna: '#6e5a55', piedra: ['#2a2023', '#5d4a45', '#8a7468'], flor: '#ff8f5e', noche: '24,12,16', tierra: '#2a2023' },
	{ pasto: ['#38505f', '#3b5463', '#354b5a'], brizna: '#5f8290', piedra: ['#1f303c', '#b7a98a', '#ddd0ae'], flor: '#a8e6e1', noche: '8,16,34', tierra: '#22333f' }
];
const LOSA = 16;

const ruido = (x: number, y: number) => {
	let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
	n = Math.imul(n ^ (n >>> 13), 1274126177);
	return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

const COLOR_MUERTE: Record<string, string> = {
	zarpa: '#6f9fb0', madre: '#6f9fb0', saltarin: '#6f9fb0', mole: '#b7b88c', polilla: '#b7b88c', escupidor: '#5f9f63', hinchado: '#ff7a4a',
	escudero: '#a9babd', llamador: '#8068c4', sombra: '#5d4a8c', farero: '#5d4a8c'
};

export class Escena {
	private ctx: CanvasRenderingContext2D;
	private chispas: Chispa[] = [];
	private cifras: Cifra[] = [];
	private arcos: Arco[] = [];
	private estela: { x: number; y: number; vida: number; lado: 0 | 1; h: Heroe }[] = [];
	private ondas: Onda[] = [];
	private trazos: Trazo[] = [];
	private conos: Cono[] = [];
	private zona = 0;
	/** Héroe que sigue la cámara. */
	yo = 0;
	private sombra: HTMLCanvasElement | null = null;
	private zonaSombra = -1;
	private temblor = 0;
	private pasos = [0, 0];
	/** Último golpe de cada héroe: decide cómo se mueve el arma. */
	private golpes: ClaseGolpe[] = ['uno', 'uno'];
	/** Ajustes de quien juega. */
	sacudida = 1;
	numeros = 1;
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
		this.ctx.imageSmoothingEnabled = false;
	}

	limpiar() {
		this.chispas = [];
		this.cifras = [];
		this.arcos = [];
		this.estela = [];
		this.ondas = [];
		this.trazos = [];
		this.conos = [];
	}

	/** Ángulo del héroe a un punto de la ventana. */
	apuntar(p: Partida, px: number, py: number) {
		return Math.atan2(py / this.escala - (p.heroes[this.yo].y - 7 - this.camara.y), px / this.escala - (p.heroes[this.yo].x - this.camara.x));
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
		const sacudir = (n: number) => (this.temblor = Math.max(this.temblor, n));
		for (const e of p.eventos) {
			switch (e.tipo) {
				case 'tajo': {
					const g = GOLPES[e.arma][e.golpe], h = p.heroes[e.h];
					const especial = e.golpe === 'carga' || e.golpe === 'remate', largo = largoDe(h.arma);
					this.golpes[e.h] = e.golpe;
					const dura = especial ? 0.26 : e.golpe === 'tres' ? 0.2 : DURA_TAJO;
					if (g.forma !== 'bala' && g.forma !== 'area') this.arcos.push({
						h: e.h, dir: e.dir, vida: dura, dura, mano: e.mano, g, largo, grueso: especial ? 16 : e.golpe === 'tres' ? 12 : e.arma === 'dagas' ? 5 : 9,
						color: e.golpe === 'remate' ? '#a8e6e1' : e.golpe === 'carga' ? '#ffd34d' : '#ffb27a'
					});
					if (g.forma === 'area') {
						const a = g.alcance * largo;
						this.ondas.push({ x: e.x + Math.cos(e.dir) * a, y: e.y + Math.sin(e.dir) * a, r: g.medida * largo, vida: 0.28, color: '#b7a98a', claro: '#fffbe8' });
						this.explotar(e.x + Math.cos(e.dir) * a, e.y + Math.sin(e.dir) * a, especial ? 30 : 8, '#b7a98a', g.medida * 3);
						sacudir(especial ? 6 : 2);
					}
					if (especial) sacudir(3);
					break;
				}
				case 'golpe': {
					const color = e.critico ? '#ffd34d' : e.e ? ELEMENTOS[e.e].color : '#fff8e0';
					const grande = e.critico || e.impacto === 2;
					this.cifra({ x: e.x + (Math.random() - 0.5) * 14, y: e.y - 16, texto: corto(e.dano), vida: grande ? 0.9 : 0.6, color, tam: grande ? 2 : 1 });
					this.explotar(e.x, e.y - 6, e.critico ? 8 : 3, e.e ? ELEMENTOS[e.e].claro : '#fff3c4', 80);
					if (e.critico && !e.e) { sacudir(2.5); pausa = Math.max(pausa, 0.035); }
					// El peso del golpe se siente en la pausa, no en la cantidad de chispas.
					if (e.impacto) { sacudir(e.impacto === 2 ? 5 : 2); pausa = Math.max(pausa, e.impacto === 2 ? 0.075 : 0.03); }
					break;
				}
				case 'bloqueo':
					this.explotar(e.x, e.y - 8, 5, '#a9babd', 70);
					break;
				case 'muerte': {
					const jefe = RASGOS[e.especie].jefe;
					this.explotar(e.x, e.y - 5, jefe ? 120 : e.especie === 'mole' ? 40 : 11, COLOR_MUERTE[e.especie] ?? '#a65d97', jefe ? 190 : 110);
					if (jefe) { sacudir(9); pausa = 0.25; } else if (e.especie === 'mole') { sacudir(5); pausa = Math.max(pausa, 0.07); }
					break;
				}
				case 'herida':
					this.cifra({ x: e.x, y: e.y - 26, texto: '-' + corto(e.dano), vida: 0.9, color: '#ff6a55', tam: 1 });
					this.explotar(e.x, e.y - 8, 10, '#e8573a');
					if (e.h === this.yo) { sacudir(4); pausa = Math.max(pausa, 0.05); }
					break;
				case 'cura': this.explotar(e.x, e.y - 8, 5, '#8fd68a', 50); break;
				case 'burla':
					this.explotar(e.x, e.y - 8, 26, '#a8e6e1', 170);
					this.ondas.push({ x: e.x, y: e.y - 6, r: 34, vida: 0.3, color: '#a8e6e1', claro: '#ffffff' });
					break;
				case 'choque': this.explotar(e.x, e.y - 6, 14, '#ffe08a', 140); sacudir(3); pausa = Math.max(pausa, 0.03); break;
				case 'cargado': this.explotar(p.heroes[e.h].x, p.heroes[e.h].y - 8, 16, '#fffbe8', 120); break;
				case 'quiebre':
					this.cifras.push({ x: e.x, y: e.y - 40, texto: 'ROTO', vida: 1.4, color: '#ffd34d', tam: 3 });
					this.explotar(e.x, e.y - 12, 50, '#ffd34d', 200);
					sacudir(8);
					pausa = 0.14;
					break;
				case 'nivel': this.explotar(e.x, e.y - 10, 18, '#ffd34d', 120); break;
				case 'levanta': this.explotar(p.heroes[e.h].x, p.heroes[e.h].y - 8, 40, '#fff2b0', 150); break;
				case 'cae': if (e.de === this.yo && e.rareza >= 2) this.explotar(e.x, e.y, 14 * e.rareza, RAREZAS[e.rareza].color, 60 + e.rareza * 30); break;
				case 'cadena': this.trazos.push({ x: e.x, y: e.y - 5, hx: e.hx, hy: e.hy - 5, vida: 0.18, color: ELEMENTOS[e.e].claro }); break;
				case 'hechizo': {
					const { color, claro } = ELEMENTOS[e.hechizo.e];
					if (e.hechizo.f === 'cono') this.conos.push({ x: e.x, y: e.y - 5, dir: e.dir, vida: 0.3, color, claro });
					sacudir(1.5);
					break;
				}
				case 'estallido': {
					const c = e.e ? ELEMENTOS[e.e] : { color: '#ff7a4a', claro: '#ffe08a' };
					this.ondas.push({ x: e.x, y: e.y, r: e.r, vida: 0.3, color: c.color, claro: c.claro });
					this.explotar(e.x, e.y, Math.min(20, e.r / 2.5), c.color, e.r * 3);
					sacudir(e.r > 40 ? 3.5 : 1.5);
					break;
				}
			}
		}
		return pausa;
	}

	private cifra(c: Cifra) {
		if (this.numeros > 0 && this.cifras.length < 60) this.cifras.push({ ...c, tam: Math.max(1, c.tam + this.numeros - 1) });
	}

	dibujar(p: Partida, dt: number) {
		const { ctx, ancho, alto } = this;
		const yo = p.heroes[this.yo];
		const f = Math.min(1, dt * 4);
		this.foco.x += (this.focoDeseado.x - this.foco.x) * f;
		this.foco.y += (this.focoDeseado.y - this.foco.y) * f;
		this.temblor = this.calma ? 0 : Math.max(0, this.temblor - dt * 14);
		this.camara.x = Math.round(yo.x - ancho * this.foco.x + (Math.random() - 0.5) * this.temblor * this.sacudida);
		this.camara.y = Math.round(yo.y - 8 - alto * this.foco.y + (Math.random() - 0.5) * this.temblor * this.sacudida);
		const cx = this.camara.x, cy = this.camara.y;
		this.zona = zonaDe(p.ola);
		this.suelo(cx, cy);

		for (const m of p.marcas) {
			const c = m.hechizo ? ELEMENTOS[m.hechizo.e].color : '#ff5a3c';
			const t = 1 - m.reloj / m.total;
			this.anillo(m.x - cx, m.y - cy, m.r, c, m.de < 0 ? 0.85 : 0.5);
			this.disco(m.x - cx, m.y - cy, m.r * t, c, m.de < 0 ? 0.28 : 0.18);
			if (m.hechizo?.f === 'lluvia') {
				ctx.fillStyle = ELEMENTOS[m.hechizo.e].claro;
				ctx.fillRect(Math.round(m.x - cx + m.reloj * 60), Math.round(m.y - cy - m.reloj * 260), 3, 9);
			}
		}
		// Avisos de embestida: van bajo todos para que siempre se lean.
		for (const b of p.bichos) if (b.fase === 'avisa' && b.especie !== 'llamador' && b.especie !== 'hinchado') {
			const r = RASGOS[b.especie], t = 1 - b.reloj / r.aviso;
			ctx.fillStyle = '#ff7a4a';
			const largo = r.jefe ? 120 : 40;
			for (let k = r.radio; k < r.radio + largo * t; k += 4) ctx.fillRect(Math.round(b.x + Math.cos(b.dir) * k - cx), Math.round(b.y + Math.sin(b.dir) * k - cy), 2, 2);
		}
		for (const b of p.botin) if (b.de === this.yo) this.botin(b, p.tiempo, cx, cy);

		this.estela = this.estela.filter((s) => (s.vida -= dt) > 0);
		for (const h of p.heroes) if (h.esquive > 0) this.estela.push({ x: h.x, y: h.y, vida: 0.18, lado: Math.cos(h.mira) < 0 ? 1 : 0, h });
		for (const s of this.estela) {
			ctx.globalAlpha = s.vida * 2.5;
			this.poner(figuraDe(`h-${s.h.personaje}`).cuadros[1].blanco[s.lado], s.x, s.y, 1, 1, cx, cy);
		}
		ctx.globalAlpha = 1;

		const cosas: { y: number; pinta: () => void }[] = p.heroes.map((h, i) => ({ y: h.y, pinta: () => this.heroe(p, i, dt, cx, cy) }));
		for (const b of p.bichos) if (b.x > cx - 30 && b.x < cx + ancho + 30 && b.y > cy - 30 && b.y < cy + alto + 40) cosas.push({ y: b.y, pinta: () => this.bicho(p, b, cx, cy) });
		cosas.sort((a, b) => a.y - b.y).forEach((c) => c.pinta());

		for (const v of p.balas) this.bala(v, p.tiempo, cx, cy);
		for (const c of this.conos) {
			const t = 1 - c.vida / 0.3;
			for (let k = 0; k < 70; k++) {
				const a = c.dir + (k / 69 - 0.5) * 1.2, r = 14 + ((k * 37) % 68) * Math.min(1, t * 1.6);
				ctx.fillStyle = k % 3 ? c.color : c.claro;
				const n = t < 0.6 ? 4 : 2;
				ctx.fillRect(Math.round(c.x + Math.cos(a) * r - cx), Math.round(c.y + Math.sin(a) * r - cy), n, n);
			}
		}
		this.conos = this.conos.filter((c) => (c.vida -= dt) > 0);
		for (const o of this.ondas) {
			const t = 1 - o.vida / 0.3;
			this.disco(o.x - cx, o.y - cy, o.r, o.color, 0.4 * (1 - t));
			this.anillo(o.x - cx, o.y - cy, o.r * (0.5 + t * 0.55), o.claro, 1 - t);
		}
		this.ondas = this.ondas.filter((o) => (o.vida -= dt) > 0);
		for (const t of this.trazos) {
			ctx.fillStyle = t.color;
			for (let k = 0; k <= 12; k++) {
				const q = k / 12, s = k % 12 ? (Math.random() - 0.5) * 7 : 0;
				ctx.fillRect(Math.round(t.x + (t.hx - t.x) * q + s - cx), Math.round(t.y + (t.hy - t.y) * q + s - cy), 2, 2);
			}
		}
		this.trazos = this.trazos.filter((t) => (t.vida -= dt) > 0);

		for (const a of this.arcos) if (p.heroes[a.h]) this.arco(a, p.heroes[a.h].x, p.heroes[a.h].y, cx, cy);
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

		this.penumbra(Math.round(yo.x - cx), Math.round(yo.y - 8 - cy));

		if (p.freno > 0) {
			// Esquive perfecto: el mundo se enfría mientras dura.
			ctx.fillStyle = `rgba(120,215,230,${Math.min(0.16, p.freno * 0.4)})`;
			ctx.fillRect(0, 0, ancho, alto);
		}
		// Lo que amenaza se ve también en lo oscuro.
		for (const v of p.balas) if (v.de < 0) this.bala(v, p.tiempo, cx, cy);
		const otro = p.heroes[1 - this.yo];
		if (otro) this.flecha(otro.x - cx, otro.y - 8 - cy, otro.caido ? '#ff6a55' : '#8fd68a');

		this.cifras = this.cifras.filter((c) => {
			c.vida -= dt;
			c.y -= dt * 26;
			numero(ctx, c.texto, c.x - cx, c.y - cy, c.color, c.tam);
			return c.vida > 0;
		});
	}

	private bicho(p: Partida, b: Bicho, cx: number, cy: number) {
		const { ctx } = this;
		const fig = figuraDe(b.especie);
		const { radio: r, jefe } = RASGOS[b.especie];
		const x = b.x - cx, y = b.y - cy;
		const salto = b.fase === 'salta' ? Math.sin(Math.min(1, b.reloj / 0.7) * Math.PI) * (jefe ? 60 : 34) : 0;
		const vuelo = b.especie === 'polilla' ? 9 + Math.sin(p.tiempo * 9 + b.id) * 2 : 0;
		ctx.fillStyle = 'rgba(8,14,20,.45)';
		ctx.fillRect(Math.round(x - r), Math.round(y - 1), r * 2, jefe ? 5 : 3);
		const quieto = b.aturdido > 0;
		const cuadro = fig.cuadros[quieto ? 0 : Math.floor(p.tiempo * (b.lento > 0 ? 3 : 7) + b.id) % fig.cuadros.length];
		const img = (b.destello > 0 ? cuadro.blanco : cuadro.normal)[p.heroes[this.yo].x < b.x ? 1 : 0];
		if (b.fase === 'nace') {
			// Brota: solo se ve la parte que ya salió del suelo.
			const ver = Math.max(1, Math.min(fig.alto, Math.round(fig.alto * (1 - b.reloj / (jefe ? 1.4 : 0.7)))));
			ctx.drawImage(img, 0, 0, fig.ancho, ver, Math.round(x - fig.ancho / 2), Math.round(y - ver), fig.ancho, ver);
			ctx.fillStyle = SUELOS[this.zona].tierra;
			ctx.fillRect(Math.round(x - r - 2), Math.round(y - 1), r * 2 + 4, 2);
			return;
		}
		// Los hinchados se inflan antes de reventar.
		const hincha = b.especie === 'hinchado' && b.fase === 'avisa' ? 1 + (1 - b.reloj / 0.65) * 0.5 : 0;
		const aplasta = hincha || (b.fase === 'avisa' ? 0.8 : b.fase === 'embiste' ? 1.12 : 1);
		const brinco = b.fase === 'camina' && !quieto ? Math.abs(Math.sin(p.tiempo * (b.especie === 'zarpa' ? 13 : 8) + b.id)) * 3 : 0;
		if (b.especie === 'sombra' && b.fase === 'camina') ctx.globalAlpha = 0.65;
		const atras = b.especie === 'escudero' && Math.sin(b.dir) < 0;
		if (atras) this.escudo(b, x, y, quieto);
		// Volando por un golpe se estira; recién golpeado, tirita.
		const vuela = Math.min(1, Math.hypot(b.ex, b.ey) / 260), tirita = quieto && b.aturdido < 0.6 ? Math.sin(p.tiempo * 70) * 1.5 : 0;
		const respira = jefe && !quieto ? Math.sin(p.tiempo * 3.2) * 0.035 : 0;
		this.poner(img, b.x + tirita, b.y - brinco - salto - vuelo, (hincha || 2 - aplasta) + vuela * 0.25 - respira, aplasta - vuela * 0.18 + respira, cx, cy);
		ctx.globalAlpha = 1;
		if (b.especie === 'escudero' && !atras) this.escudo(b, x, y, quieto);
		const alto = fig.alto + salto + vuelo;
		if (b.lento > 0) { ctx.fillStyle = ELEMENTOS.hielo.color; ctx.fillRect(Math.round(x - r), Math.round(y), r * 2, 1); }
		if (b.ardor > 0) { ctx.fillStyle = '#ff7a3c'; for (let k = 0; k < 3; k++) ctx.fillRect(Math.round(x - 4 + k * 4), Math.round(y - alto - 1 - ((p.tiempo * 30 + k * 4 + b.id) % 7)), 2, 2); }
		if (quieto) { ctx.fillStyle = '#ffe14d'; for (let k = 0; k < 3; k++) { const a = p.tiempo * 7 + k * 2.1; ctx.fillRect(Math.round(x + Math.cos(a) * 7), Math.round(y - alto - 2 + Math.sin(a) * 2), 2, 2); } }
		if (b.especie === 'llamador' && b.fase === 'avisa') this.anillo(x, y - 6, 8 + (1 - b.reloj) * 16, '#d8f26b', 0.8);
		if (b.especie === 'mole' && b.vida < b.vidaMax) {
			ctx.fillStyle = '#10191f';
			ctx.fillRect(Math.round(x - 11), Math.round(y - 27), 22, 4);
			ctx.fillStyle = '#ff7a4a';
			ctx.fillRect(Math.round(x - 10), Math.round(y - 26), Math.ceil(20 * (b.vida / b.vidaMax)), 2);
		}
	}
	private escudo(b: Bicho, x: number, y: number, caido: boolean) {
		const { ctx } = this;
		const ex = Math.round(x + Math.cos(b.dir) * 8), ey = Math.round(y - 5 + Math.sin(b.dir) * 6) + (caido ? 5 : 0);
		const w = 4 + Math.round(Math.abs(Math.sin(b.dir)) * 6);
		ctx.fillStyle = '#10191f';
		ctx.fillRect(ex - w / 2 - 1, ey - 6, w + 2, 12);
		ctx.fillStyle = b.destello > 0 ? '#fffbe8' : '#e0b04c';
		ctx.fillRect(ex - w / 2, ey - 5, w, 10);
		ctx.fillStyle = '#a3692d';
		ctx.fillRect(ex - 1, ey - 5, 2, 10);
	}
	private botin(b: Partida['botin'][number], t: number, cx: number, cy: number) {
		const { ctx } = this;
		const x = Math.round(b.x - cx), y = Math.round(b.y - cy - 4 - Math.abs(Math.sin(t * 3 + b.id)) * 3);
		ctx.fillStyle = 'rgba(8,14,20,.45)';
		ctx.fillRect(x - 4, Math.round(b.y - cy), 8, 2);
		if (b.cura) {
			for (const [c, o] of [['#10191f', 1], ['#e8573a', 0]] as const) {
				ctx.fillStyle = c;
				ctx.fillRect(x - 4 - o, y - 3 - o, 3 + o * 2, 3 + o * 2);
				ctx.fillRect(x + 1 - o, y - 3 - o, 3 + o * 2, 3 + o * 2);
				ctx.fillRect(x - 4 - o, y - 1 - o, 8 + o * 2, 3 + o * 2);
				ctx.fillRect(x - 2 - o, y + 1 - o, 4 + o * 2, 3 + o * 2);
			}
		} else if (b.pieza) {
			const color = b.pieza in ELEMENTOS ? ELEMENTOS[b.pieza as Elemento].color : '#e08bff';
			for (const [c, r] of [['#10191f', 6], [color, 5], ['#fffbe8', 2]] as const) {
				ctx.fillStyle = c;
				for (let k = -r; k <= r; k++) ctx.fillRect(x - (r - Math.abs(k)), y + k, (r - Math.abs(k)) * 2 + 1, 1);
			}
		} else if (b.arma) {
			const { color } = RAREZAS[b.arma.rareza];
			ctx.globalAlpha = 0.25 + b.arma.rareza * 0.06;
			ctx.fillStyle = color;
			ctx.fillRect(x - 2, y - 14 - b.arma.rareza * 7, 5, 18 + b.arma.rareza * 7);
			ctx.globalAlpha = 1;
			this.arma(b.arma.tipo, x, y + 4, -Math.PI / 2, color);
		}
	}
	private bala(v: Partida['balas'][number], t: number, cx: number, cy: number) {
		const { ctx } = this;
		const x = v.x - cx, y = v.y - 5 - cy, l = Math.hypot(v.vx, v.vy) || 1, ux = v.vx / l, uy = v.vy / l;
		if (v.flecha) {
			if (v.golpe === 'carga') for (let k = 0; k < 60; k += 2) { ctx.fillStyle = k < 24 ? '#fffbe8' : '#ffd34d'; const n = k < 30 ? 4 : 2; ctx.fillRect(Math.round(x - ux * k), Math.round(y - uy * k), n, n); }
			for (let k = 0; k < 12; k++) {
				ctx.fillStyle = k < 3 ? '#fffbe8' : k > 9 ? '#e8573a' : '#a3692d';
				ctx.fillRect(Math.round(x - ux * k), Math.round(y - uy * k), 2, 2);
			}
			return;
		}
		const [a, b] = v.hechizo ? [ELEMENTOS[v.hechizo.e].color, ELEMENTOS[v.hechizo.e].claro] : v.de < 0 ? ['#ff5a3c', '#ffe08a'] : ['#8068c4', '#ecd6ff'];
		const r = v.hechizo ? 7 : v.golpe === 'carga' ? 11 : v.de < 0 ? 4 : 3;
		for (let k = 4; k > 0; k--) this.disco(x - ux * k * r * 0.8, y - uy * k * r * 0.8, r * (1 - k * 0.18), a, 0.5 - k * 0.09);
		this.disco(x, y, r + 1, '#10191f', 0.8);
		this.disco(x, y, r, a, 1);
		this.disco(x, y, r * (0.5 + Math.sin(t * 25) * 0.1), b, 1);
	}
	/** Punta en el borde de la pantalla hacia el compañero que no se ve. */
	private flecha(x: number, y: number, color: string) {
		const m = 12;
		if (x > 0 && x < this.ancho && y > 0 && y < this.alto) return;
		this.disco(Math.max(m, Math.min(this.ancho - m, x)), Math.max(m + 16, Math.min(this.alto - m, y)), 5, color, 1);
	}
	private disco(x: number, y: number, r: number, color: string, alfa: number) {
		if (r < 1 || alfa <= 0) return;
		const { ctx } = this;
		ctx.globalAlpha = Math.min(1, alfa);
		ctx.fillStyle = color;
		const x0 = Math.round(x), y0 = Math.round(y), n = Math.round(r);
		for (let j = -n; j <= n; j++) {
			const w = Math.round(Math.sqrt(r * r - j * j) || 0);
			ctx.fillRect(x0 - w, y0 + j, w * 2 + 1, 1);
		}
		ctx.globalAlpha = 1;
	}
	private anillo(x: number, y: number, r: number, color: string, alfa: number) {
		if (alfa <= 0) return;
		const { ctx } = this;
		ctx.globalAlpha = Math.min(1, alfa);
		ctx.fillStyle = color;
		const n = Math.max(12, Math.round(r * 3.2));
		for (let k = 0; k < n; k++) ctx.fillRect(Math.round(x + Math.cos((k / n) * 6.2832) * r), Math.round(y + Math.sin((k / n) * 6.2832) * r), 2, 2);
		ctx.globalAlpha = 1;
	}

	/** Un arma con el puño en (x, y) y la punta hacia `ang`. */
	private arma(tipo: TipoArma, x: number, y: number, ang: number, brillo: string) {
		const { ctx } = this;
		const c = Math.cos(ang), s = Math.sin(ang);
		const punto = (l: number, a: number, n: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x + c * l - s * a) - (n >> 1), Math.round(y + s * l + c * a) - (n >> 1), n, n); };
		const vara = (de: number, a: number, n: number, color: string) => { for (let k = de; k < a; k++) punto(k, 0, n, color); };
		if (tipo === 'espada') { vara(3, 18, 4, '#10191f'); vara(4, 7, 2, '#a3692d'); vara(7, 17, 2, brillo); }
		else if (tipo === 'dagas') { vara(2, 11, 4, '#10191f'); vara(3, 5, 2, '#a3692d'); vara(5, 10, 2, brillo); }
		else if (tipo === 'lanza') { vara(-6, 25, 3, '#10191f'); vara(-5, 19, 1, '#c98f5a'); vara(18, 24, 3, brillo); }
		else if (tipo === 'varita') { vara(2, 14, 3, '#10191f'); vara(3, 13, 1, '#c98f5a'); punto(14, 0, 7, '#10191f'); punto(14, 0, 5, '#b07be0'); punto(14, 0, 2, brillo); }
		else if (tipo === 'martillo') {
			vara(-3, 14, 4, '#10191f'); vara(-2, 13, 2, '#a3692d');
			for (const [n, color] of [[9, '#10191f'], [7, '#6b7d84']] as const) for (const a of [-4, 0, 4]) punto(16, a, n, color);
			for (const a of [-5, -2, 1, 4]) punto(18, a, 2, brillo);
		} else for (const [n, color] of [[4, '#10191f'], [2, brillo]] as const) for (let k = -9; k <= 9; k++) punto(8 - (k * k) / 14, k, n, color);
	}

	private poner(img: HTMLCanvasElement, x: number, y: number, ex: number, ey: number, cx: number, cy: number) {
		const w = Math.round(img.width * ex), h = Math.round(img.height * ey);
		this.ctx.drawImage(img, Math.round(x - w / 2 - cx), Math.round(y - h + 1 - cy), w, h);
	}

	private heroe(p: Partida, i: number, dt: number, cx: number, cy: number) {
		const h = p.heroes[i], { ctx } = this;
		const fig = figuraDe(`h-${h.personaje}`);
		const lado = Math.cos(h.mira) < 0 ? 1 : 0;
		const v = Math.hypot(h.vx, h.vy);
		const paso = (this.pasos[i] = v > 12 ? this.pasos[i] + dt * v * 0.11 : 0);
		const x = Math.round(h.x - cx), y = Math.round(h.y - cy);
		ctx.fillStyle = 'rgba(8,14,20,.5)';
		ctx.fillRect(x - 6, y - 1, 12, 3);
		if (h.caido) {
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(Math.PI / 2);
			ctx.drawImage(fig.cuadros[0].normal[0], -9, -8);
			ctx.restore();
			if (p.heroes.length > 1) {
				this.anillo(x, y, 24, '#8fd68a', 0.5);
				ctx.fillStyle = '#10191f';
				ctx.fillRect(x - 13, y - 20, 26, 5);
				ctx.fillStyle = '#8fd68a';
				ctx.fillRect(x - 12, y - 19, Math.round(24 * h.socorro), 3);
			}
			return;
		}
		if (h.impulso > 0 && h.esquive <= 0) this.anillo(x, y - 6, 12, '#ffd34d', 0.7);
		const guino = (p.tiempo + i * 1.3) % 3.4 < 0.12;
		const cuadro = fig.cuadros[v > 12 ? [1, 2, 3, 2][Math.floor(paso * 1.6) % 4] : guino ? 4 : 0];
		const parpadea = h.invulnerable > 0 && Math.floor(p.tiempo * 20) % 2 === 0;
		const brinco = v > 12 ? Math.abs(Math.sin(paso * Math.PI)) * 2 : 0;
		const respira = v > 12 ? 1 : 1 + Math.sin(p.tiempo * 3) * 0.03;
		// El arma barre durante el golpe y descansa al costado el resto del tiempo.
		const t = h.tajo / DURA_TAJO, clase = this.golpes[i], g = GOLPES[h.arma.tipo][clase], basica = ARMAS[h.arma.tipo].forma;
		const forma = basica === 'bala' ? 'bala' : g.forma;
		const pegando = h.tajo > 0;
		let ang = lado ? Math.PI * 0.8 : Math.PI * 0.2, lejos = 2;
		if (forma === 'bala') { ang = h.mira; lejos = pegando ? 1 : 3; }
		else if (pegando && forma === 'linea') { ang = h.mira; lejos = 4 + Math.sin(t * Math.PI) * 20; }
		else if (pegando) ang = h.mira + h.mano * (0.5 - t) * (g.medida > 3 ? 6.3 : 2.3 + (clase === 'tres' ? 1.1 : 0));
		if (h.carga > 0) { ang = h.mira + (lado ? 1 : -1) * 2.3; lejos = 1 - (h.carga / CARGA.llena) * 3; }
		const brillo = h.arma.rareza ? RAREZAS[h.arma.rareza].color : '#eaf6ef';
		const armar = () => this.arma(h.arma.tipo, x + Math.cos(ang) * lejos, y - 7 - brinco + Math.sin(ang) * lejos, ang, brillo);
		const atras = Math.sin(ang) < 0;
		if (h.carga > 0) {
			const lleno = h.carga / CARGA.llena;
			const n = Math.round(lleno * 16);
			ctx.fillStyle = lleno >= 1 ? (Math.floor(p.tiempo * 16) % 2 ? '#fffbe8' : '#ffd34d') : '#ffd34d';
			for (let k = 0; k < n; k++) { const a = (k / 16) * 6.2832 - 1.57; ctx.fillRect(Math.round(x + Math.cos(a) * 14), Math.round(y - 7 + Math.sin(a) * 14), 2, 2); }
		}
		if (h.remate > 0) for (let k = 0; k < 4; k++) {
			const a = p.tiempo * 9 + k * 1.57;
			ctx.fillStyle = k % 2 ? '#a8e6e1' : '#ffffff';
			ctx.fillRect(Math.round(x + Math.cos(a) * 12), Math.round(y - 8 + Math.sin(a) * 6), 2, 2);
		}
		if (atras) armar();
		// El cuerpo acompaña: se lanza al pegar, se agacha al cargar.
		const empuje = pegando ? Math.sin(t * Math.PI) * (clase === 'uno' || clase === 'dos' ? 2 : 4) : 0;
		const agacha = h.carga > 0 ? 0.1 * (h.carga / CARGA.llena) : 0;
		this.poner((parpadea ? cuadro.blanco : cuadro.normal)[lado], h.x + Math.cos(h.mira) * empuje, h.y - brinco + Math.sin(h.mira) * empuje, 1 + agacha + empuje * 0.02, respira - agacha - empuje * 0.015, cx, cy);
		if (!atras) armar();
	}

	private arco(a: Arco, x: number, y: number, cx: number, cy: number) {
		const { ctx } = this;
		const { forma, medida } = a.g, alcance = a.g.alcance * a.largo;
		const t = 1 - a.vida / a.dura;
		if (forma === 'linea') {
			const ancho = Math.max(1, Math.round(medida / 5));
			for (let j = -ancho; j <= ancho; j++) {
				ctx.fillStyle = j ? a.color : '#fffbe8';
				const tope = alcance * (1 - Math.abs(j) / (ancho + 2));
				for (let k = 10; k < tope; k += 2) if (Math.abs(k / alcance - t) < 0.5) ctx.fillRect(Math.round(x + Math.cos(a.dir) * k - Math.sin(a.dir) * j * 3 - cx), Math.round(y - 5 + Math.sin(a.dir) * k + Math.cos(a.dir) * j * 3 - cy), 3, 2);
			}
			return;
		}
		const hasta = Math.min(1, t * 1.8), desde = Math.max(0, t * 1.8 - 0.8);
		const cada = Math.min(0.03, 1.2 / (medida * alcance));
		for (let s = desde; s < hasta; s += cada) {
			const ang = a.dir + a.mano * (s - 0.5) * medida * 2;
			const grosor = a.grueso * (medida > 3 ? 1 : Math.sin(Math.PI * s)) * (1 - t * 0.6);
			for (let r = 0; r < grosor; r += 2) {
				ctx.fillStyle = r < grosor / 3 ? '#fffbe8' : a.color;
				ctx.fillRect(Math.round(x + Math.cos(ang) * (alcance - r) - cx), Math.round(y - 5 + Math.sin(ang) * (alcance - r) - cy), 2, 2);
			}
		}
	}

	private suelo(cx: number, cy: number) {
		const { ctx } = this;
		const z = SUELOS[this.zona];
		const x0 = Math.floor(cx / LOSA), y0 = Math.floor(cy / LOSA);
		for (let j = y0; j <= y0 + Math.ceil(this.alto / LOSA) + 1; j++) {
			for (let i = x0; i <= x0 + Math.ceil(this.ancho / LOSA) + 1; i++) {
				const x = i * LOSA - cx, y = j * LOSA - cy;
				const zona = ruido(Math.floor(i / 3), Math.floor(j / 2));
				ctx.fillStyle = zona < 0.25 ? z.pasto[2] : zona > 0.72 ? z.pasto[1] : z.pasto[0];
				ctx.fillRect(x, y, LOSA, LOSA);
				const n = ruido(i + 999, j - 77), a = Math.floor(ruido(i, j + 5) * 10), b = Math.floor(ruido(i + 5, j) * 10);
				if (n < 0.3) {
					ctx.fillStyle = z.brizna;
					ctx.fillRect(x + a, y + b + 1, 1, 3);
					ctx.fillRect(x + a + 2, y + b, 1, 4);
					ctx.fillRect(x + a + 4, y + b + 2, 1, 2);
				} else if (n < 0.35) {
					ctx.fillStyle = z.piedra[0];
					ctx.fillRect(x + a, y + b + 1, 7, 4);
					ctx.fillStyle = z.piedra[1];
					ctx.fillRect(x + a, y + b, 6, 3);
					ctx.fillStyle = z.piedra[2];
					ctx.fillRect(x + a + 1, y + b, 3, 1);
				} else if (n < 0.39) {
					ctx.fillStyle = z.brizna;
					ctx.fillRect(x + a + 1, y + b + 2, 1, 3);
					ctx.fillStyle = z.flor;
					ctx.fillRect(x + a, y + b + 1, 3, 1);
					ctx.fillRect(x + a + 1, y + b, 1, 3);
				}
			}
		}
	}

	/** Noche por anillos alrededor de la luz del héroe, sin degradado liso. */
	private penumbra(hx: number, hy: number) {
		const lado = Math.ceil(Math.hypot(this.ancho, this.alto)) * 2;
		if (!this.sombra || this.zonaSombra !== this.zona) {
			this.zonaSombra = this.zona;
			const [c, x] = lienzo(lado, lado);
			const base = Math.max(this.ancho, this.alto);
			for (let k = 0; k < 6; k++) {
				x.fillStyle = `rgba(${SUELOS[this.zona].noche},.17)`;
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
