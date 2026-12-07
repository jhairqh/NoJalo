# NoJalo

**¿Cuánto te falta para aprobar? ¿Y si das el susti?**

NoJalo es un planificador de notas pensado para estudiantes de la UNSAAC. Registra tus cursos, calcula qué nota te falta para llegar a **13.5** y prueba cómo cambiaría tu promedio con un examen sustitutorio.

**[Usar NoJalo en GitHub Pages](https://jhairqh.github.io/NoJalo/)**

Tu perfil y tus notas se guardan en el navegador y dispositivo donde usas la app.

## Cómo usar NoJalo

1. **Completa tu perfil.** Escribe tu nombre, elige tu escuela profesional y pulsa **Continuar**.
2. **Registra un curso.** Pulsa **Nuevo curso**, escribe el nombre y elige cuántas unidades se evaluarán. El código y los créditos son opcionales.
3. **Ingresa tus notas.** Abre **Detalles** y escribe la nota de cada unidad. Si tu docente califica por separado el examen, los trabajos o la asistencia, usa **Configurar pesos**. Los pesos de cada unidad deben sumar **100 %**. Puedes usar coma o punto decimal y dejar en blanco las notas que falten.
4. **Consulta cuánto te falta.** En **Nota que necesitas** verás la nota mínima de la unidad pendiente o el promedio mínimo entre las unidades que falten. Para aprobar, el promedio del curso debe llegar a **13.5** antes de redondear.
5. **Simula el susti.** Con todas las unidades completas, abre **Simular sustitutorio**. Si ingresaste notas de unidad directamente, completa primero **Datos del examen para el susti** en cada una. NoJalo elige el examen parcial más bajo y conserva la mayor nota entre ese examen y el susti. Si necesitas el susti para aprobar, la app te muestra la nota mínima que tendrías que sacar, siempre que puedas alcanzarla.

### Ejemplo con dos unidades

Si sacaste **10** en la primera unidad, necesitas **17** en la segunda para llegar a **13.5**. Si terminas la segunda con **14**, tu promedio queda en **12**. Suponiendo que el examen vale el **100 %** en cada unidad, un **13** en el susti reemplaza el **10** y deja tu promedio en **13.5**.

<img src="assets/estudiante-unsaac.png" alt="Ilustración de una estudiante con polera de la UNSAAC" width="145">

*Susti con fe.*

## Estructura del código

La app está hecha con **HTML, CSS y JavaScript**. Puedes empezar por el HTML para ubicar las pantallas y luego seguir qué pasa al escribir una nota.

| Archivo o carpeta | Qué contiene |
| --- | --- |
| [`index.html`](index.html) | El perfil, la lista de cursos, la vista de detalles y las plantillas para mostrar unidades y evaluaciones. |
| [`css/estilos.css`](css/estilos.css) | Los colores, la tipografía y la distribución en pantallas grandes y pequeñas. |
| [`css/fuentes/`](css/fuentes/) | La fuente que usa el sitio y su licencia. |
| [`js/app.js`](js/app.js) | La conexión entre los formularios, los datos guardados y los resultados que se muestran en pantalla. |
| [`js/calculos.js`](js/calculos.js) | Las operaciones para ponderar notas, calcular cuánto falta y simular el sustitutorio. |
| [`js/datos.js`](js/datos.js) | La estructura de los cursos y el guardado del perfil y las notas mediante `localStorage`. |
| [`js/escuelas.js`](js/escuelas.js) | La lista de escuelas profesionales del formulario de perfil. |
| [`assets/`](assets/) | El escudo y la ilustración que aparece debajo de **Mis cursos**. |

Para seguir un ejemplo en el código, busca `registrarEdicion()` en `app.js`. Cuando editas una nota, esa función guarda el cambio y actualiza el resumen. La meta de aprobación se calcula en `evaluarCurso()`, en `calculos.js`.

Si quieres probar el código en tu computadora, elige **Code → Download ZIP** en el repositorio, extrae la carpeta y abre `index.html` en tu navegador.
