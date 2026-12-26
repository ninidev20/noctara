<script lang="ts">
	import Pieza from './Pieza.svelte';
	import { MATERIALES, type Material } from '../nucleo/datos';
	import type { Heroe } from '../nucleo/simulacion';
	let { oro, materiales }: { oro: number; materiales: Heroe['materiales'] } = $props();
	const hay = $derived((Object.keys(MATERIALES) as Material[]).filter((m) => materiales[m] > 0));
</script>

<ul>
	<li><i style:background="#ffd34d"></i>Oro <b class="num">{oro}</b></li>
	{#each hay as m (m)}<li title={MATERIALES[m].de}><Pieza nombre={m} alto={24} /> {MATERIALES[m].nombre} <b class="num">{materiales[m]}</b></li>{/each}
</ul>

<style>
	ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; font-size: 15px; }
	i { display: inline-block; width: 10px; height: 10px; border: 2px solid var(--borde); margin-right: 5px; }
</style>
