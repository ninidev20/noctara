<script lang="ts">
	import { arteListo, cuadro, figuraDe, hay } from '../juego/figuras';
	import { pegar } from '../juego/sprites';
	import type { Personaje } from '../nucleo/datos';
	let { personaje, oculto = false, forma = 0 }: { personaje: Personaje; oculto?: boolean; forma?: number } = $props();
	const pintar = (c: HTMLCanvasElement) => {
		const x = c.getContext('2d')!;
		let vivo = true, antes = -1;
		const dibujar = (ms: number) => {
			if (!vivo) return;
			const n = Math.floor(ms / 250), k = figuraDe(personaje, forma);
			if (!hay(k)) return void arteListo.then(() => dibujar(0));
			if (n !== antes) {
				antes = n;
				const img = cuadro(k, { t: (n % 8) / 8, anda: false, a: 0, ojos: n % 13 !== 0 }).normal[0];
				c.width = img.width;
				c.height = img.height;
				pegar(x, img, 0, 0, img.width, img.height);
			}
			if (!oculto) requestAnimationFrame(dibujar);
		};
		dibujar(0);
		return () => { vivo = false; };
	};
</script>

<canvas {@attach pintar} class={{ oculto }} aria-hidden="true"></canvas>

<style>
	canvas { image-rendering: pixelated; height: 124px; width: 124px; margin-top: -14px; object-fit: contain; object-position: bottom; }
	.oculto { filter: brightness(0) opacity(.6); }
</style>
