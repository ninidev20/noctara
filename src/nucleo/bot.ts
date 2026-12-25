import { RASGOS, type Entrada, type Partida } from './simulacion';

/**
 * Juega solo: se acerca, pega, se aparta de los avisos y a veces esquiva. Lo usan la landing
 * (el gameplay del fondo es el juego de verdad) y las pruebas de balance.
 */
export function bot(p: Partida): Entrada {
	const h = p.heroe;
	let cerca = null;
	let min = Infinity;
	let fx = 0, fy = 0;
	let aviso = false;
	for (const b of p.bichos) {
		const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy) || 1;
		if (b.fase !== 'nace' && d < min) { min = d; cerca = b; }
		if (d < 50 && (b.fase === 'avisa' || b.fase === 'embiste')) { fx += (dx / d) * 0.8; fy += (dy / d) * 0.8; }
		if (d < 40 + RASGOS[b.especie].radio && b.fase === 'avisa' && b.reloj < 0.05) aviso = true;
	}
	if (cerca) {
		const dx = cerca.x - h.x, dy = cerca.y - h.y, d = min || 1;
		// Busca quedarse al borde del alcance y rodear.
		const s = d > 30 ? 1 : -0.3;
		fx += (dx / d) * s - (dy / d) * 0.4;
		fy += (dy / d) * s + (dx / d) * 0.4;
	} else {
		fx = Math.cos(p.tiempo * 0.5) * 0.6;
		fy = Math.sin(p.tiempo * 0.5) * 0.6;
	}
	return { mx: fx, my: fy, mira: null, atacar: min < 46, esquivar: aviso && h.invulnerable <= 0 };
}
