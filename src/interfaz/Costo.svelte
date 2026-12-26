<script lang="ts">
	import { MATERIALES, type Material } from '../nucleo/datos';
	import type { Costo, Heroe } from '../nucleo/simulacion';
	let { c, h }: { c: Costo; h: Heroe } = $props();
	const partes = $derived([{ n: 'Oro', hay: h.oro, pide: c.oro }, ...Object.entries(c.materiales).map(([m, pide]) => ({ n: MATERIALES[m as Material].nombre, hay: h.materiales[m as Material], pide: pide! }))]);
</script>

<span class="costo">{#each partes as p (p.n)}<span class={{ falta: p.hay < p.pide }}>{p.n} <span class="num">{p.hay < p.pide ? `${p.hay} de ${p.pide}` : p.pide}</span></span>{/each}</span>

<style>
	.costo { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 12px; font: 14px/1.4 Figtree, system-ui, sans-serif; color: #d6e6df; }
	.falta { color: #ffab9c; }
</style>
