import { Controles } from './juego/controles';
import { Director, type Cuadro } from './juego/director';
import { Escena } from './juego/escena';
import { alternar, despertar, sonar } from './juego/sonido';
import { corto } from './nucleo/numeros';
import { DT, nuevaPartida, OFICIOS, paso, titulo, xpPara, type Oficio, type Partida } from './nucleo/simulacion';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const NOMBRES: Record<Oficio, string> = { espada: 'Espada', esquive: 'Esquive', aguante: 'Aguante' };

const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
const escena = new Escena($<HTMLCanvasElement>('lienzo'), calma);
const director = new Director();
const controles = new Controles($('zona'), $('perilla'), $('base'), $('b-atacar'), $('b-esquivar'));
const secciones = [...document.querySelectorAll<HTMLElement>('[data-cuadro]')];

type Modo = 'landing' | 'jugando' | 'pausa' | 'fin';
let modo: Modo = 'landing';
let partida: Partida = director.partida;
let scrollAntes = scrollY;
let mayorVisto = 0;

function leerScroll() {
	if (modo !== 'landing') return;
	const medio = innerHeight / 2;
	const s = secciones.find((x) => x.getBoundingClientRect().bottom > medio) ?? secciones[secciones.length - 1];
	const r = s.getBoundingClientRect();
	const cuadro = s.dataset.cuadro as Cuadro;
	if (cuadro !== director.cuadro && cuadro === 'numeros') mayorVisto = 0;
	director.cuadro = cuadro;
	director.avance = Math.min(1, Math.max(0, (medio - r.top) / r.height));
	director.empuje = Math.max(-1, Math.min(1, director.empuje + (scrollY - scrollAntes) / 260));
	scrollAntes = scrollY;
}

function enfocar() {
	const angosta = innerWidth <= 720;
	escena.focoDeseado = modo !== 'landing' ? { x: 0.5, y: 0.5 } : angosta ? { x: 0.5, y: 0.3 } : { x: 0.7, y: 0.5 };
}

const filas = Object.fromEntries(OFICIOS.map((o) => {
	const d = document.createElement('div');
	d.append(NOMBRES[o], document.createElement('b'), document.createElement('i'));
	$('oficios').append(d);
	return [o, d];
})) as unknown as Record<Oficio, HTMLElement>;

const escrito = new WeakMap<Element, string>();
function escribir(el: Element, texto: string) {
	if (escrito.get(el) === texto) return;
	escrito.set(el, texto);
	el.textContent = texto;
}

let relojAnuncio = 0;
function anunciar(texto: string) {
	$('anuncio').textContent = texto;
	$('anuncio').classList.add('ver');
	clearTimeout(relojAnuncio);
	relojAnuncio = window.setTimeout(() => $('anuncio').classList.remove('ver'), 1300);
}

function pintarHud() {
	const h = partida.heroe;
	($('vida').firstElementChild as HTMLElement).style.transform = `scaleX(${h.vida / h.vidaMax})`;
	escribir($('vida').lastElementChild!, `${corto(h.vida)} / ${corto(h.vidaMax)}`);
	escribir($('ola'), `Ola ${partida.ola || 1}`);
	for (const o of OFICIOS) {
		const pr = h.practica[o];
		escribir(filas[o].children[0], String(pr.nivel));
		(filas[o].children[1] as HTMLElement).style.setProperty('--x', (pr.xp / xpPara(o, pr.nivel)).toFixed(2));
	}
}

function atender(p: Partida) {
	for (const e of p.eventos) {
		if (e.tipo === 'ola') anunciar(`Ola ${e.ola}`);
		else if (e.tipo === 'nivel') {
			const f = filas[e.oficio];
			f.classList.add('sube');
			setTimeout(() => f.classList.remove('sube'), 700);
		} else if (e.tipo === 'fin') setTimeout(terminar, 900);
	}
}

function panel(tituloPanel: string, texto: string, seguir: string) {
	$('p-titulo').textContent = tituloPanel;
	$('p-texto').textContent = texto;
	$('p-seguir').textContent = seguir;
	$('panel').hidden = false;
	$('p-seguir').focus();
}

function empezar() {
	despertar();
	partida = nuevaPartida((Math.random() * 2 ** 32) >>> 0);
	escena.limpiar();
	modo = 'jugando';
	controles.soltar();
	controles.activo = true;
	document.body.classList.add('jugando');
	$('landing').hidden = true;
	$('juego').hidden = false;
	$('panel').hidden = true;
	(document.activeElement as HTMLElement | null)?.blur();
	enfocar();
}

function pausar() {
	if (modo !== 'jugando' || partida.terminada) return;
	modo = 'pausa';
	controles.activo = false;
	controles.soltar();
	panel('En pausa', 'La horda te espera sin quejarse.', 'Seguir');
}

function reanudar() {
	modo = 'jugando';
	controles.activo = true;
	$('panel').hidden = true;
	($('p-seguir')).blur();
}

function terminar() {
	if (modo !== 'jugando') return;
	modo = 'fin';
	controles.activo = false;
	const m = Math.floor(partida.tiempo / 60), s = Math.floor(partida.tiempo % 60);
	panel(
		titulo(partida.heroe),
		`Eso fue lo que practicaste. Llegaste a la ola ${partida.ola} en ${m ? `${m} min ` : ''}${s} s, con ${partida.bajas} bajas y un golpe máximo de ${corto(partida.mayorGolpe)}.`,
		'Otra vez'
	);
}

function volver() {
	modo = 'landing';
	controles.activo = false;
	partida = director.partida;
	escena.limpiar();
	document.body.classList.remove('jugando');
	$('juego').hidden = true;
	$('landing').hidden = false;
	scrollTo(0, 0);
	scrollAntes = scrollY;
	leerScroll();
	enfocar();
}

document.querySelectorAll('.jugar').forEach((b) => b.addEventListener('click', empezar));
$('pausa').addEventListener('click', pausar);
$('sonido').addEventListener('click', () => $('sonido').setAttribute('aria-pressed', String(alternar())));
$('p-seguir').addEventListener('click', () => (modo === 'pausa' ? reanudar() : empezar()));
$('p-salir').addEventListener('click', volver);
window.addEventListener('keydown', (e) => {
	if (e.code !== 'Escape' && e.code !== 'KeyP') return;
	if (modo === 'pausa') reanudar();
	else pausar();
});
document.addEventListener('visibilitychange', () => document.hidden && pausar());
addEventListener('scroll', leerScroll, { passive: true });
addEventListener('resize', () => {
	escena.medir();
	enfocar();
	leerScroll();
});

let antes = performance.now(), sobra = 0, congelado = 0;
function cuadro(ahora: number) {
	const dt = Math.min(0.1, (ahora - antes) / 1000);
	antes = ahora;
	if (modo === 'landing' || modo === 'jugando') {
		if (congelado > 0) congelado -= dt;
		else sobra += dt;
		while (sobra >= DT) {
			sobra -= DT;
			if (modo === 'landing') {
				director.tic();
				for (const e of partida.eventos) if (e.tipo === 'golpe') mayorVisto = Math.max(mayorVisto, e.dano);
			} else {
				paso(partida, controles.leer(partida, escena));
				sonar(partida.eventos);
				atender(partida);
			}
			const pausa = escena.recibir(partida);
			if (pausa && !calma) { congelado = pausa; sobra = 0; }
		}
		escena.dibujar(partida, dt);
		if (modo === 'landing') {
			escribir($('d-vivos'), String(partida.bichos.length));
			escribir($('d-nivel'), String(partida.heroe.practica.espada.nivel));
			escribir($('d-golpe'), corto(mayorVisto));
		} else pintarHud();
	}
	requestAnimationFrame(cuadro);
}

enfocar();
leerScroll();
requestAnimationFrame(cuadro);
