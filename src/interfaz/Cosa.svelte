<script lang="ts">
	import { EXTRAS, PRENDAS, RAREZAS } from '../nucleo/datos';
	import { corto } from '../nucleo/numeros';
	import { danoDe, type Arma, type Prenda } from '../nucleo/simulacion';
	let { cosa, vacio = '' }: { cosa: Arma | Prenda | null; vacio?: string } = $props();
</script>

{#if cosa}
	<div class="cosa">
		<b style:color={RAREZAS[cosa.rareza].color}>{cosa.nombre}{cosa.mejoras ? ` +${cosa.mejoras}` : ''}</b>
		<span>{RAREZAS[cosa.rareza].nombre} · {'clase' in cosa ? `+${Math.round(cosa.poder * 100)} % ${PRENDAS[cosa.clase].hace}` : `${corto(danoDe(cosa))} por golpe`}</span>
		{#if cosa.extras.length}<span class="extras">{cosa.extras.map((e) => `+${e.valor}${EXTRAS[e.clase].texto}`).join(', ')}</span>{/if}
	</div>
{:else}<p class="cosa nada">{vacio}</p>{/if}

<style>
	.cosa { display: grid; gap: 1px; }
	b { font: 600 19px/1.15 var(--pixel); }
	span { font-size: 15px; line-height: 1.35; }
	.extras { color: #c3d5ce; }
	.nada { font-size: 15px; color: #a9bdb8; }
</style>
