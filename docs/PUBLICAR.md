# Publicar Noctara

## En Cloudflare (ninidev20.dev/noctara)

En la cuenta de NiniDev20, **Workers & Pages → Create → Import a repository**, y elegir `ninidev20/noctara`:

| Campo | Valor |
|---|---|
| Nombre del Worker | `noctara` |
| Rama de producción | `main` |
| Build command | `bun run build:cf` |
| Deploy command | `bunx cf deploy` |

No lleva secretos. `cloudflare.config.ts` ya declara las rutas y la sala para jugar con un amigo. Desde ahí, cada fusión a `main` se publica sola.

Al terminar, revisar: que abra `ninidev20.dev/noctara`, y que «Jugar con un amigo» conecte dos dispositivos en redes distintas.

## Encender la venta

La compra y la cuenta son las mismas para todos los juegos y viven en el repo `ninidev20.dev` (`src/lib/cuenta/catalogo.ts`, donde están los pasos). Mientras la venta esté apagada allá, Noctara va completo y gratis, y no se ve nada de compra.

Para ponerla en pausa sin regalar el juego, allá va `pronto: true` en la venta de Noctara y aquí `PRONTO = true` en `src/interfaz/Pagina.svelte`: queda la demo y los botones dicen «Juego completo: muy pronto».

Antes de anunciarla: comprar una vez de verdad, comprobar que el juego se abre al volver y que un reembolso lo cierra.

El código es abierto, así que alguien podría quitar el candado. Se vende la comodidad y el apoyo, no un cerrojo.
