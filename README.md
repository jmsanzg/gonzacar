# GONZACAR

Juego de tuning y carreras 3D arcade hecho con **Vue 3 + Three.js + Vite**.

## Arrancar

```bash
npm install
npm run dev
```

Abre la URL que muestra Vite (por defecto http://localhost:5173).

## Cómo se juega

- **Carreras**: campeonato contra 5 bots (cada uno más rápido y con mayor recompensa) o modo libre (solo contra 3 bots / 2 jugadores en pantalla dividida).
- En campeonato y modo libre individual **todos los vehículos de la parrilla son bots** y cuentan en la clasificación. El bot elegido es el rival principal (su ruleta define la dificultad); los otros 3 son bots de apoyo con rendimiento escalado. En el duelo local los coches de tráfico son ambientación y el rival es el otro jugador.
- La parrilla de salida coloca a todos los coches **detrás de la línea**, en la misma fila y en carriles distintos, sin ventajas de posición.
- La salida usa un **semáforo virtual de cuatro pods** (amarillo, rojos y verde) en la parte superior, con pitidos de salida en lugar de la cuenta atrás numérica.
- **Tienda**: 11 coches y 36 mejoras (motor, turbo, transmisión, escape, frenos y suspensión).
- **Modificar**: monta las piezas compradas en el coche activo. Estadísticas y rendimiento se recalculan al instante.
- Empiezas con **50.000 €**. Solo el campeonato da dinero; ganar 3 carreras seguidas contra el mismo bot paga un **20 % extra**.
- Antes de cada carrera de campeonato se gira la **ruleta de mejoras** del bot: sus piezas cambian su rendimiento.
- Circuitos: 24 trazados procedurales (6 biomas) o selección aleatoria.

## Controles

| | Acelerar | Frenar | Girar |
|---|---|---|---|
| 1 jugador | `W` | `S` | `A` / `D` |
| Jugador 2 | `↑` | `↓` | `←` / `→` |

El botón del altavoz silencia el sonido y `✕ Salir` vuelve al menú de carreras.

## Fase 1 de realismo incluida

- **Motor 3D real** con Three.js: coches GLTF con materiales PBR, clearcoat, cristales, pilotos emisivos y ruedas animadas; circuito por spline, pianos, arcenes, guardarraíles, árboles, montañas, cielo y puesta de sol.
- **Trazados con curvas cerradas**: horquillas de radio mínimo ~26 m que obligan a frenar y trazar; la dirección tiene menos agarre artificial y el coche se va de pista si no levantas o frenas.
- **Bots de verdad**: 4 en campeonato (el seleccionado + 3 de apoyo) y 3 en libre individual. Frenan con antelación, buscan la línea interior, evitan coches y cuentan todos en la clasificación.
- **Coches GLTF**: 5 carrocerías base (Golf GTI exclusivo, hatch, sedán, deportivo e hypercar) y 12 variantes de color, con pasos de rueda integrados en la propia carrocería (ensanche de chapa + hueco recortado), llantas de 5 radios, pinzas rojas, alerones con endplates, ducktail y antena. El Golf GTI lleva techo negro, parrilla de panal con línea roja y logos GTI, faros y pilotos LED, alerón de techo y doble escape.
- **Texturas PBR embebidas en los GLB**: flakes de pintura (normal map), tejido de carbono, dibujo de neumático y matrícula. Materiales con clearcoat y emisivos exportados con extensiones glTF.
- **Miniaturas renderizadas en Blender** para menú, tienda, garaje, bots y ruleta (`public/cars`).
- **Cámara chase** con inercia en curva, FOV dinámico, balanceo, vibración al salir de pista y rebote del coche.
- **Audio sintetizado** con WebAudio: motor por RPM y marcha, cambio de marchas, ruedas, viento y golpes.
- **Partículas** de polvo al pisar hierba o frenar fuerte.
- **Postproceso**: bloom, tone mapping ACES, viñeta y niebla atmosférica.
- **Texturas procedurales** de asfalto, hierba, pianos, vallas y cielo.
- HUD con **marcha, RPM, velocidad, vuelta, posición y tiempo**.
- **Minimapa** superpuesto en la esquina superior izquierda con el trazado del circuito y la posición de cada coche en pista (jugador, bot, tráfico y el otro jugador en pantalla dividida).

## Coches y Blender

Los modelos se generan con `tools/blender/build_cars.py` ejecutado dentro de Blender 5.3 vía MCP. El script construye la carrocería por secciones, recorta los pasos de rueda, asigna ventanas y materiales, exporta los `.glb` y renderiza las miniaturas.

Para regenerarlos, con Blender abierto y el servidor MCP en `127.0.0.1:9876`, ejecuta ese script desde Blender. Los archivos de salida van a `public/models` y `public/cars`.

## Detalles técnicos

- Progreso (dinero, coches, piezas, equipamiento y rachas) guardado en `localStorage`.
- Pantalla dividida real: dos escenas 3D independientes, una por jugador.
- Three.js se carga bajo demanda al entrar en una carrera; el menú y la tienda arrancan sin el motor 3D.
- Todos los assets (GLB, PNG y texturas) viven en el proyecto; no hay dependencias externas en runtime.
- `npm run build` genera la versión de producción en `dist/`.

> Los coches son modelos GLTF estilizados (low-poly) con materiales y texturas PBR reales, no renders fotorrealistas. Para el máximo realismo faltaría sustituir las 4 carrocerías base por modelos GLTF únicos de alta densidad y texturas PBR de estudio.
