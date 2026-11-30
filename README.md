# NoJalo

Calculadora de notas en español hecha con HTML, CSS y JavaScript. Puedes abrirla en Parrot OS con un navegador y editar el mismo proyecto en VSCodium.

## Abrir el proyecto

1. En VSCodium, usa **Archivo → Abrir carpeta** y selecciona la carpeta `nota-meta`.
2. Abre `index.html` en Firefox o Chromium. Puedes hacer doble clic en el archivo desde el gestor de archivos.
3. Para probar un cambio, guarda el archivo en VSCodium y recarga la página del navegador.

También puedes abrir la carpeta desde la terminal. Ejecuta estos comandos desde `nota-meta`.

```bash
codium .
xdg-open index.html
```

Si el navegador limita el guardado al abrir archivos directamente, puedes servir la carpeta con Python 3.

```bash
python3 -m http.server --bind 127.0.0.1 8000
```

Abre `http://127.0.0.1:8000/` y conserva esa misma dirección para acceder a los datos en futuras sesiones. Los cambios se guardan en `localStorage`, que pertenece al navegador y a la dirección desde donde abres la app. Para detener el servidor, usa `Ctrl+C`.

## Probar la calculadora

- Al entrar por primera vez, completa tu nombre y escuela profesional. Empezarás con una lista vacía para registrar tus propios cursos. El perfil se guarda en el navegador y puedes editarlo con **Mi perfil**.
- En **Nuevo curso**, escribe el nombre y cuántas notas de unidad tendrá. El código y los créditos son opcionales. La lista muestra los cursos registrados. Abre **Detalles** para ver las notas de uno de ellos.
- Registra una nota directa o abre **Configurar pesos** en una unidad. Puedes cambiar los nombres de las evaluaciones, agregar o quitar filas y editar sus pesos. Los pesos de cada unidad deben sumar 100 %.
- Deja vacías las notas pendientes. Escribe `0` si ya obtuviste cero en una evaluación. Puedes usar coma o punto decimal.
- El umbral de aprobación es **13.5** antes del redondeo final. El detalle muestra el promedio ordinario y su redondeo al entero cuando todas las unidades están completas. Las unidades tienen el mismo peso en el promedio final.
- Si el promedio queda por debajo de **13.5**, NoJalo busca el examen original más bajo y muestra cuánto necesitarías en el sustitutorio. Los empates se sortean y la elección se guarda junto con el curso.
- En **Simular sustitutorio** ingresa la nota que quieras probar. Cada unidad con pesos tiene una fila fija de **Examen parcial (EP)** para registrar su nota y peso. Si anotaste la nota de unidad de forma directa, abre **Datos del examen para el susti** en esa unidad para indicar su nota y peso, o marca que el examen vale toda la unidad.

## Seguir el código en VSCodium

| Archivo | Qué puedes aprender |
| --- | --- |
| [`index.html`](index.html) | La estructura de la página, los formularios y las plantillas `<template>` que JavaScript copia para crear las tarjetas de los parciales. |
| [`css/estilos.css`](css/estilos.css) | Las variables de color, las rejillas de CSS y las reglas `@media` que adaptan la página a pantallas pequeñas. |
| [`js/calculos.js`](js/calculos.js) | Las funciones de ponderación, el cálculo de la nota pendiente y el simulador de sustitutorio. |
| [`js/datos.js`](js/datos.js) | Los datos del perfil, cursos, unidades y evaluaciones, junto con el guardado local. |
| [`js/escuelas.js`](js/escuelas.js) | La lista alfabética de escuelas del formulario de perfil. |
| [`js/app.js`](js/app.js) | Los eventos `click` e `input`, la actualización del DOM y la conexión entre los campos y los cálculos. |

Para seguir una interacción completa, busca `campoNota.addEventListener('input'` en `app.js`. Cuando escribes una nota, el evento actualiza `parcial.nota`. `registrarEdicion()` recalcula el resumen y guarda el estado. El cálculo de la nota necesaria está en `evaluarCurso()`, en `calculos.js`.

## Entender la fórmula

Con un examen de 14 al 50 %, trabajos de 16 al 25 % y asistencia de 20 al 25 %, el parcial vale `14 × 0.50 + 16 × 0.25 + 20 × 0.25 = 16`. Si falta asistencia, el aporte conocido al parcial es 11 y queda pendiente el 25 % de ese parcial.

Las unidades aportan por igual al promedio del curso. La nota que necesitas se calcula con `(13.5 × total de unidades − suma de notas de unidades completas) ÷ cantidad de unidades pendientes`. Si falta una sola, el resultado es su nota final mínima. Si faltan varias, es el promedio mínimo entre ellas. Las notas que ya ingresaste en unidades incompletas ayudan a comprobar si todavía puedes llegar a ese objetivo.

Por ejemplo, en **Análisis y Diseño de Algoritmos**, el 12.75 registrado aporta `12.75 ÷ 3 = 4.25` al promedio final. Los otros dos parciales representan `2 ÷ 3` del curso. Para llegar a 13.5 necesitas promediar 13.875 entre ambos. La interfaz muestra 13.88 al redondear la nota necesaria hacia arriba a dos decimales.

Para el sustitutorio se toma la mayor nota entre el examen original y el sustitutorio. Si el examen elegido es de 10 al 50 %, con un trabajo de 16 al 25 % y una práctica de 14.80 al 25 %, el parcial ordinario es 12.70. Con 12 en el sustitutorio pasa a 13.70. Con parciales de 13.71 y 13.88 en las otras dos unidades, el promedio pasa de 13.43 a aproximadamente 13.76 y se muestra como 14 al redondear.

