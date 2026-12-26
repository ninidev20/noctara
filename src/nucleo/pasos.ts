// Lo único que Noctara cuenta: totales por día, sin identificar a nadie. La página de privacidad lo
// explica; si esta lista cambia, cambia también allá (src/interfaz/Pagina.svelte).

/** Cada navegador avisa cada uno de estos una sola vez en su vida. */
export const PASOS = ['abre', 'vuelve', 'empieza', 'ola3', 'ola5', 'ola10', 'finDemo', 'ola20', 'final', 'amigo', 'compra', 'clave'] as const;
/** Dónde termina cada vida a solas. Estos sí se repiten. */
export const CAIDAS = ['cae1', 'cae3', 'cae6', 'cae11', 'cae21'] as const;
export type Paso = (typeof PASOS)[number];
export const caidaEn = (ola: number) => (ola < 3 ? 'cae1' : ola < 6 ? 'cae3' : ola < 11 ? 'cae6' : ola < 21 ? 'cae11' : 'cae21') satisfies (typeof CAIDAS)[number];
export const APARATOS = ['telefono', 'computadora'] as const;
/** Revisa lo que llega de afuera: solo entra lo que está en las listas. */
export function leerAviso(x: string): [paso: string, aparato: string] | null {
	const [paso, aparato, sobra] = x.split(' ');
	return sobra === undefined && ([...PASOS, ...CAIDAS] as string[]).includes(paso) && (APARATOS as readonly string[]).includes(aparato) ? [paso, aparato] : null;
}
