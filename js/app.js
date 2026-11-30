// Interfaz. Cada edición actualiza los datos, recalcula el resumen y guarda el estado.
const estado = Datos.cargar();
const panelPerfil = document.querySelector('#perfil');
const panelLista = document.querySelector('#vista-cursos');
const panelCurso = document.querySelector('#curso');
const perfilNombre = document.querySelector('#perfil-nombre');
const perfilEscuela = document.querySelector('#perfil-escuela');
const listaCursos = document.querySelector('#lista-cursos');
const plantillaFila = document.querySelector('#plantilla-fila-curso');
const contenedorParciales = document.querySelector('#parciales');
const plantillaParcial = document.querySelector('#plantilla-parcial');
const plantillaComponente = document.querySelector('#plantilla-componente');
const dialogo = document.querySelector('#dialogo-curso');
const campoNombre = document.querySelector('#campo-nombre');
const campoCodigo = document.querySelector('#campo-codigo');
const campoCreditos = document.querySelector('#campo-creditos');
const campoUnidades = document.querySelector('#campo-unidades');
const campoSusti = document.querySelector('#susti-nota');
const enlaceRevisarExamenes = document.querySelector('#revisar-examenes');
const botonBorrar = document.querySelector('#borrar-curso');
const indicadorGuardado = document.querySelector('#guardado');
const formatoNota = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 4 });
const formatoTabla = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatoUnidades = new Intl.ListFormat('es-PE', { style: 'long', type: 'conjunction' });
let cursoEnEdicion = null;
let pedirPrimerCurso = false;

function escribir(selector, texto) {
  document.querySelector(selector).textContent = texto;
}

// Navegación y perfil. El fragmento de la URL permite volver a la lista.
function cursoActivo() {
  return estado.cursos.find(curso => location.hash === rutaCurso(curso));
}

function rutaCurso(curso) {
  return `#curso/${encodeURIComponent(curso.id)}`;
}

function crearSelectorEscuelas() {
  const opciones = Escuelas.map(nombre => new Option(nombre, nombre));
  perfilEscuela.replaceChildren(new Option('Elige tu escuela profesional', ''), ...opciones);
}

function mostrarVista(enfocar = false) {
  const perfil = estado.perfil;
  const verPerfil = !perfil || location.hash === '#perfil';
  const curso = verPerfil ? null : cursoActivo();
  panelPerfil.hidden = !verPerfil;
  panelLista.hidden = verPerfil || Boolean(curso);
  panelCurso.hidden = !curso;
  document.querySelector('#enlace-perfil').hidden = verPerfil;

  if (verPerfil) {
    perfilNombre.value = perfil?.nombre ?? '';
    perfilEscuela.value = perfil?.escuela ?? '';
    escribir('#titulo-perfil', perfil ? 'Mi perfil' : 'Tu perfil');
    escribir('#descripcion-perfil', perfil
      ? 'Actualiza los datos que guardas en este navegador.'
      : 'Completa tus datos para empezar a registrar tus cursos.');
    escribir('#guardar-perfil', perfil ? 'Guardar perfil' : 'Continuar');
    escribir('#error-perfil', '');
    document.querySelector('#cancelar-perfil').hidden = !perfil;
    if (enfocar) panelPerfil.focus();
    return;
  }

  if (curso) {
    renderizarCurso(curso);
    if (enfocar) panelCurso.focus();
    return;
  }

  renderizarLista();
  if (enfocar) panelLista.focus();
  if (pedirPrimerCurso) {
    pedirPrimerCurso = false;
    abrirDialogo();
  }
}

function guardar() {
  const guardado = Datos.guardar(estado);
  indicadorGuardado.toggleAttribute('data-error', !guardado);
  const mensaje = guardado ? 'Guardado en este navegador' : 'Almacenamiento no disponible';
  if (indicadorGuardado.textContent !== mensaje) indicadorGuardado.textContent = mensaje;
}

// Registro y detalle. Cada bloque copia una plantilla definida en index.html.
function renderizarLista() {
  listaCursos.replaceChildren();
  const hayCursos = estado.cursos.length > 0;
  document.querySelector('#tabla-scroll').hidden = !hayCursos;
  document.querySelector('#sin-cursos').hidden = hayCursos;
  for (const curso of estado.cursos) {
    const fila = plantillaFila.content.firstElementChild.cloneNode(true);
    const enlace = fila.querySelector('a');
    fila.querySelector('.codigo-fila').textContent = curso.codigo || '—';
    fila.querySelector('.curso-opcion-nombre').textContent = curso.nombre;
    fila.querySelector('.creditos-fila').textContent = curso.creditos ?? '—';
    fila.querySelector('.unidades-fila').textContent = curso.cantidadUnidades;
    enlace.href = rutaCurso(curso);
    enlace.setAttribute('aria-label', `Detalles de ${curso.nombre}`);
    listaCursos.append(fila);
  }
}

function renderizarCurso(curso) {
  const cantidad = curso.cantidadUnidades;
  escribir('#nombre-curso', curso.nombre);
  escribir('#codigo-curso', curso.codigo);
  document.querySelector('#codigo-curso').hidden = !curso.codigo;
  const unidades = `${cantidad} ${cantidad === 1 ? 'unidad' : 'unidades'}`;
  const creditos = curso.creditos ? `${curso.creditos} ${curso.creditos === 1 ? 'crédito' : 'créditos'}` : '';
  escribir('#datos-curso', [unidades, creditos, `Mínimo ${Calculos.UMBRAL}`].filter(Boolean).join(' · '));
  contenedorParciales.replaceChildren();
  curso.parciales.slice(0, cantidad).forEach((parcial, indice) => {
    contenedorParciales.append(crearTarjetaParcial(parcial, indice));
  });
  campoSusti.value = curso.sustitutorio.nota;
  actualizarResumen();
}

// Cada unidad puede guardarse como nota directa o calcularse por pesos.
function crearTarjetaParcial(parcial, indice) {
  const tarjeta = plantillaParcial.content.firstElementChild.cloneNode(true);
  const campoNota = tarjeta.querySelector('.entrada-nota input');
  const cambiarModo = tarjeta.querySelector('.cambiar-modo');
  const contenedorComponentes = tarjeta.querySelector('.componentes');
  const error = tarjeta.querySelector('.error-parcial');
  const numero = indice + 1;

  tarjeta.querySelector('.insignia-parcial').textContent = `P${numero}`;
  const titulo = tarjeta.querySelector('h3');
  titulo.id = `titulo-parcial-${numero}`;
  titulo.textContent = `Unidad ${numero}`;
  tarjeta.setAttribute('aria-labelledby', titulo.id);
  campoNota.id = `nota-${numero}`;
  campoNota.value = parcial.nota;
  tarjeta.querySelector('.entrada-directa label').htmlFor = campoNota.id;
  error.id = `error-parcial-${numero}`;
  campoNota.setAttribute('aria-describedby', error.id);
  campoNota.addEventListener('input', () => {
    parcial.nota = campoNota.value;
    registrarEdicion();
  });

  const soloExamen = tarjeta.querySelector('.solo-examen input');
  const camposExamenDirecto = tarjeta.querySelector('.campos-examen-directo');
  soloExamen.checked = parcial.examenDirecto.soloExamen;
  camposExamenDirecto.hidden = soloExamen.checked;
  soloExamen.addEventListener('change', () => {
    parcial.examenDirecto.soloExamen = soloExamen.checked;
    camposExamenDirecto.hidden = soloExamen.checked;
    registrarEdicion();
  });

  for (const [selector, propiedad] of [['.nota-examen-original', 'nota'], ['.peso-examen-original', 'peso']]) {
    const campo = tarjeta.querySelector(selector);
    campo.value = parcial.examenDirecto[propiedad];
    campo.addEventListener('input', () => {
      parcial.examenDirecto[propiedad] = campo.value;
      registrarEdicion();
    });
  }

  function renderizarComponentes() {
    contenedorComponentes.replaceChildren();
    parcial.componentes.forEach((componente, posicion) => {
      const fila = plantillaComponente.content.firstElementChild.cloneNode(true);
      const campos = fila.querySelectorAll('input');
      const fijo = componente.id === parcial.examenId;
      const quitar = fila.querySelector('.quitar-componente');
      if (fijo) {
        fila.classList.add('componente-fijo');
        fila.querySelector('.componente-examen').hidden = false;
        fila.querySelector('.componente-nombre').remove();
        quitar.remove();
        campos[1].setAttribute('aria-label', 'Peso del examen (%)');
        campos[2].setAttribute('aria-label', 'Nota del examen (0–20)');
      } else {
        quitar.setAttribute('aria-label', `Quitar evaluación ${posicion + 1} de la unidad ${numero}`);
        quitar.addEventListener('click', () => {
          parcial.componentes.splice(posicion, 1);
          renderizarComponentes();
          registrarEdicion();
          tarjeta.querySelector('.agregar-componente').focus();
        });
      }

      ['nombre', 'peso', 'nota'].forEach((propiedad, indiceCampo) => {
        if (fijo && propiedad === 'nombre') return;
        const campo = campos[indiceCampo];
        campo.value = componente[propiedad];
        if (propiedad !== 'nombre') {
          campo.setAttribute('aria-describedby', error.id);
          campo.dataset.valor = propiedad;
        }
        campo.addEventListener('input', () => {
          componente[propiedad] = campo.value;
          registrarEdicion();
        });
      });

      contenedorComponentes.append(fila);
    });
  }

  function mostrarModo() {
    const conPesos = parcial.modo === 'ponderado';
    tarjeta.querySelector('.entrada-directa').hidden = conPesos;
    tarjeta.querySelector('.entrada-ponderada').hidden = !conPesos;
    cambiarModo.textContent = conPesos ? 'Ingresar nota directa' : 'Configurar pesos';
    cambiarModo.setAttribute('aria-expanded', String(conPesos));
    if (conPesos) renderizarComponentes();
  }

  cambiarModo.addEventListener('click', () => {
    parcial.modo = parcial.modo === 'directo' ? 'ponderado' : 'directo';
    mostrarModo();
    registrarEdicion();
  });
  tarjeta.querySelector('.agregar-componente').addEventListener('click', () => {
    parcial.componentes.push(Datos.crearEvaluacion());
    renderizarComponentes();
    registrarEdicion();
    contenedorComponentes.lastElementChild.querySelector('input').focus();
  });
  mostrarModo();
  return tarjeta;
}

function actualizarParciales(resultado) {
  let registrados = 0;
  resultado.parciales.forEach((parcial, indice) => {
    const tarjeta = contenedorParciales.children[indice];
    const estadoParcial = tarjeta.querySelector('.estado-parcial');
    const error = tarjeta.querySelector('.error-parcial');
    const totalPesos = tarjeta.querySelector('.total-pesos');
    const completo = !parcial.error && parcial.pesoPendiente === 0;
    if (completo) registrados += 1;

    tarjeta.classList.toggle('registrado', completo);
    estadoParcial.textContent = parcial.error ? 'Revisa los datos' : 'Pendiente';
    if (completo) estadoParcial.textContent = `Registrado · ${formatoNota.format(parcial.aporte)}`;
    if (!parcial.error && !completo && parcial.aporte > 0) {
      estadoParcial.textContent = `Aporte a la unidad · ${formatoNota.format(parcial.aporte)}`;
    }
    error.textContent = parcial.error ?? '';
    totalPesos.textContent = Number.isFinite(parcial.totalPeso)
      ? `Peso total: ${formatoNota.format(parcial.totalPeso)} %`
      : '';
    for (const campo of tarjeta.querySelectorAll('input[inputmode="decimal"]')) {
      const esPeso = campo.dataset.valor === 'peso';
      const valor = Calculos.leerNumero(campo.value, esPeso ? 100 : 20);
      const pesoObligatorio = esPeso && campo.closest('.componente') !== null;
      campo.setAttribute('aria-invalid', String(Number.isNaN(valor) || (pesoObligatorio && valor === null)));
    }
  });
  escribir('#registro-parciales', `${registrados} de ${resultado.parciales.length} registrados`);
}

// La recomendación y la simulación usan el mismo examen, incluido un empate.
function calcularSustitutorio(curso, resultado) {
  const datos = Calculos.buscarExamenes(curso, resultado);
  if (!datos.candidatos) return datos;

  const empateAnterior = curso.sustitutorio.empate;
  const examen = Datos.elegirExamen(curso, datos.candidatos);
  if (curso.sustitutorio.empate !== empateAnterior) guardar();
  return Calculos.evaluarSustitutorio(resultado, examen, curso.sustitutorio.nota);
}

function actualizarSustitutorio(sustitutorio) {
  const { necesario, unidadesSinExamen } = sustitutorio;
  let aviso = sustitutorio.aviso ?? '';
  let sugerencia = '';
  enlaceRevisarExamenes.hidden = !unidadesSinExamen;
  if (unidadesSinExamen) {
    const nombres = formatoUnidades.format(unidadesSinExamen.map(numero => `P${numero}`));
    enlaceRevisarExamenes.dataset.unidad = unidadesSinExamen[0];
    aviso = `Completa o revisa los datos de examen en ${nombres} para comparar las notas.`;
  } else if (necesario === null) {
    aviso = 'Ya alcanzaste la nota mínima.';
  } else if (necesario > 20) {
    aviso = 'Con 20 en este sustitutorio, el promedio todavía queda por debajo de 13.5.';
  } else if (necesario !== undefined) {
    sugerencia = `Necesitas ${formatoTabla.format(necesario)} en el sustitutorio para aprobar.`;
  }
  escribir('#susti-minimo', sugerencia);
  escribir('#susti-estado', aviso);
  escribir('#susti-error', sustitutorio.errorNota ?? '');
  campoSusti.setAttribute('aria-invalid', String(Boolean(sustitutorio.errorNota)));
}

function mostrarPromedio(promedio, aprobado) {
  const texto = formatoTabla.format(promedio);
  return !aprobado && texto === formatoTabla.format(Calculos.UMBRAL) ? 'Menos de 13.50' : texto;
}

function recomendarSustitutorio(resultado, sustitutorio) {
  const desaprobado = !resultado.invalido && resultado.unidadesPendientes.length === 0 && !resultado.alcanza;
  document.querySelector('#susti-recomendacion').hidden = !desaprobado;
  if (!desaprobado) return;

  const { necesario, unidad } = sustitutorio;
  let mensaje = 'Completa los datos de los exámenes para calcular tu opción de sustitutorio.';
  if (necesario > 20) {
    mensaje = `Con 20 en el sustitutorio de P${unidad}, el promedio quedaría por debajo de 13.5.`;
  } else if (necesario !== undefined) {
    mensaje = `Sustitutorio sugerido en P${unidad}. Necesitas ${formatoTabla.format(necesario)} para aprobar.`;
  }
  escribir('#susti-sugerencia', mensaje);
}

// El cuadro final usa el resultado ordinario o la simulación si ya se puede calcular.
function actualizarResumenFinal(resultado, sustitutorio) {
  const conSustitutorio = Number.isFinite(sustitutorio.promedio);
  const completo = !resultado.invalido && resultado.unidadesPendientes.length === 0;
  const mostrar = completo && (resultado.alcanza || conSustitutorio);
  document.querySelector('#resumen-final').hidden = !mostrar;
  if (!mostrar) return;

  const estadoFinal = document.querySelector('#resumen-estado');
  const aprobado = conSustitutorio ? sustitutorio.alcanza : resultado.alcanza;
  estadoFinal.textContent = aprobado ? 'Aprobado' : 'Desaprobado';
  estadoFinal.classList.toggle('aprobado', aprobado);
  escribir('#resumen-nota-original', conSustitutorio ? 'Nota original' : 'Nota');
  for (const selector of ['#resumen-origen', '#resumen-col-susti', '#resumen-promedio-susti']) {
    document.querySelector(selector).hidden = !conSustitutorio;
  }

  const filas = resultado.parciales.map((parcial, indice) => {
    const fila = document.createElement('tr');
    const unidad = document.createElement('th');
    unidad.scope = 'row';
    unidad.textContent = `Unidad ${indice + 1} (P${indice + 1})`;
    fila.append(unidad);
    fila.insertCell().textContent = formatoTabla.format(parcial.aporte);
    if (conSustitutorio) {
      const nota = indice + 1 === sustitutorio.unidad ? sustitutorio.parcialNuevo : parcial.aporte;
      fila.insertCell().textContent = formatoTabla.format(nota);
    }
    return fila;
  });
  document.querySelector('#resumen-unidades').replaceChildren(...filas);
  escribir('#resumen-promedio-original', `${mostrarPromedio(resultado.aporte, resultado.alcanza)} (${resultado.final} redondeado)`);

  if (conSustitutorio) {
    escribir('#resumen-origen', `Resultado con el sustitutorio de la unidad ${sustitutorio.unidad} (P${sustitutorio.unidad}).`);
    escribir('#resumen-promedio-susti', `${mostrarPromedio(sustitutorio.promedio, aprobado)} (${sustitutorio.final} redondeado)`);
  }
}

function describirMetaDeUnidades(unidades) {
  if (unidades.length === 1) {
    return `Nota final mínima en la unidad ${unidades[0]} (P${unidades[0]}).`;
  }
  if (unidades.length <= 5) {
    const nombres = unidades.map(numero => `P${numero}`);
    return `Promedio mínimo entre las unidades ${formatoUnidades.format(nombres)}.`;
  }
  return `Promedio mínimo entre las ${unidades.length} unidades pendientes.`;
}

// Recalcula el resumen y anuncia el resultado cuando se edita una nota.
function actualizarResumen() {
  const curso = cursoActivo();
  const resultado = Calculos.evaluarCurso(curso);
  actualizarParciales(resultado);
  const sustitutorio = calcularSustitutorio(curso, resultado);
  actualizarSustitutorio(sustitutorio);
  recomendarSustitutorio(resultado, sustitutorio);
  actualizarResumenFinal(resultado, sustitutorio);
  let aporte = '—';
  let necesaria = '—';
  let textoAporte = 'Aporte de las notas registradas al promedio final.';
  let textoNecesaria = 'Revisa las notas y pesos de tus unidades.';
  if (!resultado.invalido) {
    const pendientes = resultado.unidadesPendientes.length;
    aporte = `${formatoNota.format(resultado.aporte)} / 20`;
    if (pendientes === 0) {
      aporte = `${mostrarPromedio(resultado.aporte, resultado.alcanza)} / 20`;
      textoAporte = `Promedio redondeado: ${formatoNota.format(resultado.final)} / 20`;
    }
    if (resultado.alcanza) {
      necesaria = 'Meta alcanzada';
      textoNecesaria = pendientes ? 'Tu aporte acumulado ya cubre la meta.' : 'Aprobaste el curso.';
    } else if (pendientes === 0) {
      necesaria = 'Meta sin alcanzar';
      textoNecesaria = `Faltaron ${formatoNota.format(Calculos.notaMinima(Calculos.UMBRAL - resultado.aporte))} puntos en el promedio final.`;
    } else {
      necesaria = `${formatoNota.format(Calculos.notaMinima(resultado.necesaria))} / 20`;
      textoNecesaria = describirMetaDeUnidades(resultado.unidadesPendientes);
      if (!resultado.posible) textoNecesaria += ' Con las notas registradas, ese objetivo queda fuera de alcance.';
    }
  }

  escribir('#aporte', aporte);
  escribir('#aporte-detalle', textoAporte);
  escribir('#necesaria', necesaria);
  escribir('#necesaria-detalle', textoNecesaria);
  escribir('#resumen-accesible', `Aporte acumulado ${aporte}. Nota necesaria ${necesaria}. ${textoNecesaria}`);
}

function registrarEdicion() {
  actualizarResumen();
  guardar();
}

// El único dato que se ingresa en el simulador es la nota del sustitutorio.
campoSusti.addEventListener('input', () => {
  cursoActivo().sustitutorio.nota = campoSusti.value;
  registrarEdicion();
});

for (const selector of ['#ir-sustitutorio', '#probar-sustitutorio']) {
  document.querySelector(selector).addEventListener('click', evento => {
    evento.preventDefault();
    campoSusti.focus();
  });
}

enlaceRevisarExamenes.addEventListener('click', evento => {
  evento.preventDefault();
  const tarjeta = contenedorParciales.children[Number(enlaceRevisarExamenes.dataset.unidad) - 1];
  if (tarjeta.querySelector('.entrada-directa').hidden) {
    tarjeta.querySelector('.componente-fijo [data-valor="nota"]').focus();
  } else {
    tarjeta.querySelector('.examen-directo').open = true;
    tarjeta.querySelector('.solo-examen input').focus();
  }
});

// Formularios para registrar cursos y guardar el perfil en el navegador.
function abrirDialogo(curso) {
  cursoEnEdicion = curso ?? null;
  escribir('#titulo-dialogo', curso ? 'Editar curso' : 'Nuevo curso');
  campoNombre.value = curso?.nombre ?? '';
  campoCodigo.value = curso?.codigo ?? '';
  campoCreditos.value = curso?.creditos ?? '';
  campoUnidades.value = curso?.cantidadUnidades ?? '';
  botonBorrar.hidden = !curso;
  escribir('#error-curso', '');
  dialogo.showModal();
  campoNombre.focus();
}

document.querySelector('#nuevo-curso').addEventListener('click', () => abrirDialogo());
document.querySelector('#primer-curso').addEventListener('click', () => abrirDialogo());
document.querySelector('#editar-curso').addEventListener('click', () => abrirDialogo(cursoActivo()));
document.querySelector('#cerrar-dialogo').addEventListener('click', () => dialogo.close());
document.querySelector('#cancelar-dialogo').addEventListener('click', () => dialogo.close());

function leerEntero(campo) {
  const texto = campo.value.trim();
  return /^\d{1,2}$/.test(texto) && Number(texto) > 0 ? Number(texto) : null;
}

document.querySelector('#formulario-curso').addEventListener('submit', evento => {
  evento.preventDefault();
  const nombre = campoNombre.value.trim();
  const codigo = campoCodigo.value.trim();
  const creditos = leerEntero(campoCreditos);
  const cantidadUnidades = leerEntero(campoUnidades);

  const camposInvalidos = [
    [!nombre, campoNombre, 'Escribe el nombre del curso.'],
    [campoCreditos.value.trim() && creditos === null, campoCreditos, 'Ingresa créditos enteros entre 1 y 99 o deja el campo vacío.'],
    [cantidadUnidades === null, campoUnidades, 'Ingresa una cantidad de unidades entre 1 y 99.'],
  ];
  const invalido = camposInvalidos.find(([hayError]) => hayError);
  if (invalido) {
    const [, campo, mensaje] = invalido;
    escribir('#error-curso', mensaje);
    campo.focus();
    return;
  }

  const cambios = { nombre, codigo, creditos, cantidadUnidades };
  if (cursoEnEdicion) {
    Object.assign(cursoEnEdicion, cambios);
    Datos.cambiarCantidadUnidades(cursoEnEdicion, cantidadUnidades);
  } else {
    estado.cursos.push(Datos.crearCurso(cambios));
  }
  dialogo.close();
  guardar();
  mostrarVista(true);
});

botonBorrar.addEventListener('click', () => {
  const curso = cursoEnEdicion;
  if (!window.confirm(`¿Eliminar «${curso.nombre}» y sus notas guardadas?`)) return;
  estado.cursos = estado.cursos.filter(elemento => elemento.id !== curso.id);
  dialogo.close();
  guardar();
  location.hash = '';
});

document.querySelector('#formulario-perfil').addEventListener('submit', evento => {
  evento.preventDefault();
  const nombre = perfilNombre.value.trim();
  const escuela = perfilEscuela.value;
  if (!nombre || !escuela) {
    escribir('#error-perfil', !nombre ? 'Escribe tu nombre y apellidos.' : 'Elige tu escuela profesional.');
    (nombre ? perfilEscuela : perfilNombre).focus();
    return;
  }

  pedirPrimerCurso = !estado.perfil && estado.cursos.length === 0;
  estado.perfil = { nombre, escuela };
  guardar();
  if (location.hash) location.hash = '';
  else mostrarVista(true);
});

document.querySelector('#salto-contenido').addEventListener('click', evento => {
  evento.preventDefault();
  document.querySelector('#contenido').focus();
});

window.addEventListener('hashchange', () => mostrarVista(true));
crearSelectorEscuelas();
// La frase del día es el punto de partida. El botón recorre la lista.
const frasesCalcomania = [
  'Susti con fe.',
  'Profe, ese medio punto tiene futuro.',
  'Hoy estudio. Mañana le rezo al redondeo.',
  'Con 13.5 se aprueba y se duerme.',
  'Plan A: estudiar. Plan B: estudiar pal susti.',
  'Mi grupo de estudio se llama «¿cuánto te falta?»',
  'Si este parcial fuera meme, ya sería viral.',
  'Un cafecito y volvemos a sumar.',
  'Modo susti: activado.',
];
let fraseActual = (new Date().getDate() - 1) % frasesCalcomania.length;
escribir('#frase-calcomania', frasesCalcomania[fraseActual]);
document.querySelector('#otra-frase').addEventListener('click', () => {
  fraseActual = (fraseActual + 1) % frasesCalcomania.length;
  escribir('#frase-calcomania', frasesCalcomania[fraseActual]);
});
mostrarVista();
guardar();
