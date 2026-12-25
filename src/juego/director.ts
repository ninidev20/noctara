// En la landing el fondo es una partida de verdad: el scroll decide cuánta horda hay, cuánto ha
// practicado el héroe y hacia dónde corre.
import { bot } from '../nucleo/bot';
import { nacer, nuevaPartida, paso, vidaMaxima, type Especie, type Partida } from '../nucleo/simulacion';

export class Director {
	partida: Partida = nuevaPartida(7);
	/** Hasta dónde se ha bajado la página, de 0 a 1. Nunca retrocede: lo ganado no se pierde. */
	avance = 0;
	/** Empuje del scroll, de -1 a 1; se apaga solo. */
	empuje = 0;
	private espera = 0;

	constructor() {
		this.partida.ola = 1;
		for (let i = 0; i < 5; i++) nacer(this.partida, 'murmullo');
	}

	private plan(): { vivos: number; nivel: number; especies: Especie[] } {
		const a = this.avance;
		return {
			vivos: Math.round(7 + Math.min(1, a * 1.8) * 55),
			nivel: 1 + Math.round(a * 50),
			especies: a < 0.15 ? ['murmullo'] : a < 0.45 ? ['murmullo', 'murmullo', 'zarpa'] : ['murmullo', 'murmullo', 'murmullo', 'zarpa', 'mole']
		};
	}

	tic() {
		const p = this.partida, h = p.heroe, plan = this.plan();
		// Las olas normales quedan en espera; aquí manda el scroll.
		p.descanso = 99;
		p.ola = plan.nivel;
		h.practica.espada = { nivel: plan.nivel, xp: 0 };
		h.vidaMax = h.vida = vidaMaxima(plan.nivel + 6);
		// Lo que quedó de un cuadro más duro (o muy lejos) no debe trabar el siguiente.
		p.bichos = p.bichos.filter((b) => Math.hypot(b.x - h.x, b.y - h.y) < 300);
		this.espera--;
		if (p.bichos.length < plan.vivos && this.espera <= 0) {
			for (let i = 0; i < (plan.vivos > 20 ? 3 : 1); i++) nacer(p, plan.especies[p.siguienteId % plan.especies.length]);
			this.espera = plan.vivos > 20 ? 7 : 24;
		} else if (p.bichos.length > plan.vivos + 8) p.bichos.shift();

		const e = bot(p);
		const k = Math.abs(this.empuje);
		if (k > 0.05) {
			e.my = e.my * (1 - k) + Math.sign(this.empuje) * k * 1.4;
			e.atacar = true;
			e.esquivar ||= k > 0.85;
		}
		this.empuje *= 0.93;
		paso(p, e);
	}
}
