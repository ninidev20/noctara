import { ARMAS, EFECTOS, ELEMENTOS, FORMAS, RASGOS, type Efecto, type Elemento, type Forma } from './datos';
import { armaCerca, danoDe, QUIETO, type Entrada, type Partida } from './simulacion';

/**
 * Juega solo: se acerca, pega, se aparta de los avisos, usa hechizos y recoge armas mejores. Lo usan
 * la landing (el gameplay del fondo es el juego de verdad) y las pruebas de balance.
 */
export function bot(p: Partida, i = 0): Entrada {
	const h = p.heroes[i];
	const e: Entrada = { ...QUIETO };
	let cerca = null, min = Infinity, fx = 0, fy = 0, cuantos = 0;
	for (const b of p.bichos) {
		const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy) || 1;
		if (b.fase !== 'nace' && d < min) { min = d; cerca = b; }
		if (d < 80) cuantos++;
		if (d < 50 && (b.fase === 'avisa' || b.fase === 'embiste')) { fx += (dx / d) * 0.8; fy += (dy / d) * 0.8; }
		if (d < 40 + RASGOS[b.especie].radio && b.fase === 'avisa' && b.reloj < 0.05) e.esquivar = true;
	}
	for (const m of p.marcas) {
		const dx = h.x - m.x, dy = h.y - m.y, d = Math.hypot(dx, dy) || 1;
		if (m.de < 0 && d < m.r + 8) { fx += (dx / d) * 1.6; fy += (dy / d) * 1.6; if (m.reloj < 0.12) e.esquivar = true; }
	}
	for (const v of p.balas) {
		const dx = h.x - v.x, dy = h.y - v.y, d = Math.hypot(dx, dy) || 1;
		if (v.de < 0 && d < 45) { fx += -v.vy / 90; fy += v.vx / 90; if (d < 16) e.esquivar = true; }
	}
	const lejos = ARMAS[h.arma.tipo].forma === 'bala';
	const suelta = p.botin.find((b) => b.de === i && b.prenda && b.prenda.poder > (h.equipo[b.prenda.clase]?.poder ?? 0)) ?? p.botin.find((b) => b.de === i && b.arma && danoDe(b.arma) / ARMAS[b.arma.tipo].cadencia > (danoDe(h.arma) / ARMAS[h.arma.tipo].cadencia) * 1.15);
	const meta = suelta && (min > 60 || p.tiempo % 8 < 3) ? suelta : null;
	if (meta) {
		const d = Math.hypot(meta.x - h.x, meta.y - h.y) || 1;
		fx += (meta.x - h.x) / d;
		fy += (meta.y - h.y) / d;
		e.tomar = armaCerca(p, i) === meta;
	} else if (cerca) {
		const dx = cerca.x - h.x, dy = cerca.y - h.y, d = min || 1;
		// Busca quedarse al borde del alcance y rodear.
		const s = d > (lejos ? 95 : 28) ? 1 : -0.35;
		fx += (dx / d) * s - (dy / d) * 0.5;
		fy += (dy / d) * s + (dx / d) * 0.5;
	} else {
		fx = Math.cos(p.tiempo * 0.5) * 0.6;
		fy = Math.sin(p.tiempo * 0.5) * 0.6;
	}
	e.mx = fx;
	e.my = fy;
	e.atacar = min < (lejos ? 170 : 46);
	e.esquivar &&= h.invulnerable <= 0;
	if (cuantos >= 3 || (cerca && RASGOS[cerca.especie].jefe && min < 70)) e.hechizo = h.hechizos.findIndex((s, k) => s && h.recargas[k] <= 0);
	// Llena huecos con lo que va conociendo.
	const hueco = h.hechizos.indexOf(null);
	if (hueco > 0 && Math.floor(p.tiempo * 60) % 90 === 0) {
		const de = <T extends string>(o: Record<T, unknown>) => (Object.keys(o) as T[]).filter((k) => h.piezas.includes(k as never));
		const es = de<Elemento>(ELEMENTOS), fs = de<Forma>(FORMAS), xs = de<Efecto>(EFECTOS);
		const usadas = h.hechizos.map((s) => s?.f);
		const f = fs.find((x) => !usadas.includes(x));
		if (f) e.orden = { hueco, hechizo: { e: es[hueco % es.length], f, x: xs[(hueco + 1) % xs.length] } };
	}
	return e;
}
