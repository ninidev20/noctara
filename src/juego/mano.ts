// Señalar algo del mapa y usarlo. Si está lejos, el héroe camina hasta ahí; pelear siempre manda.
import type { Sitio } from '../nucleo/datos';
import { RASGOS } from '../nucleo/datos';
import { cercana, type Entrada, type Partida } from '../nucleo/simulacion';
import { distancia, tocableEn, tocables, type Tocable } from '../nucleo/tocar';

/** Un punto del mundo y el lado mínimo de un blanco, en unidades del mundo. */
export interface Punto { x: number; y: number; minimo: number }
/** Lo recién aparecido no se toca de una vez: quien venía pegando a clics lo cruzaría sin querer. */
const ASIENTA = 0.7;
/** Más de esto caminando es que algo salió mal. */
const PACIENCIA = 6;

export const enPelea = (p: Partida, i: number) => p.bichos.some((b) => b.vida > 0 && Math.hypot(b.x - p.heroes[i].x, b.y - p.heroes[i].y) < 110);

export class Mano {
	private lista: Tocable[] = [];
	/** Desde cuándo está cada cosa. */
	private desde = new Map<string, number>();
	private va: { clave: string; soloIr: boolean; rumbo: { x: number; y: number } | null; golpes: number; hasta: number; anduvo: boolean } | null = null;
	/** Lo último a lo que se llegó: el letrero habla de eso mientras no te alejes. */
	private elegida: string | null = null;
	/** Lo que está bajo el ratón. */
	apuntada: Tocable | null = null;
	/** De lo que habla el letrero, y lo que usa la tecla. */
	foco: Tocable | null = null;

	limpiar() { this.soltar(); this.lista = []; this.desde.clear(); this.elegida = this.foco = null; }
	/** Deja de caminar hacia lo que se tocó. */
	soltar() { this.va = this.apuntada = null; }
	get caminando() { return !!this.va; }
	/** Lo que se dibuja marcado. */
	get senalada(): Tocable | null { return this.apuntada ?? this.buscar(this.va?.clave) ?? this.foco; }

	private buscar(clave?: string | null) { return (clave && this.lista.find((c) => c.clave === clave)) || null; }
	private en(p: Partida, q: Punto, dedo: boolean): Tocable | null {
		// Con el ratón se pega haciendo clic: si hay un bicho ahí, el clic es para él.
		if (!dedo && p.bichos.some((b) => b.vida > 0 && Math.hypot(b.x - q.x, b.y - 8 - q.y) < RASGOS[b.especie].radio + 16)) return null;
		return tocableEn(this.lista.filter((c) => p.tiempo - (this.desde.get(c.clave) ?? p.tiempo) >= ASIENTA), q.x, q.y, q.minimo);
	}
	/** Clic o toque en el mapa. Devuelve true si fue para una cosa, y entonces no es un golpe. */
	tocar(p: Partida, i: number, q: Punto, dedo: boolean): boolean {
		const c = this.en(p, q, dedo);
		this.va = null;
		if (c) this.ir(p, i, c);
		return !!c;
	}
	private ir(p: Partida, i: number, c: Tocable) {
		const h = p.heroes[i];
		// Lo que cobra se lee primero: de lejos solo te acerca, y aceptarlo es otro clic.
		const leido = distancia(h, c) <= c.alcance && this.foco?.clave === c.clave;
		this.va = { clave: c.clave, soloIr: c.cobra && !leido, rumbo: null, golpes: h.golpes, hasta: p.tiempo + PACIENCIA, anduvo: false };
	}

	/** Una vez por tic, antes de mover: completa la entrada y devuelve el puesto que haya que abrir. */
	guiar(p: Partida, i: number, e: Entrada, raton: Punto | null): Sitio | null {
		const h = p.heroes[i];
		this.lista = h.caido ? [] : tocables(p, i);
		for (const c of this.lista) if (!(this.desde.get(c.clave)! <= p.tiempo)) this.desde.set(c.clave, p.tiempo);
		for (const k of this.desde.keys()) if (!this.buscar(k)) this.desde.delete(k);
		this.apuntada = raton && !e.atacar && !e.cargar ? this.en(p, raton, false) : null;
		const ya = this.buscar(this.elegida);
		if (!ya || distancia(h, ya) > ya.alcance + 8) this.elegida = null;
		// El letrero y la marca hablan siempre de lo mismo: lo que está bajo el ratón, o si no, lo cercano.
		this.foco = this.apuntada ?? this.buscar(this.elegida) ?? (h.caido ? null : cercana(p, i));
		if (e.tomar) {
			e.tomar = false;
			if (this.foco) this.ir(p, i, this.foco);
		}
		const v = this.va;
		if (!v) return null;
		const c = this.buscar(v.clave), anda = Math.hypot(e.mx, e.my) > 0.3;
		// Quien ya venía corriendo puede seguir con la tecla puesta: solo un rumbo nuevo cancela.
		v.rumbo ??= { x: e.mx, y: e.my };
		if (!anda) v.rumbo = { x: 0, y: 0 };
		const otroRumbo = anda && Math.hypot(e.mx - v.rumbo.x, e.my - v.rumbo.y) > 0.6;
		if (!c || otroRumbo || e.atacar || e.cargar || e.esquivar || h.golpes > v.golpes || p.tiempo > v.hasta) { this.va = null; return null; }
		const d = distancia(h, c);
		if (d > c.alcance * (v.anduvo ? 0.6 : 1)) {
			v.anduvo = true;
			e.mx = (c.x - h.x) / d;
			e.my = (c.suelo - h.y) / d;
			return null;
		}
		this.va = null;
		this.elegida = c.clave;
		if (v.soloIr) return null;
		// Un doble clic no debe ponerse el arma y volver a quitársela.
		this.desde.set(c.clave, p.tiempo);
		if (c.sitio) return c.sitio;
		e.tomar = true;
		e.cosa = c.clave;
		return null;
	}
}
