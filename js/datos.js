// Valores iniciales y persistencia. Las notas se guardan como texto editable.
const Datos = (() => {
  // La clave se conserva al renombrar la app para abrir los cursos ya registrados.
  const CLAVE = 'nota-meta-v2';

  function nuevoId() {
    return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  function crearEvaluacion(nombre = '', peso = '') {
    return { id: nuevoId(), nombre, peso, nota: '' };
  }

  function nuevoSustitutorio() {
    return { nota: '', empate: null };
  }

  function nuevoParcial() {
    const examen = crearEvaluacion('Examen parcial', '50');
    return {
      modo: 'directo',
      nota: '',
      examenId: examen.id,
      examenDirecto: { nota: '', peso: '', soloExamen: false },
      componentes: [
        examen,
        crearEvaluacion('Trabajos', '25'),
        crearEvaluacion('Asistencia', '25'),
      ],
    };
  }

  // Un curso reúne sus unidades, el sustitutorio y los datos que muestra el registro.
  function crearCurso({ nombre, codigo, creditos, cantidadUnidades }) {
    return {
      id: nuevoId(),
      nombre,
      codigo,
      creditos,
      cantidadUnidades,
      sustitutorio: nuevoSustitutorio(),
      parciales: Array.from({ length: cantidadUnidades }, () => nuevoParcial()),
    };
  }

  function cambiarCantidadUnidades(curso, cantidadUnidades) {
    curso.cantidadUnidades = cantidadUnidades;
    // Las notas de unidades ocultas reaparecen si vuelves a aumentar la cantidad.
    while (curso.parciales.length < cantidadUnidades) curso.parciales.push(nuevoParcial());
  }

  function esNombreDeExamen(nombre) {
    const normalizado = nombre.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim();
    const nombreCompleto = /\bexamen\b|^(?:(?:primer|segundo|tercer|cuarto)\s+)?parcial\b/;
    const abreviatura = /^(?:nota\s+)?(?:e\s*p\s*\d*|p\s*\d+)$/;
    return nombreCompleto.test(normalizado) || abreviatura.test(normalizado);
  }

  // Reconoce el EP existente y fija su fila al inicio de la unidad.
  function fijarExamen(parcial, idAnterior) {
    const { componentes } = parcial;
    let examen = componentes.find(componente => componente.id === parcial.examenId)
      ?? componentes.find(componente => componente.id === idAnterior);

    if (!examen) {
      const posibles = componentes.filter(componente => esNombreDeExamen(componente.nombre));
      if (posibles.length === 1) examen = posibles[0];
    }

    if (examen) componentes.splice(componentes.indexOf(examen), 1);
    else examen = crearEvaluacion('Examen parcial', '0');
    componentes.unshift(examen);
    parcial.examenId = examen.id;
  }

  // Conserva la nota simulada y traslada los datos del antiguo selector a su unidad.
  function adaptarCurso(curso) {
    const anterior = curso.sustitutorio ?? nuevoSustitutorio();
    const indiceAnterior = Number(anterior.unidad) - 1;
    curso.parciales.forEach((parcial, indice) => {
      const datosUnidad = indice === indiceAnterior ? anterior : {};
      parcial.examenDirecto ??= {
        nota: datosUnidad.examenOriginal ?? '', peso: datosUnidad.pesoOriginal ?? '', soloExamen: false,
      };
      fijarExamen(parcial, datosUnidad.componente);
    });
    curso.sustitutorio = { nota: anterior.nota ?? '', empate: anterior.empate ?? null };
  }

  // Un empate se sortea una vez. El resultado se reutiliza mientras empaten las mismas unidades.
  function elegirExamen(curso, candidatos) {
    if (candidatos.length < 2) return candidatos[0];
    const clave = candidatos.map(examen => examen.unidad).join(',');
    const empate = curso.sustitutorio.empate;
    if (empate?.clave === clave) {
      const anterior = candidatos.find(examen => examen.unidad === empate.unidad);
      if (anterior) return anterior;
    }

    const elegido = candidatos[Math.floor(Math.random() * candidatos.length)];
    curso.sustitutorio.empate = { clave, unidad: elegido.unidad };
    return elegido;
  }

  // El perfil y los cursos se guardan como JSON en el navegador.
  function cargar() {
    try {
      const registro = JSON.parse(localStorage.getItem(CLAVE));
      if (Array.isArray(registro?.cursos)) {
        registro.cursos.forEach(adaptarCurso);
        return registro;
      }
    } catch {
      // El planificador puede abrirse incluso si el navegador bloquea el almacenamiento.
    }
    return { perfil: null, cursos: [] };
  }

  function guardar(estado) {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado));
      return true;
    } catch {
      return false;
    }
  }

  return { crearCurso, crearEvaluacion, cambiarCantidadUnidades, elegirExamen, cargar, guardar };
})();
