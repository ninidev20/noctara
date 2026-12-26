<script lang="ts">
	let { hecho = true }: { hecho?: boolean } = $props();
</script>

<svg viewBox="0 0 12 12" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d={hecho ? 'M2 1h8v1h2v3h-2v1H9v1H7v2h2v2H3V9h2V7H3V6H2V5H0V2h2zM1 3v1h1V3zM10 3v1h1V3z' : 'M4 1h4v1h1v3h1v6H2V5h1V2h1zM5 3v2h2V3z'} /></svg>
