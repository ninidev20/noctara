<script lang="ts">
	import { figuraDe } from '../juego/sprites';
	import type { Personaje } from '../nucleo/datos';
	let { personaje, oculto = false }: { personaje: Personaje; oculto?: boolean } = $props();
	const pintar = (c: HTMLCanvasElement) => {
		const f = figuraDe(`h-${personaje}`);
		c.width = f.ancho;
		c.height = f.alto;
		c.getContext('2d')!.drawImage(f.cuadros[0].normal[0], 0, 0);
	};
</script>

<canvas {@attach pintar} class={{ oculto }} aria-hidden="true"></canvas>

<style>
	canvas { image-rendering: pixelated; height: 95px; aspect-ratio: 16 / 19; }
	.oculto { filter: brightness(0) opacity(.6); }
</style>
