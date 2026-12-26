<script lang="ts">
	import { arteListo, type Lamina } from '../juego/figuras';
	import { pieza } from '../juego/objetos';
	let { nombre, alto = 26 }: { nombre: Lamina; alto?: number } = $props();
	const pintar = (c: HTMLCanvasElement) => {
		const n = nombre;
		void arteListo.then(() => {
			const img = pieza(n);
			c.width = img.width;
			c.height = img.height;
			c.getContext('2d')!.drawImage(img, 0, 0);
		});
	};
</script>

<canvas {@attach pintar} width="1" height="1" style:height="{alto}px" aria-hidden="true"></canvas>

<style>
	canvas { image-rendering: pixelated; vertical-align: middle; }
</style>
