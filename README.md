# Noctara

ARPG de hordas sin fin en el universo de Aevora, hecho en abierto por [NiniDev20](https://ninidev20.dev). Te vuelves lo que practicas.

## Qué hay

- **Landing jugable**: el fondo es una partida de verdad que crece mientras bajas.
- **Veinticuatro bichos y ocho jefes**, cada uno con su maña, en seis zonas que cambian de orden en cada vida. En la ola 50 espera un final.
- **Golpes con peso**: cadena de tres, golpe cargado, esquive perfecto con cámara lenta y remate, distintos en cada arma.
- **Nueve tipos de arma y seis únicas** que caen de los bichos, con rarezas y números absurdos. Se empieza con una espadita regalada.
- **Más de dos mil hechizos** que arma cada quien: 9 elementos × 8 formas × 8 efectos × 3 modificadores, con nombres del diccionario arcano de Aevora. **Quince reacciones** entre elementos, por descubrir.
- **Ocho razas** en las que renacer, cada una esquiva a su manera, sin clases cerradas: el arma y la magia que usas son las que mejoran.
- **Sin niveles**: cada cosa que haces suma un punto a su estadística. Al morir pierdes todo menos la **«???»**, que multiplica lo que ya habías hecho.
- **Un pueblo** al que volver por el portal: recolectas peleando y fabricas y mejoras armas, armaduras, anillos y collares.
- **Élites, puertas que dan y cobran, encuentros, un mundo adentro de cada arma y un reto diario igual para todos.**
- **Con un amigo por enlace**, directo entre los dos navegadores y sin registro.
- Teclado y ratón, pantalla táctil o control de consola. Todo se guarda en el dispositivo.

El plan está en [docs/ROADMAP.md](docs/ROADMAP.md) y los pasos para desplegar en [docs/PUBLICAR.md](docs/PUBLICAR.md).

## Cómo está hecho

- `src/nucleo/`: las reglas, sin pantalla y con azar repetible. **Para agregar un arma, una pieza de hechizo o un bicho se empieza por `datos.ts`.**
- `src/juego/`: motor en canvas 2D, controles, sonido, red y guardado.
- **El arte viaja dentro del código.** `herramientas/laminas.py` convierte las láminas de Arais en `laminas.ts` y `laminas2.ts`, a su tamaño real; la segunda se descarga cuando el juego ya se puede usar; `figuras.ts` las anima como títeres y `objetos.ts` arma el suelo, las armas y el botín. No se descarga ninguna imagen.
- `src/interfaz/`: todo lo demás que se ve, en Svelte 5.
- `servidor/`: un Worker que presenta a los dos amigos y revisa claves de compra. La partida nunca pasa por él.

```sh
bun install
bun run dev            # sin servidor: todo menos jugar con un amigo
bun run test && bun run check
bun run build:cf && bunx vite preview --mode cloudflare   # como en producción
```

## Estadísticas

El juego suma totales anónimos por día en la base D1 `noctara-cuenta`: qué pasos alcanza la gente (`src/nucleo/pasos.ts`) y en qué olas cae. No hay identificadores. Se leen con `herramientas/numeros.sql`.

## Créditos

Dirección: Ricardo Sanjur (NiniDev20). Arte de personajes, bichos y escenarios: Arais. Código, animación y diseño: Klarihel.

## Licencia

AGPL-3.0-or-later.
