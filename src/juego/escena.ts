// Dibuja una partida en un lienzo de baja resolución que el CSS agranda con píxeles nítidos.
import { mezclar } from './pincel';
import { ARMAS, ELEMENTOS, ELITES, GOLPES, PACTOS, MATERIALES, REACCIONES, SITIOS, type Sitio, OLAS_POR_ZONA, RAREZAS, RASGOS, jefeDe, zonaDe, type Pacto, type ClaseGolpe, type Elemento, type Golpe, type TipoArma } from '../nucleo/datos';
import { corto } from '../nucleo/numeros';
import { armado, CARGA, DURA_TAJO, formaHeroe, largoDe, LARGO_HAZ, nombreOficio, type Bicho, type Campo, type Heroe, type Partida } from '../nucleo/simulacion';
import { type Lamina, figuraDe, avanzarCola, cuadro, FINO, precalentar, type Cual } from './figuras';
import { alto, armaGirada, CENTRO_ARMA, corazon, espesura, gema, pieza, prenda, PUEBLO, ADENTRO, ruido, veta } from './objetos';
import { almacen, apartar, lienzo, numero, pegar, type Recorte } from './sprites';
import { Suelo } from './suelo';
import { quienEn, type Tocable } from '../nucleo/tocar';

interface Chispa { x: number; y: number; vx: number; vy: number; vida: number; color: string; /** Vuela hacia el héroe. */ iman?: boolean }
interface Cifra { x: number; y: number; texto: string; vida: number; color: string; tam: number }
interface Arco { h: number; dir: number; vida: number; dura: number; mano: number; g: Golpe; largo: number; grueso: number; color: string }
interface Onda { x: number; y: number; r: number; vida: number; color: string; claro: string }
interface Trazo { x: number; y: number; hx: number; hy: number; vida: number; color: string }
interface Cono { x: number; y: number; dir: number; vida: number; color: string; claro: string }

const NOCHE = ['26,30,62', '44,16,48', '24,24,66', '10,10,34', '34,44,60', '30,34,84', '40,24,60', '12,8,34'];
const TIERRA = ['#406f6b', '#754a65', '#566488', '#363c69', '#4b5966', '#4e5f8c', '#8f6d5f', '#3d3766'];
const PUERTA: Record<Pacto, Lamina> = { furia: 'pFuria', enjambre: 'pEnjambre', nobleza: 'pNobleza', cristal: 'pCristal', acero: 'pAcero', cosecha: 'pCosecha' };
/** Lo que decora el pueblo: pieza, lugar. */
const PLAZA: [Lamina, number, number][] = [['casaLila', -168, -92], ['casaCupula', 172, -88], ['farola', -44, -44], ['farola', 46, -44], ['pozo', 20, 74], ['barril', -128, -12], ['cajas', -118, 66], ['letrero', -34, 92], ['cerca', -170, 24], ['cerca', -136, 24], ['cerca', 150, 20], ['cerca', 184, 20], ['farola', -116, 96], ['barril', 128, -8]];
/** Redondea a medio punto del mundo: un píxel fino. */
const px = (v: number) => Math.round(v * FINO) / FINO;

const discos = almacen<Recorte>();
/** Los discos se repiten muchísimo: se pintan una vez y luego se estampan. */
function discoHecho(r: number, color: string, chato: number): Recorte {
	const w = Math.max(1, Math.round(r * FINO)), h = Math.max(1, Math.round(r * chato * FINO)), k = `${w}|${h}|${color}`;
	let c = discos.get(k);
	if (c) return c;
	const [q, x] = apartar(w * 2, h * 2);
	x.fillStyle = color;
	for (let j = 0; j < h * 2; j++) {
		const m = Math.round(w * Math.sqrt(1 - ((j + 0.5 - h) / h) ** 2));
		x.fillRect(q.sx + w - m, q.sy + j, m * 2, 1);
	}
	discos.set(k, (c = q));
	return c;
}

const COLOR_MUERTE: Record<string, string> = {
	murmullo: '#5c9c9c', zarpa: '#d5513f', saltarin: '#f0a93c', mole: '#93944a', polilla: '#c79ac4', escupidor: '#a06cb0', hinchado: '#ea5a5a',
	topo: '#93944a', bostezo: '#8fd0b0', tejedor: '#b775b5', copion: '#f0b63c', racimo: '#8fd0b0', campanero: '#f0b63c', ladron: '#953b50', cangrejo: '#d2434f', medusa: '#ffe777', curandero: '#d98445',
	erizo: '#ffe3b8', vela: '#ffd34d', cometa: '#92d9c8', cascara: '#8f7090', reina: '#8c2648', sapo: '#b8a0b8', abuela: '#8db8d2', relojero: '#d98c44', noche: '#c8433f',
	escudero: '#4f8a80', llamador: '#ffb52e', sombra: '#7a3f86', rey: '#c8453f', madre: '#6fae93', farero: '#fbc46c'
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
	/** Para que dos letreros seguidos no se encimen. */
	private letrero = 0;
	private viento = { dir: 0, vida: 0 };
	private abierto = { x: 0, y: 0, vida: 0 };
	/** Segundos de amanecer tras vencer a La Noche. */
	private alba = 0;
	private heroeEn = { x: 0, y: 0 };
	/** Lo que está señalado en el mapa. */
	senalada: Tocable | null = null;
	/** Héroe que sigue la cámara. */
	yo = 0;
	private sombra: HTMLCanvasElement | null = null;
	private zonaSombra = -1;
	private piso = new Suelo();
	/** Qué hay en cada celda de árboles, para no volver a sortearlo. */
	private arboles = new Map<number, { x: number; y: number; n: number } | null>();
	private zonaArboles = -1;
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
		// Una pestaña que todavía no se ve mide cero, y un lienzo de cero no se puede dibujar.
		const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
		// Cada píxel fino debe ocupar un número entero de píxeles de la pantalla.
		const dpr = Math.max(1, devicePixelRatio || 1);
		const fino = Math.max(1, Math.round((Math.min(w / 180, h / 215) * dpr) / FINO));
		this.escala = (fino * FINO) / dpr;
		this.ancho = Math.ceil(w / this.escala);
		this.alto = Math.ceil(h / this.escala);
		this.cv.width = this.ancho * FINO;
		this.cv.height = this.alto * FINO;
		this.cv.style.width = `${this.ancho * this.escala}px`;
		this.cv.style.height = `${this.alto * this.escala}px`;
		this.sombra = null;
		this.ctx.imageSmoothingEnabled = false;
		this.ctx.setTransform(FINO, 0, 0, FINO, 0, 0);
	}

	limpiar() {
		this.chispas = [];
		this.cifras = [];
		this.arcos = [];
		this.estela = [];
		this.ondas = [];
		this.trazos = [];
		this.conos = [];
		this.senalada = null;
	}

	/** Ángulo del héroe a un punto de la ventana. */
	apuntar(p: Partida, px: number, py: number) {
		return Math.atan2(py / this.escala - (p.heroes[this.yo].y - 7 - this.camara.y), px / this.escala - (p.heroes[this.yo].x - this.camara.x));
	}

	/** Un punto de la ventana, en el mundo. */
	mundo(px: number, py: number) { return { x: px / this.escala + this.camara.x, y: py / this.escala + this.camara.y }; }

	private explotar(x: number, y: number, n: number, color: string, fuerza = 90) {
		for (let i = 0; i < n && this.chispas.length < 400; i++) {
			const a = Math.random() * Math.PI * 2, v = fuerza * (0.3 + Math.random());
			this.chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0.25 + Math.random() * 0.35, color });
		}
	}

	/** Oro y materiales que vuelan hacia el héroe. */
	private volar(x: number, y: number, n: number, color: string) {
		for (let k = 0; k < n && this.chispas.length < 400; k++) {
			const a = Math.random() * 6.28, v = 60 + Math.random() * 90;
			this.chispas.push({ x, y: y - 5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1.6, color, iman: true });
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
					const especial = e.golpe === 'carga' || e.golpe === 'remate', largo = largoDe(armado(h));
					this.golpes[e.h] = e.golpe;
					const dura = especial ? 0.26 : e.golpe === 'tres' ? 0.2 : DURA_TAJO;
					if (g.forma !== 'bala' && g.forma !== 'area') this.arcos.push({
						h: e.h, dir: e.dir, vida: dura, dura, mano: e.mano, g, largo, grueso: especial ? 16 : e.golpe === 'tres' ? 12 : e.arma === 'dagas' || e.arma === 'punos' ? 5 : 9,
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
					this.cifra({ x: e.x + (Math.random() - 0.5) * 14, y: e.y - 16, texto: corto(e.dano), vida: grande ? 0.9 : 0.6, color, tam: grande ? 1.5 : 1 });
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
this.volar(e.x, e.y, jefe ? 24 : 2, '#ffd34d');
					if (jefe) { sacudir(9); pausa = 0.25; } else if (e.especie === 'mole') { sacudir(5); pausa = Math.max(pausa, 0.07); }
					break;
				}
				case 'herida':
					this.cifra({ x: e.x, y: e.y - 26, texto: '-' + corto(e.dano), vida: 0.9, color: '#ff6a55', tam: 1 });
					this.explotar(e.x, e.y - 8, 10, '#e8573a');
					if (e.h === this.yo) { sacudir(4); pausa = Math.max(pausa, 0.05); }
					break;
				case 'ola':
					precalentar([...new Set(p.porNacer), ...(e.ola % OLAS_POR_ZONA === OLAS_POR_ZONA - 1 ? [jefeDe(e.ola + 1, p.ruta)] : [])]);
					break;
				case 'cura': this.explotar(e.x, e.y - 8, 5, '#8fd68a', 50); break;
				case 'burla':
					this.explotar(e.x, e.y - 8, 26, '#a8e6e1', 170);
					this.ondas.push({ x: e.x, y: e.y - 6, r: 34, vida: 0.3, color: '#a8e6e1', claro: '#ffffff' });
					break;
				case 'choque': this.explotar(e.x, e.y - 6, 14, '#ffe08a', 140); sacudir(3); pausa = Math.max(pausa, 0.03); break;
				case 'cargado': this.explotar(p.heroes[e.h].x, p.heroes[e.h].y - 8, 16, '#fffbe8', 120); break;
				case 'quiebre':
					this.cifras.push({ x: e.x, y: e.y - 40, texto: 'ROTO', vida: 1.4, color: '#ffd34d', tam: 2.5 });
					this.explotar(e.x, e.y - 12, 50, '#ffd34d', 200);
					sacudir(8);
					pausa = 0.14;
					break;
				case 'hito': case 'marca': {
					const gana = e.tipo === 'marca';
					this.explotar(e.x, e.y - 10, gana ? 34 : 12, '#ffd34d', gana ? 150 : 100);
					if (gana) this.ondas.push({ x: e.x, y: e.y - 4, r: 30, vida: 0.3, color: '#ffd34d', claro: '#fffbe8' });
					if (e.h === this.yo) this.cifras.push({ x: e.x, y: e.y - 36 - (this.letrero = (this.letrero + 9) % 27), texto: `${nombreOficio(e.oficio)} ${e.puntos}`, vida: 1.2, color: '#ffe9a0', tam: gana ? 1.5 : 1 });
					break;
				}
				case 'pica': this.explotar(e.x, e.y - 4, 7, { madera: '#c98d78', piedra: '#cfc8d6', hierba: '#a9dc8a' }[e.clase], 90); sacudir(1); break;
				case 'material': if (e.h === this.yo) this.volar(e.x, e.y, Math.min(4, e.n + 1), MATERIALES[e.material].color); break;
				case 'piso': this.explotar(p.heroes[0].x, p.heroes[0].y - 10, 50, e.bien ? '#ffd34d' : '#8f97a8', 160); break;
				case 'pacto': this.explotar(p.heroes[0].x, p.heroes[0].y - 10, 60, PACTOS[e.cual].color, 160); sacudir(4); break;
				case 'amanece': this.alba = 6; this.explotar(p.heroes[0].x, p.heroes[0].y - 10, 120, '#fff2b0', 220); sacudir(9); break;
				case 'robo': this.cifras.push({ x: e.x, y: e.y - 30, texto: `-${e.oro} ORO`, vida: 1.1, color: '#ffd34d', tam: 1.5 }); this.explotar(e.x, e.y - 8, 14, '#ffd34d', 130); break;
				case 'encuentro': if (e.clase === 'cofre') this.abierto = { x: e.x, y: e.y, vida: 1.6 }; this.explotar(e.x, e.y - 8, 40, e.bien ? '#ffd34d' : '#8f97a8', 150); sacudir(3); break;
				case 'rafaga': this.viento = { dir: e.dir, vida: 0.9 }; break;
				case 'portal': this.explotar(e.x, e.y - 14, 60, '#c79af0', 130); this.ondas.push({ x: e.x, y: e.y - 10, r: 44, vida: 0.3, color: '#c79af0', claro: '#ffffff' }); break;
				case 'llega': this.limpiar(); break;
				case 'hecho': this.explotar(p.heroes[e.h].x, p.heroes[e.h].y - 10, 30, RAREZAS[e.rareza].color, 140); break;
				case 'levanta': this.explotar(p.heroes[e.h].x, p.heroes[e.h].y - 8, 40, '#fff2b0', 150); break;
				case 'cae': if (e.de === this.yo && e.rareza >= 2) this.explotar(e.x, e.y, 14 * e.rareza, RAREZAS[e.rareza].color, 60 + e.rareza * 30); break;
				case 'cadena': this.trazos.push({ x: e.x, y: e.y - 5, hx: e.hx, hy: e.hy - 5, vida: 0.18, color: ELEMENTOS[e.e].claro }); break;
				case 'hechizo': {
					const { color, claro } = ELEMENTOS[e.hechizo.e];
					if (e.hechizo.f === 'cono') this.conos.push({ x: e.x, y: e.y - 5, dir: e.dir, vida: 0.3, color, claro });
					sacudir(1.5);
					break;
				}
				case 'reaccion': {
					const x = REACCIONES[e.cual], [a, b] = x.de.map((k) => ELEMENTOS[k]);
					this.cifras.push({ x: e.x, y: e.y - 30, texto: x.nombre, vida: 1, color: b.claro, tam: 1.5 });
					this.ondas.push({ x: e.x, y: e.y - 3, r: Math.max(26, e.r), vida: 0.3, color: a.color, claro: b.claro });
					this.explotar(e.x, e.y - 5, 16, a.color, 170);
					this.explotar(e.x, e.y - 5, 16, b.color, 130);
					sacudir(3);
					pausa = Math.max(pausa, 0.04);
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
		ctx.globalAlpha = 1;
		const yo = p.heroes[this.yo];
		const f = Math.min(1, dt * 4);
		this.foco.x += (this.focoDeseado.x - this.foco.x) * f;
		this.foco.y += (this.focoDeseado.y - this.foco.y) * f;
		this.temblor = this.calma ? 0 : Math.max(0, this.temblor - dt * 14);
		this.camara.x = px(yo.x - ancho * this.foco.x + (Math.random() - 0.5) * this.temblor * this.sacudida);
		this.camara.y = px(yo.y - 8 - alto * this.foco.y + (Math.random() - 0.5) * this.temblor * this.sacudida);
		const cx = this.camara.x, cy = this.camara.y;
		this.zona = p.lugar === 'pueblo' ? PUEBLO : p.lugar === 'arma' ? ADENTRO : zonaDe(p.ola, p.ruta);
		avanzarCola();
		this.heroeEn = yo;
		const altos = this.suelo(cx, cy);

		for (const m of p.marcas) {
			const c = m.hechizo ? ELEMENTOS[m.hechizo.e].color : '#ff5a3c';
			const t = 1 - m.reloj / m.total;
			this.anillo(m.x - cx, m.y - cy, m.r, c, m.de < 0 ? 0.85 : 0.5);
			this.disco(m.x - cx, m.y - cy, m.r * t, c, m.de < 0 ? 0.28 : 0.18);
			if (m.hechizo?.f === 'lluvia') {
				const { color, claro } = ELEMENTOS[m.hechizo.e], gx = m.x - cx + m.reloj * 60, gy = m.y - cy - 4 - m.reloj * 260;
				for (let k = 6; k > 0; k--) this.disco(gx + k * 0.9, gy - k * 3.6, 3.6 * (1 - k * 0.13), color, 0.6 - k * 0.08);
				this.disco(gx, gy, 3.8, color, 1);
				this.disco(gx - 0.5, gy, 2.2, claro, 1);
			}
		}
		for (const c of p.campos) if (c.modo === 'campo' || c.modo === 'trampa') this.campo(c, p.tiempo, cx, cy);
		// Avisos de embestida: van bajo todos para que siempre se lean.
		for (const b of p.bichos) if (b.fase === 'avisa' && b.especie !== 'llamador' && b.especie !== 'hinchado') {
			const r = RASGOS[b.especie], t = 1 - b.reloj / r.aviso;
			ctx.fillStyle = '#ff7a4a';
			const largo = r.jefe ? 120 : 40;
			for (let k = r.radio; k < r.radio + largo * t; k += 4) ctx.fillRect(px(b.x + Math.cos(b.dir) * k - cx), px(b.y + Math.sin(b.dir) * k - cy), 2, 2);
		}
		for (const b of p.botin) if (b.de === this.yo) this.botin(b, p.tiempo, cx, cy);

		this.estela = this.estela.filter((s) => (s.vida -= dt) > 0);
		for (const h of p.heroes) if (h.esquive > 0) this.estela.push({ x: h.x, y: h.y, vida: 0.18, lado: Math.cos(h.mira) < 0 ? 1 : 0, h });
		for (const s of this.estela) {
			ctx.globalAlpha = s.vida * 2.5;
			this.poner(cuadro(figuraDe(s.h.personaje, formaHeroe(s.h)), { t: 0.75, anda: true, a: 0, ojos: true }).blanco[s.lado], s.x, s.y, 1, 1, cx, cy);
		}
		ctx.globalAlpha = 1;

		const cosas: { y: number; pinta: () => void }[] = altos;
		cosas.push(...p.heroes.map((h, i) => ({ y: h.y, pinta: () => this.heroe(p, i, dt, cx, cy) })));
		for (const b of p.bichos) if (b.x > cx - 40 && b.x < cx + ancho + 40 && b.y > cy - 40 && b.y < cy + alto + 70) cosas.push({ y: b.y, pinta: () => this.bicho(p, b, cx, cy) });
		for (const v of p.vetas) cosas.push({ y: v.y, pinta: () => {
			const img = veta(v.clase), w = img.width / FINO, h = img.height / FINO, x = v.x - cx, y = v.y - cy;
			this.pie(x, y, w * 0.42, 2.6);
			pegar(ctx, img, px(x - w / 2 + (v.golpe > 0 ? Math.sin(p.tiempo * 90) * 1.5 : 0)), px(y - h + 2), w, h);
			// Un brillo que lo separa de los adornos.
			const t = (p.tiempo * 0.7 + v.id * 0.37) % 1;
			if (t < 0.3) { const n = t < 0.15 ? 3 : 2; ctx.fillStyle = '#fffbe8'; ctx.fillRect(px(x + 4 - n), px(y - h * 0.7), n * 2, 1); ctx.fillRect(px(x + 3.5), px(y - h * 0.7 - n + 0.5), 1, n * 2); }
		} });
		for (const q of p.puertas) cosas.push({ y: q.y, pinta: () => this.portal(q.x - cx, q.y - cy, p.tiempo, PUERTA[q.pacto], PACTOS[q.pacto].color) });
		if (p.encuentro) { const q = p.encuentro; cosas.push({ y: q.y, pinta: () => {
			const img = pieza(q.clase), w = img.width / FINO, h = img.height / FINO, x = q.x - cx, y = q.y - cy;
			this.pie(x, y, w * 0.42, 3);
			pegar(ctx, img, px(x - w / 2), px(y - h + 2), w, h);
			this.ctx.fillStyle = '#ffd34d';
			ctx.fillRect(px(x - 1), px(y - h - 9 + Math.sin(p.tiempo * 5) * 1.5), 2, 5);
			ctx.fillRect(px(x - 1), px(y - h - 2.5 + Math.sin(p.tiempo * 5) * 1.5), 2, 2);
		} }); }
		if ((this.abierto.vida -= dt) > 0) {
			const q = this.abierto, img = pieza('cofreAbierto'), w = img.width / FINO, h = img.height / FINO, salta = Math.max(0, Math.sin((1.6 - q.vida) * 9)) * 5 * Math.max(0, q.vida - 0.8);
			cosas.push({ y: q.y, pinta: () => { ctx.globalAlpha = Math.min(1, q.vida * 2.5); pegar(ctx, img, px(q.x - cx - w / 2), px(q.y - cy - h + 2 - salta), w, h); ctx.globalAlpha = 1; } });
		}
		if (p.portal) cosas.push({ y: p.portal.y, pinta: () => this.portal(p.portal!.x - cx, p.portal!.y - cy, p.tiempo) });
		if (p.lugar === 'pueblo') this.pueblo(p, cosas, cx, cy);
		cosas.sort((a, b) => a.y - b.y).forEach((c) => c.pinta());

		for (const c of p.campos) if (c.modo === 'orbe' || c.modo === 'haz') this.campo(c, p.tiempo, cx, cy);
		for (const v of p.balas) this.bala(v, p.tiempo, cx, cy);
		for (const c of this.conos) {
			// Lenguas que salen del puño y se deshacen en la punta.
			const t = 1 - c.vida / 0.3, frente = 82 * Math.min(1, t * 1.7);
			for (let k = 0; k < 46; k++) {
				const q = ruido(k, 7), d = frente * Math.sqrt(ruido(k, 3)), a = c.dir + (q - 0.5) * 1.15 + Math.sin(t * 9 + k) * 0.05;
				const tam = (2 + 5.5 * ruido(k, 11)) * (1 - t * 0.75) * (0.55 + d / 110);
				const x = c.x + Math.cos(a) * d - cx, y = c.y + Math.sin(a) * d - cy;
				this.disco(x, y, tam, c.color, 0.75);
				if (k % 2) this.disco(x - Math.cos(a) * tam * 0.3, y - Math.sin(a) * tam * 0.3, tam * 0.55, c.claro, 0.9);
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
				ctx.fillRect(px(t.x + (t.hx - t.x) * q + s - cx), px(t.y + (t.hy - t.y) * q + s - cy), 2, 2);
			}
		}
		this.trazos = this.trazos.filter((t) => (t.vida -= dt) > 0);

		for (const a of this.arcos) if (p.heroes[a.h]) this.arco(a, p.heroes[a.h].x, p.heroes[a.h].y, cx, cy);
		this.arcos = this.arcos.filter((a) => (a.vida -= dt) > 0);

		this.chispas = this.chispas.filter((c) => {
			c.vida -= dt;
			if (c.iman && c.vida < 1.35) {
				const dx = yo.x - c.x, dy = yo.y - 10 - c.y, d = Math.hypot(dx, dy) || 1, v = 160 + (1.35 - c.vida) * 420;
				if (d < 9) return false;
				c.vx = (dx / d) * v; c.vy = (dy / d) * v;
			}
			c.x += c.vx * dt;
			c.y += c.vy * dt;
			c.vx *= 0.92;
			c.vy *= 0.92;
			ctx.fillStyle = c.color;
			const t = c.vida > 0.35 ? 2 : c.vida > 0.18 ? 1.5 : 1;
			ctx.fillRect(px(c.x - cx), px(c.y - cy), t, t);
			return c.vida > 0;
		});

		if (p.lugar !== 'pueblo') this.penumbra(px(yo.x - cx), px(yo.y - 8 - cy));

		this.sePuedeTocar(p, cx, cy);

		if (this.zona === 4) for (let k = 0; k < 9; k++) {
			// Bancos de bruma que pasan por encima.
			const vx = ruido(k, 41) * 14 + 5, w = ancho + 260, x = ((ruido(k, 42) * w + p.tiempo * vx - cx * 0.9) % w + w) % w - 130, y = ((ruido(k, 43) * (alto + 120) - cy * 0.9) % (alto + 120) + alto + 120) % (alto + 120) - 60;
			for (let j = 0; j < 7; j++) this.disco(x + (j - 3) * 19, y + Math.sin(j * 2 + k) * 7, 34 - Math.abs(j - 3) * 6, '#cdbfe0', 0.085, 0.4);
		}
		if (this.alba > 0) { this.alba -= dt; ctx.fillStyle = `rgba(255,214,140,${Math.min(0.55, this.alba * 0.14)})`; ctx.fillRect(0, 0, ancho, alto); }
		if (p.freno > 0) {
			// Esquive perfecto: el mundo se enfría mientras dura.
			ctx.fillStyle = `rgba(120,215,230,${Math.min(0.16, p.freno * 0.4)})`;
			ctx.fillRect(0, 0, ancho, alto);
		}
		// Lo que amenaza se ve también en lo oscuro.
		for (const v of p.balas) if (v.de < 0) this.bala(v, p.tiempo, cx, cy);
		const otro = p.heroes[1 - this.yo];
		if (otro) this.flecha(otro.x - cx, otro.y - 8 - cy, otro.caido ? '#ff6a55' : '#8fd68a');

		if ((this.viento.vida -= dt) > 0) {
			ctx.fillStyle = 'rgba(240,248,255,.5)';
			for (let k = 0; k < 26; k++) {
				const q = (ruido(k, 1) + this.viento.vida * 1.6) % 1, a = this.viento.dir, x0 = ruido(k, 2) * ancho, y0 = ruido(k, 3) * alto;
				for (let j = 0; j < 12; j++) ctx.fillRect(px(x0 + Math.cos(a) * ((0.5 - q) * 260 + j * 2)), px(y0 + Math.sin(a) * ((0.5 - q) * 260 + j * 2)), 2, 1);
			}
		}
		this.cifras = this.cifras.filter((c) => {
			c.vida -= dt;
			c.y -= dt * 26;
			numero(ctx, c.texto, c.x - cx, c.y - cy, c.color, c.tam);
			return c.vida > 0;
		});
	}

	private bicho(p: Partida, b: Bicho, cx: number, cy: number) {
		const { ctx } = this;
		const { radio: r, jefe, aviso } = RASGOS[b.especie];
		const x = b.x - cx, y = b.y - cy;
		const salto = b.fase === 'salta' ? Math.sin(Math.min(1, b.reloj / 0.7) * Math.PI) * (jefe ? 60 : 34) : 0;
		const vuelo = b.especie === 'polilla' || b.especie === 'cometa' || b.especie === 'medusa' ? 9 + Math.sin(p.tiempo * 9 + b.id) * 2 : b.especie === 'sombra' || b.especie === 'llamador' ? 2 + Math.sin(p.tiempo * 4 + b.id) : 0;
		this.pie(x, y, r * 1.15, jefe ? 6 : r * 0.36);
		const quieto = b.aturdido > 0;
		const anda = b.fase === 'camina' && !quieto;
		const ritmo = (b.especie === 'zarpa' ? 2.6 : b.especie === 'polilla' || b.especie === 'cometa' ? 3.4 : jefe ? 1.1 : 1.7) * (b.lento > 0 ? 0.45 : 1);
		const a = b.fase === 'avisa' ? 1 - b.reloj / aviso : b.aspira > 0 ? 1 : b.fase === 'embiste' ? 1 : b.fase === 'salta' ? 0.35 : 0;
		const c = cuadro(b.especie, { t: quieto ? 0 : p.tiempo * (anda ? ritmo : 0.7) + b.id * 0.37, anda, a: Math.max(0, a), ojos: !quieto && (p.tiempo + b.id * 0.7) % 3.1 > 0.12 });
		const img = (b.destello > 0 ? c.blanco : c.normal)[(b.especie === 'escudero' ? Math.cos(b.dir) < 0 : b.especie === 'ladron' && b.turno ? p.heroes[this.yo].x > b.x : p.heroes[this.yo].x < b.x) ? 1 : 0];
		const ancho = img.width / FINO, altura = img.height / FINO;
		if (b.fase === 'nace') {
			// Brota: solo se ve la parte que ya salió del suelo.
			const ver = Math.max(1, Math.min(img.height - 4, Math.round((img.height - 4) * (1 - b.reloj / (jefe ? 1.4 : 0.7)))));
			ctx.drawImage(img.cv, img.sx, img.sy, img.width, ver, px(x - ancho / 2), px(y - ver / FINO), ancho, ver / FINO);
			this.disco(x, y + 0.5, r + 2, TIERRA[this.zona], 1, 0.3);
			for (let k = 0; k < 5; k++) this.disco(x + Math.cos(k * 1.3 + b.id) * (r + 1), y + Math.sin(k * 2.1) * 1.5 - Math.abs(Math.sin(p.tiempo * 20 + k)) * 3, 1.5, TIERRA[this.zona], 1);
			return;
		}
		if (b.fase === 'salta' && (b.especie === 'topo' || b.especie === 'reina')) {
			// Va bajo tierra: solo se ve el montón que avanza.
			for (let k = 0; k < 7; k++) this.disco(x + Math.cos(k * 0.9) * r * 0.7, y + Math.sin(k * 1.7) * 2 - Math.abs(Math.sin(p.tiempo * 16 + k)) * (jefe ? 6 : 3), jefe ? 5 : 2.6, TIERRA[this.zona], 1);
			return;
		}
		if (b.aspira > 0) for (let k = 0; k < 16; k++) {
			const q = (p.tiempo * 1.8 + k / 16) % 1, a = k * 2.4 + q, d = (1 - q) * (jefe ? 150 : 100) + r;
			ctx.globalAlpha = q;
			ctx.fillStyle = k % 2 ? '#cfeee0' : '#ffffff';
			ctx.fillRect(px(x + Math.cos(a) * d), px(y - 10 + Math.sin(a) * d * 0.7), 2, 2);
			ctx.globalAlpha = 1;
		}
		if (b.prisa > 0) { ctx.fillStyle = '#ffd34d'; for (let k = 0; k < 3; k++) ctx.fillRect(px(x + (p.heroes[this.yo].x < b.x ? r + 3 : -r - 7) ), px(y - 6 - k * 5 + Math.sin(p.tiempo * 20 + k)), 4, 1); }
		// Los hinchados se inflan antes de reventar.
		const hincha = b.especie === 'hinchado' && b.fase === 'avisa' ? 1 + (1 - b.reloj / 0.65) * 0.3 : 0;
		const aplasta = hincha || (b.fase === 'avisa' ? 0.92 : b.fase === 'embiste' ? 1.08 : 1);
		const brinco = anda && ['murmullo', 'escupidor', 'saltarin', 'hinchado'].includes(b.especie) ? Math.abs(Math.sin(p.tiempo * 8 + b.id)) * 3 : 0;
		if (b.especie === 'sombra' && b.fase === 'camina') ctx.globalAlpha = 0.72;
		if ((b.especie === 'escudero' || b.especie === 'cangrejo') && !quieto) this.guardia(x, y, r, b.dir);
		if (b.elite.length) {
			// Aro y destellos con el color de cada rasgo: se sabe qué trae antes de pegarle.
			b.elite.forEach((e, k) => {
				const c = ELITES[e].color;
				this.disco(x, y, r + 7 - k * 3, c, 0.34, 0.42);
				ctx.fillStyle = c;
				for (let j = 0; j < 4; j++) { const q = (p.tiempo * 0.9 + j / 4 + k * 0.12) % 1, a = j * 1.57 + k; ctx.fillRect(px(x + Math.cos(a) * (r + 3)), px(y - q * 22), 1.5, 2.5 * (1 - q) + 0.5); }
			});
		}
		// Volando por un golpe se estira; recién golpeado, tirita.
		const vuela = Math.min(1, Math.hypot(b.ex, b.ey) / 260), tirita = quieto && b.aturdido < 0.6 ? Math.sin(p.tiempo * 70) * 1.5 : 0;
		const respira = jefe && !quieto ? Math.sin(p.tiempo * 3.2) * 0.02 : 0;
		const talla = b.elite.includes('gigante') ? 1.5 : b.elite.length ? 1.15 : 1;
		if (b.especie === 'erizo' && b.fase === 'embiste') {
			ctx.save();
			ctx.translate(px(x), px(y - 8));
			ctx.rotate(Math.round(p.tiempo * 16) * (Math.PI / 4) * (Math.cos(b.dir) < 0 ? -1 : 1));
			pegar(ctx, img, -ancho / 2, -altura / 2 - 1, ancho, altura);
			ctx.restore();
		} else this.poner(img, b.x + tirita, b.y - brinco - salto - vuelo, ((hincha || 2 - aplasta) + vuela * 0.25 - respira) * talla, (aplasta - vuela * 0.18 + respira) * talla, cx, cy);
		ctx.globalAlpha = 1;
		const alto = altura - 4 + salto + vuelo;
		if (b.lento > 0) { ctx.fillStyle = ELEMENTOS.hielo.color; ctx.fillRect(px(x - r), px(y), r * 2, 1); }
		if (b.ardor > 0) { ctx.fillStyle = '#ff7a3c'; for (let k = 0; k < 3; k++) ctx.fillRect(px(x - 4 + k * 4), px(y - alto - 1 - ((p.tiempo * 30 + k * 4 + b.id) % 7)), 2, 2); }
		// Huella del último elemento: dice con qué puede reaccionar.
		if (b.aura && b.auraReloj > 0) { ctx.fillStyle = '#3d1033'; ctx.fillRect(px(x - 2.5), px(y - alto - 5.5), 5, 5); ctx.fillStyle = ELEMENTOS[b.aura].color; ctx.fillRect(px(x - 1.5), px(y - alto - 4.5), 3, 3); }
		if (quieto) { ctx.fillStyle = '#ffe14d'; for (let k = 0; k < 3; k++) { const a = p.tiempo * 7 + k * 2.1; ctx.fillRect(px(x + Math.cos(a) * 7), px(y - alto - 2 + Math.sin(a) * 2), 2, 2); } }
		if (b.especie === 'llamador' && b.fase === 'avisa') this.anillo(x, y - 6, 8 + (1 - b.reloj) * 16, '#d8f26b', 0.8);
		if ((b.especie === 'mole' || b.elite.length) && b.vida < b.vidaMax) {
			ctx.fillStyle = '#10191f';
			ctx.fillRect(px(x - 11), px(y - alto - 9), 22, 4);
			ctx.fillStyle = '#ff7a4a';
			ctx.fillRect(px(x - 10), px(y - alto - 8), Math.ceil(20 * (b.vida / b.vidaMax)), 2);
		}
	}
	/** Marca en el suelo el lado que tapa la hoja del escudero. */
	private guardia(x: number, y: number, r: number, dir: number) {
		this.ctx.fillStyle = '#f7e2b4';
		for (let k = -3; k <= 3; k++) { const a = dir + k * 0.26; this.ctx.fillRect(px(x + Math.cos(a) * (r + 7) - 1), px(y + Math.sin(a) * (r + 7) * 0.62 - 1), 2, 2); }
	}
	private campo(c: Campo, t: number, cx: number, cy: number) {
		const { color, claro } = ELEMENTOS[c.hechizo.e], x = c.x - cx, y = c.y - cy;
		// Avisa que se acaba.
		const vive = c.dura < 0.6 ? c.dura / 0.6 : Math.min(1, (c.total - c.dura) * 6);
		if (c.modo === 'haz') {
			for (let k = 6; k < LARGO_HAZ * vive; k += 3) {
				const n = c.r * (0.8 + Math.sin(k * 0.3 - t * 30) * 0.22), hx = x + Math.cos(c.ang) * k, hy = y - 5 + Math.sin(c.ang) * k;
				this.disco(hx, hy, n, color, 0.5);
				if (k % 2) this.disco(hx, hy, n * 0.45, claro, 0.95);
			}
		} else if (c.modo === 'orbe') {
			this.disco(x, y - 6, c.r * 1.7, color, 0.18 * vive);
			this.disco(x, y - 6, c.r * 0.8 * vive, color, 1);
			this.disco(x - 1, y - 7, c.r * 0.45 * vive, claro, 1);
		} else if (c.modo === 'trampa') {
			const listo = c.total - c.dura > 0.5;
			this.anillo(x, y, 9 + Math.sin(t * 5) * (listo ? 1.5 : 0), color, listo ? 0.9 : 0.4);
			this.disco(x, y, listo ? 4 : 2, claro, 0.8);
		} else {
			this.disco(x, y, c.r, color, 0.2 * vive, 0.7);
			this.ctx.fillStyle = claro;
			for (let k = 0; k < 6; k++) {
				const q = (t * 1.3 + k * 0.37 + c.x) % 1, a = k * 2.4 + Math.floor(t * 1.3 + k * 0.37) * 1.7, d = c.r * 0.8 * ((k * 0.618) % 1);
				this.ctx.globalAlpha = (1 - Math.abs(q)) * vive;
				this.ctx.fillStyle = k % 2 ? claro : color;
				this.ctx.fillRect(px(x + Math.cos(a) * d - 1), px(y + Math.sin(a) * d * 0.7 - Math.abs(q) * 14), 2, 3);
			}
			this.ctx.globalAlpha = 1;
		}
	}
	private portal(x: number, y: number, t: number, marco: Lamina = 'pPueblo', color?: string) {
		const img = pieza(marco), w = img.width / FINO, h = img.height / FINO;
		this.pie(x, y, 19, 4);
		for (let k = 0; k < 5; k++) this.disco(x + Math.cos(t * 2 + k) * k * 0.5, y - 17 + Math.sin(t * 2.4 + k) * k * 0.5, 12 - k * 2, color ? [mezclar(color, '#1b1030', 0.7), mezclar(color, '#1b1030', 0.4), color, mezclar(color, '#ffffff', 0.4), '#ffffff'][k] : ['#4b2a78', '#6f42ab', '#9a68d6', '#c79af0', '#f0dcff'][k], 1, 1.35);
		pegar(this.ctx, img, px(x - w / 2), px(y - h + 2), w, h);
		this.ctx.fillStyle = color ?? '#e8c9ff';
		for (let k = 0; k < 8; k++) { const q = (t * 0.5 + k / 8) % 1, a = k * 2.4; this.ctx.fillRect(px(x + Math.cos(a) * 20 * (1 - q)), px(y - 17 + Math.sin(a) * 24 * (1 - q)), 1.5, 1.5); }
	}
	/** Los puestos, quien atiende cada uno, las casas y la fogata del centro. */
	private pueblo(p: Partida, cosas: { y: number; pinta: () => void }[], cx: number, cy: number) {
		const { ctx } = this, yo = p.heroes[this.yo];
		const poner = (n: Lamina, wx: number, wy: number, mas?: (x: number, y: number) => void) => {
			if (wx < cx - 100 || wx > cx + this.ancho + 100) return;
			cosas.push({ y: wy, pinta: () => {
				const img = pieza(n), w = img.width / FINO, h = img.height / FINO, x = wx - cx, y = wy - cy;
				this.pie(x, y, w * 0.42, 4);
				// Se transparenta cuando tapa al que juega.
				ctx.globalAlpha = yo.y < wy && yo.y > wy - h + 4 && Math.abs(yo.x - wx) < w / 2 ? 0.55 : 1;
				pegar(ctx, img, px(x - w / 2), px(y - h + 2), w, h);
				ctx.globalAlpha = 1;
				mas?.(x, y);
			} });
		};
		for (const [n, x, y] of PLAZA) poner(n, x, y);
		for (const k of Object.keys(SITIOS) as Sitio[]) {
			const s = SITIOS[k];
			if (k === 'salida') { cosas.push({ y: s.y, pinta: () => this.portal(s.x - cx, s.y - cy, p.tiempo) }); continue; }
			poner(k, s.x, s.y);
			// Quien atiende espera a un lado, y te sigue con la mirada.
			const gx = quienEn(s.x), gy = s.y + 3;
			cosas.push({ y: gy, pinta: () => {
				this.pie(gx - cx, gy - cy, 8, 2.8);
				this.poner(cuadro(s.quien!, { t: p.tiempo * 0.5 + s.x, anda: false, a: 0, ojos: (p.tiempo + s.x) % 3.3 > 0.12 }).normal[yo.x < gx ? 1 : 0], gx, gy, 1, 1, cx, cy);
			} });
		}
		poner('fogata', 0, 0, (x, y) => {
			const t = p.tiempo;
			this.disco(x, y - 4, 58 + Math.sin(t * 9) * 1.5, '#ffb35c', 0.1, 0.6);
			this.disco(x, y - 4, 34 + Math.sin(t * 11) * 1.5, '#ffd08a', 0.12, 0.6);
			for (let k = 0; k < 9; k++) {
				const q = (t * 1.4 + k / 9) % 1;
				this.disco(x + Math.sin(t * 6 + k * 2) * 3.2 * (1 - q), y - 11 - q * 17, 5 * (1 - q) + 0.5, q < 0.35 ? '#fff3c0' : q < 0.65 ? '#ffb24a' : '#f0603a', 1);
			}
		});
	}
	private botin(b: Partida['botin'][number], t: number, cx: number, cy: number) {
		const { ctx } = this;
		const x = px(b.x - cx), y = px(b.y - cy - 4 - Math.abs(Math.sin(t * 3 + b.id)) * 3);
		ctx.fillStyle = 'rgba(8,14,20,.45)';
		ctx.fillRect(x - 4, px(b.y - cy), 8, 2);
		const suelta = (img: Recorte) => pegar(ctx, img, px(x - img.width / FINO / 2), px(y - img.height / FINO / 2 - 2), img.width / FINO, img.height / FINO);
		if (b.cura) suelta(corazon());
		else if (b.pieza) {
			this.disco(x, y - 2, 9 + Math.sin(t * 4) * 1.5, b.pieza in ELEMENTOS ? ELEMENTOS[b.pieza as Elemento].color : '#e08bff', 0.25);
			suelta(gema(b.pieza));
		} else if (b.prenda) {
			const { color } = RAREZAS[b.prenda.rareza];
			this.disco(x, y - 2, 10 + Math.sin(t * 4) * 1.5, color, 0.28);
			suelta(prenda(b.prenda.clase));
		} else if (b.arma) {
			const { color } = RAREZAS[b.arma.rareza], largo = 16 + b.arma.rareza * 8;
			for (const [w, al] of [[7, 0.1], [4, 0.14], [1.5, 0.3]] as const) {
				ctx.globalAlpha = al + b.arma.rareza * 0.03;
				ctx.fillStyle = color;
				ctx.fillRect(x - w / 2, y + 4 - largo, w, largo);
			}
			ctx.globalAlpha = 1;
			this.arma(b.arma.tipo, x, y + 1, -Math.PI / 2, b.arma.rareza);
		}
	}
	private bala(v: Partida['balas'][number], t: number, cx: number, cy: number) {
		const { ctx } = this;
		const x = v.x - cx, y = v.y - 5 - cy, l = Math.hypot(v.vx, v.vy) || 1, ux = v.vx / l, uy = v.vy / l;
		if (v.flecha) {
			if (v.golpe === 'carga') for (let k = 0; k < 60; k += 2) { ctx.fillStyle = k < 24 ? '#fffbe8' : '#ffd34d'; const n = k < 30 ? 4 : 2; ctx.fillRect(px(x - ux * k), px(y - uy * k), n, n); }
			for (let k = 0; k < 14; k += 0.5) {
				const n = k < 1 ? 1 : k < 3 ? 2.5 : k > 10 ? 2.5 : 1;
				ctx.fillStyle = k < 3 ? '#f2f8f4' : k > 10 ? '#e4543b' : '#9d6b4c';
				ctx.fillRect(px(x - ux * k - n / 2), px(y - uy * k - n / 2), n, n);
			}
			return;
		}
		const [a, b] = v.hechizo ? [ELEMENTOS[v.hechizo.e].color, ELEMENTOS[v.hechizo.e].claro] : v.de < 0 ? ['#ff5a3c', '#ffe08a'] : ['#8068c4', '#ecd6ff'];
		const r = v.hechizo ? 7 : v.golpe === 'carga' ? 11 : v.de < 0 ? 4 : 3;
		this.disco(x, y, r * 2.2, a, 0.16);
		for (let k = 7; k > 0; k--) this.disco(x - ux * k * r * 0.5 + Math.sin(t * 40 + k * 2) * 0.8, y - uy * k * r * 0.5 + Math.cos(t * 37 + k) * 0.8, r * (1 - k * 0.11), a, 0.62 - k * 0.075);
		this.disco(x, y, r + 0.5, '#10191f', 0.8);
		this.disco(x, y, r, a, 1);
		this.disco(x + ux * r * 0.2, y + uy * r * 0.2, r * (0.62 + Math.sin(t * 25) * 0.08), b, 1);
		this.disco(x - r * 0.25, y - r * 0.3, r * 0.26, '#ffffff', 0.9);
	}
	/** Una flechita sobre lo que se cruza o se abre, y cuatro esquinas alrededor de lo señalado. */
	private sePuedeTocar(p: Partida, cx: number, cy: number) {
		const { ctx, senalada: c } = this, sube = Math.round(Math.sin(p.tiempo * 5) * 3) / 2;
		const flechita = (x: number, y: number) => {
			if (c && c.x === x && c.y - c.alto === y) return;
			for (const [tinta, o] of [['#10191f', 1], ['#ffd34d', 0]] as const) {
				ctx.fillStyle = tinta;
				for (const [m, j, h] of [[1.5, -14, 5], [5, -9, 1], [4, -8, 1], [3, -7, 1], [2, -6, 1], [1, -5, 1]] as const) ctx.fillRect(px(x - m - o - cx), px(y + j - o + sube - cy), (m + o) * 2, h + o * 2);
			}
		};
		if (p.portal) flechita(p.portal.x, p.portal.y - 41);
		for (const q of p.puertas) flechita(q.x, q.y - 42);
		if (p.lugar === 'pueblo') for (const k in SITIOS) { const s = SITIOS[k as Sitio]; flechita(s.x, s.y - (k === 'salida' ? 41 : 52)); }
		if (!c) return;
		const m = c.ancho / 2 + 3 + sube / 2, x0 = c.x - m - cx, x1 = c.x + m - cx, y0 = c.y - c.alto - 2 - sube / 2 - cy, y1 = c.y + 4 + sube / 2 - cy, l = Math.min(7, c.ancho / 3);
		for (const [tinta, o] of [['#10191f', 1], ['#fffbe8', 0]] as const) {
			ctx.fillStyle = tinta;
			for (const [x, dx] of [[x0, 1], [x1, -1]]) for (const [y, dy] of [[y0, 1], [y1, -1]]) {
				ctx.fillRect(px(Math.min(x, x + dx * l) - o), px(Math.min(y, y + dy * 2) - o), l + o * 2, 2 + o * 2);
				ctx.fillRect(px(Math.min(x, x + dx * 2) - o), px(Math.min(y, y + dy * l) - o), 2 + o * 2, l + o * 2);
			}
		}
	}
	/** Punta en el borde de la pantalla hacia el compañero que no se ve. */
	private flecha(x: number, y: number, color: string) {
		const m = 12;
		if (x > 0 && x < this.ancho && y > 0 && y < this.alto) return;
		this.disco(Math.max(m, Math.min(this.ancho - m, x)), Math.max(m + 16, Math.min(this.alto - m, y)), 5, color, 1);
	}
	/** Disco de filas finas; `chato` lo aplasta para que se acueste en el suelo. */
	private disco(x: number, y: number, r: number, color: string, alfa: number, chato = 1) {
		if (r < 0.5 || alfa <= 0) return;
		const img = discoHecho(px(r), color, chato), w = img.width / FINO, h = img.height / FINO;
		this.ctx.globalAlpha = Math.min(1, alfa);
		pegar(this.ctx, img, px(x) - w / 2, px(y) - h / 2, w, h);
		this.ctx.globalAlpha = 1;
	}
	private pie(x: number, y: number, rx: number, ry: number) {
		this.disco(x, y, rx, '#2a1238', 0.22, ry / rx);
		this.disco(x, y, rx * 0.72, '#2a1238', 0.26, ry / rx);
	}
	private anillo(x: number, y: number, r: number, color: string, alfa: number) {
		if (alfa <= 0) return;
		const { ctx } = this;
		ctx.globalAlpha = Math.min(1, alfa);
		ctx.fillStyle = color;
		const n = Math.max(16, Math.round(r * 5));
		for (let k = 0; k < n; k++) ctx.fillRect(px(x + Math.cos((k / n) * 6.2832) * r - 0.75), px(y + Math.sin((k / n) * 6.2832) * r - 0.75), 1.5, 1.5);
		ctx.globalAlpha = 1;
	}

	private arma(tipo: TipoArma, x: number, y: number, ang: number, rareza: number) {
		const img = armaGirada(tipo, rareza, ang);
		pegar(this.ctx, img, px(x - CENTRO_ARMA), px(y - CENTRO_ARMA), img.width / FINO, img.height / FINO);
	}

	/** Pone una figura con los pies en (x, y). El lienzo deja 4 píxeles finos bajo los pies. */
	private poner(img: Recorte, x: number, y: number, ex: number, ey: number, cx: number, cy: number) {
		const w = px((img.width / FINO) * ex), h = px((img.height / FINO) * ey);
		pegar(this.ctx, img, px(x - w / 2 - cx), px(y - h + 4 / FINO - cy), w, h);
	}

	private heroe(p: Partida, i: number, dt: number, cx: number, cy: number) {
		const h = p.heroes[i], { ctx } = this;
		const quien: Cual = figuraDe(h.personaje, formaHeroe(h));
		const lado = Math.cos(h.mira) < 0 ? 1 : 0;
		const v = Math.hypot(h.vx, h.vy);
		const paso = (this.pasos[i] = v > 12 ? this.pasos[i] + dt * v * 0.11 : 0);
		const x = px(h.x - cx), y = px(h.y - cy);
		this.pie(x, y, 8, 2.8);
		if (h.caido) {
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(Math.PI / 2);
			const img = cuadro(quien, { t: 0, anda: false, a: 0, ojos: false }).normal[0];
			pegar(ctx, img, -img.width / FINO / 2, -img.height / FINO / 2, img.width / FINO, img.height / FINO);
			ctx.restore();
			if (p.heroes.length > 1) {
				this.anillo(x, y, 24, '#8fd68a', 0.5);
				ctx.fillStyle = '#10191f';
				ctx.fillRect(x - 13, y - 20, 26, 5);
				ctx.fillStyle = '#8fd68a';
				ctx.fillRect(x - 12, y - 19, px(24 * h.socorro), 3);
			}
			return;
		}
		// Las formas de la «???»: un halo que crece con las vidas.
		const don = formaHeroe(h);
		if (don || h.ascendido) {
			const c = h.ascendido ? '#fff2b0' : don > 1 ? '#ffd34d' : '#a8e6e1';
			this.disco(x, y, 10 + don * 2, c, 0.22, 0.4);
			ctx.fillStyle = c;
			for (let k = 0; k < 2 + don * 2; k++) { const q = (p.tiempo * 0.6 + k * 0.23) % 1, a = k * 2.4; ctx.fillRect(px(x + Math.cos(a) * 9), px(y - q * 26), 1.5, 2 * (1 - q) + 0.5); }
			if (h.ascendido) for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; ctx.fillRect(px(x + Math.cos(a) * 9 - 0.5), px(y - 25 + Math.sin(a) * 3.4), 1.5, 1.5); }
		}
		if (h.pegado > 0) { ctx.fillStyle = '#e6d8f0'; for (let k = 0; k < 6; k++) ctx.fillRect(px(x - 7 + k * 2.6), px(y - 1 + Math.sin(k * 2) * 1.5), 2, 1.5); }
		if (h.impulso > 0 && h.esquive <= 0) this.anillo(x, y - 6, 12, '#ffd34d', 0.7);
		const guino = (p.tiempo + i * 1.3) % 3.4 < 0.12;

		const parpadea = h.invulnerable > 0 && Math.floor(p.tiempo * 20) % 2 === 0;
		const brinco = 0, respira = 1;
		// El arma barre durante el golpe y descansa al costado el resto del tiempo.
		const t = h.tajo / DURA_TAJO, clase = this.golpes[i], g = GOLPES[h.arma.tipo][clase], basica = ARMAS[h.arma.tipo].forma;
		const forma = basica === 'bala' ? 'bala' : g.forma;
		const pegando = h.tajo > 0;
		let ang = lado ? Math.PI * 0.8 : Math.PI * 0.2, lejos = 5;
		if (forma === 'bala') { ang = h.mira; lejos = pegando ? 1 : 3; }
		else if (pegando && forma === 'linea') { ang = h.mira; lejos = 4 + Math.sin(t * Math.PI) * 20; }
		else if (pegando) ang = h.mira + h.mano * (0.5 - t) * (g.medida > 3 ? 6.3 : 2.3 + (clase === 'tres' ? 1.1 : 0));
		if (h.carga > 0) { ang = h.mira + (lado ? 1 : -1) * 2.3; lejos = 1 - (h.carga / CARGA.llena) * 3; }
		const c = cuadro(quien, { t: v > 12 ? paso * 0.2 : p.tiempo * 0.5, anda: v > 12, a: h.carga > 0 ? 0.35 : pegando ? Math.sin(t * Math.PI) : 0, ojos: !guino });
		const armar = () => this.arma(h.arma.tipo, x + Math.cos(ang) * lejos, y - 7 - brinco + Math.sin(ang) * lejos, ang, h.arma.rareza);
		const atras = Math.sin(ang) < 0;
		if (h.carga > 0) {
			const lleno = h.carga / CARGA.llena;
			const n = px(lleno * 16);
			ctx.fillStyle = lleno >= 1 ? (Math.floor(p.tiempo * 16) % 2 ? '#fffbe8' : '#ffd34d') : '#ffd34d';
			for (let k = 0; k < n; k++) { const a = (k / 16) * 6.2832 - 1.57; ctx.fillRect(px(x + Math.cos(a) * 17), px(y - 9 + Math.sin(a) * 17), 2, 2); }
		}
		if (h.remate > 0) for (let k = 0; k < 4; k++) {
			const a = p.tiempo * 9 + k * 1.57;
			ctx.fillStyle = k % 2 ? '#a8e6e1' : '#ffffff';
			ctx.fillRect(px(x + Math.cos(a) * 12), px(y - 8 + Math.sin(a) * 6), 2, 2);
		}
		if (atras) armar();
		// El cuerpo acompaña: se lanza al pegar, se agacha al cargar.
		const empuje = pegando ? Math.sin(t * Math.PI) * (clase === 'uno' || clase === 'dos' ? 2 : 4) : 0;
		const agacha = h.carga > 0 ? 0.1 * (h.carga / CARGA.llena) : 0;
		if (h.personaje === 'humo' && h.esquive > 0) ctx.globalAlpha = 0.35;
		if (h.personaje === 'rata' && h.esquive > 0) {
			ctx.save();
			ctx.translate(x, y - 5);
			ctx.rotate(Math.PI / 2);
			pegar(ctx, c.normal[0], -c.normal[0].width / FINO / 2, -c.normal[0].height / FINO / 2, c.normal[0].width / FINO, c.normal[0].height / FINO);
			ctx.restore();
			return;
		}
		const planea = h.personaje === 'ave' && h.esquive > 0 ? Math.sin((h.esquive / 0.48) * Math.PI) * 16 : 0;
		this.poner((parpadea ? c.blanco : c.normal)[lado], h.x + Math.cos(h.mira) * empuje, h.y - brinco - planea + Math.sin(h.mira) * empuje, 1 + agacha + empuje * 0.02, respira - agacha - empuje * 0.015, cx, cy);
		ctx.globalAlpha = 1;
		if (h.personaje === 'brotal' && h.esquive > 0) { this.anillo(x, y - 9, 15, '#aed492', 0.9); this.disco(x, y - 9, 15, '#aed492', 0.25); }
		if (!atras) armar();
	}

	private arco(a: Arco, x: number, y: number, cx: number, cy: number) {
		const { ctx } = this;
		const { forma, medida } = a.g, alcance = a.g.alcance * a.largo;
		const t = 1 - a.vida / a.dura;
		if (forma === 'linea') {
			const ancho = Math.max(1, px(medida / 5));
			for (let j = -ancho; j <= ancho; j++) {
				ctx.fillStyle = j ? a.color : '#fffbe8';
				const tope = alcance * (1 - Math.abs(j) / (ancho + 2));
				for (let k = 10; k < tope; k += 2) if (Math.abs(k / alcance - t) < 0.5) ctx.fillRect(px(x + Math.cos(a.dir) * k - Math.sin(a.dir) * j * 3 - cx), px(y - 5 + Math.sin(a.dir) * k + Math.cos(a.dir) * j * 3 - cy), 3, 2);
			}
			return;
		}
		const hasta = Math.min(1, t * 1.8), desde = Math.max(0, t * 1.8 - 0.8);
		const cada = Math.min(0.02, 0.6 / (medida * alcance));
		for (let s = desde; s < hasta; s += cada) {
			const ang = a.dir + a.mano * (s - 0.5) * medida * 2;
			const grosor = a.grueso * (medida > 3 ? 1 : Math.sin(Math.PI * s)) * (1 - t * 0.6);
			for (let r = 0; r < grosor; r += 1) {
				ctx.globalAlpha = r < grosor / 3 ? 1 : 1 - (r / grosor) * 0.75;
				ctx.fillStyle = r < grosor / 3 ? '#fffbe8' : a.color;
				ctx.fillRect(px(x + Math.cos(ang) * (alcance - r) - cx), px(y - 5 + Math.sin(ang) * (alcance - r) - cy), 1, 1);
			}
		}
		ctx.globalAlpha = 1;
	}

	/** Pinta el suelo y devuelve los adornos altos, que se ordenan con los personajes. */
	private suelo(cx: number, cy: number) {
		const { ctx, zona } = this;
		const altos: { y: number; pinta: () => void }[] = [];
		if (this.zonaArboles !== zona || this.arboles.size > 3000) { this.zonaArboles = zona; this.arboles.clear(); }
		const celdas = (n: number, f: (i: number, j: number) => void) => {
			for (let j = Math.floor(cy / n) - 1; j <= Math.floor((cy + this.alto) / n) + 1; j++) for (let i = Math.floor(cx / n) - 1; i <= Math.floor((cx + this.ancho) / n) + 1; i++) f(i, j);
		};
		this.piso.pintar(ctx, zona, cx, cy, this.ancho, this.alto);
		const yo = this.heroeEn;
		celdas(46, (i, j) => {
			const k = (i + 4096) * 8192 + j + 4096;
			let a = this.arboles.get(k);
			if (a === undefined) {
				const x = i * 46 + ruido(i, j + 41) * 26, y = j * 46 + ruido(i + 41, j) * 26;
				a = ruido(i - 311, j + 173 + zona * 17) > (espesura(x, y, zona) - 0.35) * 1.3 ? null : { x, y, n: Math.floor(ruido(i + 57, j - 19) * 6) };
				this.arboles.set(k, a);
			}
			if (!a) return;
			const { x, y } = a, img = alto(zona, a.n), w = img.width / FINO, h = img.height / FINO;
			// Se transparenta cuando tapa al que juega.
			const tapa = yo.y < y && yo.y > y - h && Math.abs(yo.x - x) < w / 2 + 6;
			altos.push({ y, pinta: () => { this.pie(x - cx, y - cy, w * 0.42, 3); ctx.globalAlpha = tapa ? 0.4 : 1; pegar(ctx, img, px(x - cx - w / 2), px(y - cy - h + 2), w, h); ctx.globalAlpha = 1; } });
		});
		return altos;
	}

	/** Noche por anillos alrededor de la luz del héroe, sin degradado liso. */
	private penumbra(hx: number, hy: number) {
		const lado = Math.ceil(Math.hypot(this.ancho, this.alto)) * 2;
		if (!this.sombra || this.zonaSombra !== this.zona) {
			this.zonaSombra = this.zona;
			const [c, x] = lienzo(lado, lado);
			const base = Math.max(this.ancho, this.alto);
			for (let k = 0; k < 14; k++) {
				x.fillStyle = `rgba(${NOCHE[this.zona]},${this.zona === 3 ? 0.105 : 0.04})`;
				x.beginPath();
				x.rect(0, 0, lado, lado);
				x.arc(lado / 2, lado / 2, base * ((this.zona === 3 ? 0.13 : 0.22) + k * (this.zona === 3 ? 0.02 : 0.034)), 0, Math.PI * 2, true);
				x.fill();
			}
			this.sombra = c;
		}
		// Solo el pedazo que cae en pantalla.
		this.ctx.drawImage(this.sombra, Math.round(lado / 2 - hx), Math.round(lado / 2 - hy), this.ancho, this.alto, 0, 0, this.ancho, this.alto);
	}
}
