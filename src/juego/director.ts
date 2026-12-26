// En la landing el fondo es una partida de verdad: el scroll decide cuánta horda hay, qué tan fuerte
// está el héroe, qué arma y hechizos lleva y hacia dónde corre.
import { bot } from '../nucleo/bot';
import type { Especie, Hechizo, TipoArma } from '../nucleo/datos';
import { armaInicial, nacer, nuevaPartida, paso, vidaMaxima, type Partida } from '../nucleo/simulacion';

const ARMAS: [number, TipoArma, number][] = [[0, 'espada', 0], [0.42, 'varita', 2], [0.62, 'martillo', 3], [0.8, 'espada', 4]];
const HECHIZOS: [number, Hechizo][] = [
	[0.1, { e: 'fuego', f: 'cono', x: 'quema' }], [0.3, { e: 'rayo', f: 'proyectil', x: 'salta' }],
	[0.48, { e: 'hielo', f: 'circulo', x: 'empuja' }], [0.58, { e: 'fuego', f: 'lluvia', x: 'quema' }]
];

export class Director {
	partida: Partida = nuevaPartida(7);
	/** Hasta dónde se ha bajado la página, de 0 a 1. Nunca retrocede: lo ganado no se pierde. */
	avance = 0;
	/** Empuje del scroll, de -1 a 1; se apaga solo. */
	empuje = 0;
	nivel = 1;
	private espera = 0;

	constructor() {
		this.partida.ola = 1;
		for (let i = 0; i < 5; i++) nacer(this.partida, 'murmullo');
	}

	private especies(): Especie[] {
		const a = this.avance;
		const l: Especie[] = ['murmullo', 'murmullo'];
		if (a > 0.12) l.push('zarpa');
		if (a > 0.25) l.push('escupidor', 'saltarin');
		if (a > 0.4) l.push('hinchado', 'polilla');
		if (a > 0.55) l.push('escudero', 'mole', 'zarpa');
		return l;
	}

	tic() {
		const p = this.partida, h = p.heroes[0], a = this.avance;
		// Las olas normales quedan en espera; aquí manda el scroll.
		p.descanso = 99;
		this.nivel = 1 + Math.round(a * 40);
		p.ola = this.nivel;
		// El fondo se queda en la primera zona hasta pasar la mitad.
		const poder = 1.7 ** (this.nivel - 1);
		const [, tipo, rareza] = ARMAS.filter((x) => x[0] <= a).at(-1)!;
		if (h.arma.tipo !== tipo || h.arma.rareza !== rareza) h.arma = { ...armaInicial(tipo), rareza };
		h.arma.poder = poder * 1.4;
		h.hechizos = HECHIZOS.map(([d, s]) => (a >= d ? s : null));
		h.vidaMax = h.vida = vidaMaxima(h, this.nivel + 8);
		// Con mucha horda un golpe puede tumbarlo: se levanta, o el fondo se quedaría quieto para siempre.
		h.caido = false;
		p.terminada = false;
		p.botin = [];
		// Lo que quedó muy lejos no debe trabar lo que sigue.
		p.bichos = p.bichos.filter((b) => Math.hypot(b.x - h.x, b.y - h.y) < 300);
		const vivos = Math.round(7 + Math.min(1, a * 1.8) * 48);
		if (p.bichos.length < vivos && --this.espera <= 0) {
			const l = this.especies();
			for (let i = 0; i < (vivos > 20 ? 3 : 1); i++) nacer(p, l[p.siguienteId % l.length]);
			this.espera = vivos > 20 ? 7 : 24;
		}
		const e = bot(p);
		const k = Math.abs(this.empuje);
		if (k > 0.05) {
			e.my = e.my * (1 - k) + Math.sign(this.empuje) * k * 1.4;
			e.atacar = true;
			e.esquivar ||= k > 0.85;
		}
		this.empuje *= 0.93;
		paso(p, [e]);
	}
}
