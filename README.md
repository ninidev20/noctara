# Noctara

ARPG de hordas sin fin en el universo de Aevora, hecho en abierto por [NiniDev20](https://ninidev20.dev). Te vuelves lo que practicas.

> Estado: primer prototipo. Un héroe, tajo, esquive y tres clases de bichos en olas sin fin.

## Qué hay

- **Landing jugable**: el fondo es una partida de verdad. El scroll mueve al héroe, agranda la horda y sube su espada, y al final tomas el control.
- **Sin autoataque**: el ataque básico es un botón que se puede dejar presionado.
- **Te vuelves lo que practicas**: Espada sube al acertar, Esquive al atravesar una embestida y Aguante al recibir golpes. El oficio más alto da tu título al caer.
- Teclado y ratón (WASD, clic, espacio) o pantalla táctil.

Todavía no hay botín, hechizos por piezas ni partida con un amigo. El camino hasta la 1.0 está en [docs/ROADMAP.md](docs/ROADMAP.md).

## Cómo está hecho

- `src/nucleo/`: reglas sin pantalla, a 60 tics por segundo y con azar repetible. Mismas entradas, misma partida; pensado para que después entre un segundo jugador.
- `src/juego/`: dibujo en canvas 2D, controles, sonido y el director de la landing. Los sprites son texto en `sprites.ts`.

```sh
bun install
bun run dev
bun test && bun run check && bun run build
```

## Licencia

AGPL-3.0-or-later.
