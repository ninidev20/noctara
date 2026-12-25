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

Mientras estos valores estén vacíos, el juego va completo y gratis, y no se ve nada de compra.

1. En Polar, crear el producto con el beneficio **License Keys**.
2. En `cloudflare.config.ts`, llenar `POLAR_ORG` (ID de la organización), `POLAR_PAGO` (enlace de pago) y `PRECIO` (por ejemplo `$4`). Ninguno es secreto.
3. Comprar una vez de verdad y comprobar que la clave desbloquea.

El código es abierto, así que alguien podría quitar el candado. Se vende la comodidad y el apoyo, no un cerrojo.
