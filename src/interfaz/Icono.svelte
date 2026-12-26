<script lang="ts">
	import { ELEMENTOS, type Forma, type Hechizo } from '../nucleo/datos';
	let { h }: { h: Hechizo } = $props();
	const M = { vei: 'M0 0h2v1H1v1H0zM10 0h2v2h-1V1h-1z', lau: 'M0 0h4v1H0z', sei: 'M0 0h1v3H0z' };
	const c = $derived(ELEMENTOS[h.e]);
	// Dibujos de 12 × 12: la forma se reconoce aunque no se vea el color.
	const D: Record<Forma, string> = {
		proyectil: 'M7 3h3v3H7zM4 6h3v3H4zM2 9h2v2H2z', cono: 'M1 5h2v2H1zM4 4h2v4H4zM7 2h2v8H7zM10 1h1v10h-1z',
		circulo: 'M4 1h4v2H4zM2 3h2v1H2zM8 3h2v1H8zM1 4h2v4H1zM9 4h2v4H9zM2 8h2v1H2zM8 8h2v1H8zM4 9h4v2H4zM5 5h2v2H5z',
		muro: 'M1 3h3v7H1zM5 2h2v8H5zM8 3h3v7H8z', orbe: 'M5 5h2v2H5zM5 0h2v2H5zM0 8h2v2H0zM10 8h2v2h-2zM2 3h1v3H2zM9 3h1v3H9zM4 10h4v1H4z',
		trampa: 'M5 5h2v2H5zM1 8h2v2H1zM9 8h2v2H9zM3 10h6v1H3zM2 6h1v2H2zM9 6h1v2H9zM5 1h2v2H5z', haz: 'M0 5h12v2H0zM3 3h2v1H3zM7 8h2v1H7zM9 2h1v1H9zM1 9h1v1H1z',
		lluvia: 'M2 1h2v4H2zM6 3h2v4H6zM9 0h2v4H9zM3 7h2v4H3zM9 7h2v4H9z'
	};
</script>

<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path d={D[h.f]} fill={c.color} />{#if h.m}<path d={M[h.m]} fill="#f4efdc" />{/if}</svg>

<style>
	svg { width: 100%; height: 100%; display: block; }
</style>
