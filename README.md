# PADEL GENESIS

Juego de pádel 1v1 local con estética retro estilo Sega Genesis.

## Jugar

Abrir `index.html` en cualquier navegador moderno.

## Controles

| Jugador 1 (Rojo) | Jugador 2 (Azul) |
|------------------|------------------|
| W/S - mover      | ↑/↓ - mover      |
| D - golpe recto  | ← - golpe recto  |
| E - golpe curva  | → - golpe curva  |

**R** - Reiniciar partida

## Mecánicas

- **Rebotes en vidrios**: La pelota rebota en los bordes superior e inferior
- **Dos tipos de golpe**: Recto (más velocidad) y curva (trayectoria arqueada)
- **Sistema de carga**: Mantené el botón de golpe mientras estás quieto para cargar potencia
  - Sin carga = 50% de fuerza
  - Carga completa = 150% de fuerza
- **Victoria**: Primero en llegar a 5 puntos

## Stack

- HTML5 Canvas
- JavaScript vanilla
- Web Audio API (sonidos sintetizados)

---

## Bitácora de desarrollo

### Sesión 1 - 2026-01-04

**Fase 1: Prototipo básico**
- Estructura inicial: `index.html`, `style.css`, `game.js`
- Game loop con requestAnimationFrame
- Renderizado de cancha, paletas y pelota
- Sistema de input para dos jugadores (teclado compartido)
- Física de pelota: movimiento lineal + rebotes en paredes
- Colisión pelota-paleta con ángulo variable según punto de impacto
- Sistema de puntuación y saques

**Fase 2: Mecánicas de golpe**
- Implementación de golpe recto (boost de velocidad)
- Implementación de golpe curva (modifica trayectoria con decay)
- Detección de golpe activo al momento de colisión

**Fase 3: Sistema de carga**
- Barra de carga visual al lado de cada paleta
- Carga solo cuando el jugador está quieto
- Multiplicador de potencia según nivel de carga (0.5x a 1.5x)
- La carga se resetea al moverse
- Feedback visual: colores distintos para recto (verde) y curva (naranja)

**Fase 4: Estética Sega Genesis**
- Rediseño completo de la cancha (verde con franjas, líneas de servicio)
- Vidrios con gradientes y brillos
- Paletas 3D con sombras, highlights y grip
- Pelota amarilla con sombra elíptica y highlight
- Flash de impacto al golpear
- UI estilo arcade (marcador, textos con sombra)
- Pantalla de victoria con texto parpadeante

**Fase 5: Audio retro**
- Sistema de sonidos con Web Audio API (osciladores)
- Sonido de golpe (square wave descendente)
- Sonido de rebote en vidrio (triangle wave)
- Sonido de saque (sine wave ascendente)
- Sonido de punto (melodía de 3 notas)
- Sonido de carga completa (blip agudo)
- Fanfarria de victoria (melodía 8-bit)

### Archivos finales

```
tenis/
├── index.html    # Estructura y canvas
├── style.css     # Estilos retro
├── game.js       # Lógica completa del juego (~720 líneas)
└── README.md     # Este archivo
```

### Parámetros ajustables

En `game.js` dentro del objeto `CONFIG`:

```javascript
PADDLE_SPEED: 7        // Velocidad de movimiento
BALL_BASE_SPEED: 5     // Velocidad inicial de pelota
BALL_MAX_SPEED: 12     // Velocidad máxima
STRAIGHT_HIT_BOOST: 1.4 // Multiplicador golpe recto
CURVE_STRENGTH: 0.5    // Fuerza del efecto curva
CHARGE_SPEED: 0.02     // Velocidad de carga
POINTS_TO_WIN: 5       // Puntos para ganar
```
