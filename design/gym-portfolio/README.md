# Force Gym en DevTube

Esta carpeta de `gym` contiene los diseños y la demo de Force Gym para DevTube. Abre `index.html` para previsualizar la propuesta de ficha y `force-gym.html` para probar la experiencia interactiva por separado. El catálogo real de DevTube se edita en `portfolio/src/data/portfolio.ts`.

## Actualizar la demo en DevTube

Después de regenerar la demo, copia **force-gym.html** a `public/projects/force-gym/index.html` en el repositorio `portfolio`. La foto, las fuentes y las pantallas están incluidas en el archivo. DevTube usa la ruta de `interactiveUrl` para mostrarla en la ficha de Force Gym.

```jsx
<iframe
  src="/projects/force-gym/index.html"
  title="Demo interactiva de Force Gym"
  allowFullScreen
  style={{
    display: "block",
    width: "100%",
    height: "clamp(620px, 75svh, 740px)",
    border: 0,
    borderRadius: 16,
    background: "#090a0b",
  }}
/>
```

La portada de la galería es `public/projects/force-gym/check-in.webp`. Para compartir la ficha completa, usa `/project/force-gym`. El botón «Abrir aplicación» usa `liveUrl` y lleva al sistema real.

## Recorrido para una entrevista

1. En Recepción, pulsa **Vencida** o escribe `105774`. Abre la ficha y revisa el último pago y las entradas.
2. Pulsa **Recepción → Control de entrada**, selecciona a Luis y confirma el pago simulado. Vuelve a Recepción y prueba el mismo código.
3. Explora Administración, Miembro y Entrenador desde la barra superior. El botón de reinicio restaura los ejemplos.

También puedes probar la membresía activa con `483920` y la congelada con `662013`. El prototipo usa datos ficticios en memoria. Los cambios se descartan al recargar. La autenticación, los pagos y los contactos son simulaciones. Algunas acciones del diseño original son ilustrativas.

## Editar la demo

Edita `src/demo.html` para cambiar la recepción y la barra de roles. `src/bridge.js` conecta la navegación y el estado local de las pantallas originales. Desde la raíz del repositorio ejecuta:

```sh
bun design/gym-portfolio/src/build.cjs
```

El generador toma el HTML original de `design` y crea `design/gym-portfolio/force-gym.html`. La copia que sirve DevTube se actualiza por separado.
