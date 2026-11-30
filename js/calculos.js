// Matemática del planificador. Este archivo no usa el DOM ni guarda datos.
const Calculos = (() => {
  const NOTA_MAXIMA = 20;
  const TOLERANCIA = 1e-9;
  const UMBRAL = 13.5;

  function notaMinima(nota) {
    return Math.ceil((nota - TOLERANCIA) * 100) / 100;
  }

  // Los formularios aceptan hasta dos decimales, con coma o punto.
  // null representa un campo vacío. NaN representa un valor inválido.
  function leerNumero(valor, maximo = NOTA_MAXIMA) {
    const texto = String(valor ?? '').trim();
    if (texto === '') return null;
    if (!/^\d+(?:[.,]\d{0,2})?$/.test(texto)) return NaN;
    const numero = Number(texto.replace(',', '.'));
    return numero <= maximo ? numero : NaN;
  }

  // Resume el aporte conocido de una unidad y la fracción que falta calificar.
  function evaluarParcial(parcial) {
    if (parcial.modo === 'directo') {
      const nota = leerNumero(parcial.nota);
      if (Number.isNaN(nota)) return { error: 'Ingresa una nota válida de 0 a 20.' };
      return { aporte: nota ?? 0, pesoPendiente: nota === null ? 1 : 0 };
    }

    const partes = parcial.componentes.map(({ peso, nota }) => ({
      peso: leerNumero(peso, 100),
      nota: leerNumero(nota),
    }));
    const totalPeso = partes.reduce((total, parte) => total + (parte.peso ?? 0), 0);
    if (partes.some(({ peso }) => !Number.isFinite(peso))) {
      return { totalPeso, error: 'Ingresa un peso de 0 a 100 en cada evaluación.' };
    }
    if (Math.abs(totalPeso - 100) > TOLERANCIA) {
      return { totalPeso, error: 'Los pesos deben sumar 100 %.' };
    }
    if (partes.some(({ nota }) => Number.isNaN(nota))) {
      return { totalPeso, error: 'Ingresa notas válidas de 0 a 20.' };
    }

    let aporte = 0;
    let pesoPendiente = 0;
    for (const { peso, nota } of partes) {
      const proporcion = peso / 100;
      if (nota === null) pesoPendiente += proporcion;
      else aporte += nota * proporcion;
    }
    return { aporte, pesoPendiente, totalPeso };
  }

  function evaluarCurso(curso) {
    const cantidad = curso.cantidadUnidades;
    const parciales = curso.parciales.slice(0, cantidad).map(evaluarParcial);
    if (parciales.some(parcial => parcial.error)) return { parciales, invalido: true };

    let sumaConocida = 0;
    let sumaCompletas = 0;
    let sumaMaxima = 0;
    const unidadesPendientes = [];
    parciales.forEach(({ aporte, pesoPendiente }, indice) => {
      sumaConocida += aporte;
      sumaMaxima += aporte + pesoPendiente * NOTA_MAXIMA;
      if (pesoPendiente > 0) unidadesPendientes.push(indice + 1);
      else sumaCompletas += aporte;
    });

    // La meta se expresa en notas completas de unidad. Las evaluaciones que ya
    // tienen nota dentro de una unidad pendiente determinan cuánto puede alcanzar.
    const aporte = sumaConocida / cantidad;
    const alcanza = aporte + TOLERANCIA >= UMBRAL;
    const posible = sumaMaxima / cantidad + TOLERANCIA >= UMBRAL;
    const necesaria = unidadesPendientes.length > 0
      ? Math.max(0, (UMBRAL * cantidad - sumaCompletas) / unidadesPendientes.length)
      : null;
    const final = Math.round(aporte + TOLERANCIA);
    return { parciales, aporte, unidadesPendientes, alcanza, posible, necesaria, final };
  }

  // Lee el examen marcado en una unidad ponderada o los datos del modo directo.
  function leerExamen(parcialGuardado, parcialCalculado) {
    const directo = parcialGuardado.modo === 'directo';
    const datos = parcialGuardado.examenDirecto;
    const examen = directo
      ? (datos.soloExamen ? { nota: parcialGuardado.nota, peso: '100' } : datos)
      : parcialGuardado.componentes.find(evaluacion => evaluacion.id === parcialGuardado.examenId);
    if (!examen) return null;

    const anterior = leerNumero(examen.nota);
    const pesoPorcentual = leerNumero(examen.peso, 100);
    if (!Number.isFinite(anterior) || !Number.isFinite(pesoPorcentual) || pesoPorcentual === 0) return null;

    const peso = pesoPorcentual / 100;
    const parcialOriginal = parcialCalculado.aporte;
    const otrasNotas = parcialOriginal - anterior * peso;
    // Un promedio ingresado a mano puede venir redondeado a dos decimales.
    if (directo && (otrasNotas < -0.005 - TOLERANCIA || otrasNotas > (1 - peso) * 20 + 0.005 + TOLERANCIA)) {
      return null;
    }
    return { anterior, peso, parcialOriginal };
  }

  // Busca la nota de examen más baja y devuelve todas las unidades empatadas.
  function buscarExamenes(curso, resultado) {
    if (resultado.invalido || resultado.unidadesPendientes.length) {
      return { aviso: 'Completa las notas de las unidades para calcular el sustitutorio.' };
    }

    const examenes = [];
    const unidadesSinExamen = [];
    resultado.parciales.forEach((parcial, indice) => {
      const examen = leerExamen(curso.parciales[indice], parcial);
      const unidad = indice + 1;
      if (examen) examenes.push({ ...examen, unidad });
      else unidadesSinExamen.push(unidad);
    });
    if (unidadesSinExamen.length) return { unidadesSinExamen };

    const menor = Math.min(...examenes.map(examen => examen.anterior));
    return { candidatos: examenes.filter(examen => examen.anterior === menor) };
  }

  // Aplica el sustitutorio al examen elegido y conserva la mayor de las dos notas.
  function evaluarSustitutorio(resultado, examen, nota) {
    const { anterior, parcialOriginal, peso, unidad } = examen;
    const cantidad = resultado.parciales.length;
    const pesoEnCurso = peso / cantidad;
    const necesario = resultado.alcanza ? null : notaMinima(anterior + (UMBRAL - resultado.aporte) / pesoEnCurso);
    const susti = leerNumero(nota);
    const base = { necesario, anterior, parcialOriginal, unidad };
    if (susti === null) return base;
    if (Number.isNaN(susti)) return { ...base, errorNota: 'Ingresa una nota de sustitutorio de 0 a 20.' };

    const efectiva = Math.max(anterior, susti);
    const mejora = efectiva - anterior;
    const parcialNuevo = Math.min(20, parcialOriginal + mejora * peso);
    const promedio = resultado.aporte + (parcialNuevo - parcialOriginal) / cantidad;
    return {
      ...base, efectiva, parcialNuevo, promedio,
      final: Math.round(promedio + TOLERANCIA), alcanza: promedio + TOLERANCIA >= UMBRAL,
    };
  }

  return { UMBRAL, leerNumero, notaMinima, evaluarCurso, buscarExamenes, evaluarSustitutorio };
})();
