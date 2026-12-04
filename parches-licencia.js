function formatearMonedaReporte(montoBsF, tasa) {
  var montoBsFStr = 'BsF ' + parseFloat(montoBsF || 0).toFixed(2);
  if (tasa && tasa > 0) {
    var montoUSD = parseFloat(montoBsF || 0) / tasa;
    return montoBsFStr + ' <br><small style="color:#666; font-size:10px;">($' + montoUSD.toFixed(2) + ')</small>';
  }
  return montoBsFStr;
}
/* ==========================================================================
   PARCHES MAESTROS: MODIFICADORES MÚLTIPLES Y COCINA
   ========================================================================== */

// 1. Arreglar la selección múltiple en el POS (Delegación de eventos)
document.addEventListener('click', function(e) {
    var pill = e.target.closest('.mod-pill');
    if (pill && pill.closest('#cust-modificadores-container')) {
        e.preventDefault();
        e.stopPropagation();

        var tipo = pill.dataset.modTipo;
        
        if (tipo === 'multiple') {
            pill.classList.toggle('active');
        } else {
            var modId = pill.dataset.modId;
            var container = document.getElementById('cust-modificadores-container');
            container.querySelectorAll('.mod-pill[data-mod-id="' + modId + '"]').forEach(function(p) {
                p.classList.remove('active');
            });
            pill.classList.add('active');
        }
        
        if (typeof calcularPrecioCustomize === 'function') {
            calcularPrecioCustomize();
        }
    }
}, true);

// 2. Función que inyecta los modificadores a cualquier formato de impresión (Ticket o Cocina)
function inyectarModificadoresEnItems(items) {
    var itemsCopia = JSON.parse(JSON.stringify(items));
    itemsCopia.forEach(function(item) {
        if (item.options && item.options.modificadores) {
            if (!item.options.extras) item.options.extras = [];
            item.options.modificadores.forEach(function(m) {
                // Evitar duplicados
                if (item.options.extras.indexOf(m.opcion) === -1) {
                    item.options.extras.push(m.opcion);
                }
            });
        }
    });
    return itemsCopia;
}

// 3. Interceptar la impresión del Ticket de Venta
var _imprimirTicketOriginal = window.imprimirTicketTermicoV2;
window.imprimirTicketTermicoV2 = function(items, datos) {
    var itemsTraducidos = inyectarModificadoresEnItems(items);
    if (_imprimirTicketOriginal) _imprimirTicketOriginal(itemsTraducidos, datos);
};

// 4. Interceptar la Comanda de Cocina (El botón "Cocina")
var _enviarComandaOriginal = window.enviarComanda;
window.enviarComanda = function() {
    if (typeof currentCart === 'undefined' || currentCart.length === 0) {
        alert('No hay productos en el pedido');
        return;
    }
    var carritoViejo = JSON.parse(JSON.stringify(currentCart));
    currentCart = inyectarModificadoresEnItems(currentCart);
    
    if (_enviarComandaOriginal) _enviarComandaOriginal();
    
    currentCart = carritoViejo; // Restauramos
};

// 5. Interceptar la Comanda Agrupada (Botón flotante)
var _comandaAgrupadaOriginal = window.imprimirComandaAgrupada;
if (_comandaAgrupadaOriginal) {
    window.imprimirComandaAgrupada = function() {
        // Hacemos que los productos en espera tengan el formato correcto antes de imprimir
        if (appState.comandasPendientes) {
            appState.comandasPendientes.forEach(function(c) {
                c.items = inyectarModificadoresEnItems(c.items);
            });
        }
        _comandaAgrupadaOriginal();
    };
}

console.log('✅ Parches de modificadores cargados correctamente.');

// ==========================================================================
// EXPORTAR REPORTE DE VENTAS A EXCEL (CSV)
// ==========================================================================
// ==========================================================================
// EXPORTAR REPORTE DE VENTAS FILTRADO POR FECHA
// ==========================================================================
window.exportarVentasCSV = function() {
  if (!appState.salesHistory || appState.salesHistory.length === 0) {
    alert('No hay ventas registradas para exportar.');
    return;
  }

  // 1. Obtener el filtro seleccionado
  var filtroEl = document.getElementById('reporte-ventas-filtro');
  var filtro = filtroEl ? filtroEl.value : 'mes';
  
  var ahora = new Date();
  var inicio, fin;
  var tituloRango = '';

  // 2. Calcular fechas según el filtro
  if (filtro === 'hoy') {
    inicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 0, 0, 0);
    fin = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59);
    tituloRango = 'Hoy (' + ahora.toLocaleDateString('es-MX') + ')';
  } else if (filtro === 'semana') {
    var diaSemana = ahora.getDay();
    var diasDesdeLunes = diaSemana === 0 ? 6 : diaSemana - 1;
    inicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - diasDesdeLunes, 0, 0, 0);
    fin = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59);
    tituloRango = 'Esta Semana';
  } else if (filtro === 'mes') {
    inicio = new Date(ahora.getFullYear(), ahora.getMonth(), 1, 0, 0, 0);
    fin = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0, 23, 59, 59);
    tituloRango = 'Este Mes (' + ahora.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }) + ')';
  } else {
    inicio = new Date(0);
    fin = new Date(2100, 0, 1);
    tituloRango = 'Historial Completo';
  }

  // 3. Filtrar las ventas
  var ventasFiltradas = appState.salesHistory.filter(function(v) {
    var fechaVenta = new Date(v.fechaISO || v.date);
    return fechaVenta >= inicio && fechaVenta <= fin;
  });

  if (ventasFiltradas.length === 0) {
    alert('No hay ventas registradas en el período seleccionado (' + tituloRango + ').');
    return;
  }
  // (Pega esto arriba de la tabla, después de generar el HTML)
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var tasaHoy = parseFloat(config.empresa.tasaCambio) || 0;

  // 4. Generar el HTML del reporte
  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Reporte de Ventas</title>';
  h += '<style>';
  h += 'body { font-family: Arial, sans-serif; background: #fff; color: #000; padding: 20px; }';
  h += 'h1 { text-align: center; color: #d97706; margin-bottom: 5px; }';
  h += '.subtitulo { text-align: center; color: #666; font-size: 14px; margin-bottom: 20px; }';
  h += 'table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }';
  h += 'th { background: #f59e0b; color: #fff; padding: 10px; text-align: left; border: 1px solid #ddd; }';
  h += 'td { padding: 8px; border: 1px solid #ddd; }';
  h += 'tr:nth-child(even) { background: #fdf2e9; }';
  h += '.total-row { font-weight: bold; background: #fef3c7 !important; border-top: 2px solid #f59e0b; }';
  h += '.text-right { text-align: right; }';
  h += '</style></head><body>';

  h += '<h1>Reporte de Ventas</h1>';
  h += '<div class="subtitulo">Período: <strong>' + tituloRango + '</strong> | Generado: ' + new Date().toLocaleString('es-MX') + '</div>';
  
  var totalGeneral = 0;
  var utilidadGeneral = 0;

  h += '<table>';
  h += '<thead><tr>';
  h += '<th>Folio</th><th>Fecha</th><th>Cliente / Tipo</th><th>Método</th>';
  h += '<th class="text-right">Subtotal</th><th class="text-right">Total</th>';
  h += '<th class="text-right">Utilidad</th>';
  h += '</tr></thead><tbody>';

  ventasFiltradas.forEach(function(venta) {
    var total = parseFloat(venta.total || 0);
    var utilidad = parseFloat(venta.utilidad || 0);
    var subtotal = parseFloat(venta.subtotal || 0);
    
    totalGeneral += total;
    utilidadGeneral += utilidad;

    h += '<tr>';
    h += '<td>' + (venta.ticketId || '') + '</td>';
    h += '<td>' + (venta.date || '') + '</td>';
    h += '<td>' + (venta.customer || 'General') + ' (' + (venta.orderType || 'Mesa') + ')</td>';
    h += '<td>' + (venta.method || 'Efectivo') + '</td>';
    h += '<td class="text-right">' + formatearMonedaReporte(subtotal, tasaHoy) + '</td>';
    h += '<td class="text-right">$' + total.toFixed(2) + '</td>';
    h += '<td class="text-right" style="color: #10b981;">$' + utilidad.toFixed(2) + '</td>';
    h += '</tr>';
  });

  // Fila de totales
  h += '<tr class="total-row">';
  h += '<td colspan="4">TOTALES (' + ventasFiltradas.length + ' ventas)</td>';
  h += '<td class="text-right">-</td>';
  h += '<td class="text-right">$' + totalGeneral.toFixed(2) + '</td>';
  h += '<td class="text-right" style="color: #10b981;">$' + utilidadGeneral.toFixed(2) + '</td>';
  h += '</tr>';

  h += '</tbody></table>';
  h += '<br><p style="text-align: center; font-size: 11px; color: #666;">*** Generado por Café Control ***</p>';
  h += '</body></html>';

  // 5. Descargar
  var blob = new Blob([h], { type: 'text/html;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.setAttribute('href', url);
  
  var hoy = new Date().toISOString().slice(0, 10);
  var nombreArchivo = 'Reporte_' + filtro.toUpperCase() + '_' + hoy + '.html';
  link.setAttribute('download', nombreArchivo);
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  console.log('✅ Reporte exportado: ' + tituloRango);
};

// ==========================================================================
// EXPORTAR REPORTE DE MESEROS (FORMATO VISUAL HTML)
// ==========================================================================
window.exportarReporteMeseros = function() {
  // Obtenemos las ventas filtradas por la fecha que el usuario eligió en la pantalla
  var ventas = obtenerVentasDelRango().filter(function(v) { return v.meseroId; });
  
  if (ventas.length === 0) { 
    alert('No hay datos de meseros para exportar en este período.'); 
    return; 
  }

  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var tasaHoy = parseFloat(config.empresa.tasaCambio) || 0;

  var rangoTxt = 'Período Seleccionado';
  if (window.meserosFiltroRango === 'hoy') rangoTxt = 'Hoy (' + new Date().toLocaleDateString('es-MX') + ')';
  else if (window.meserosFiltroRango === 'semana') rangoTxt = 'Esta Semana';
  else if (window.meserosFiltroRango === 'mes') rangoTxt = 'Este Mes';

  // Agrupar por mesero
  var porMesero = {};
  ventas.forEach(function(v) {
    var mid = v.meseroId;
    if (!porMesero[mid]) porMesero[mid] = { nombre: v.meseroNombre, mesas: 0, ventas: 0, servicio: 0 };
    porMesero[mid].mesas++;
    porMesero[mid].ventas += parseFloat(v.total) || 0;
    porMesero[mid].servicio += parseFloat(v.servicioMonto) || 0;
  });

  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Reporte de Meseros</title>';
  h += '<style>';
  h += 'body { font-family: Arial, sans-serif; background: #fff; color: #000; padding: 20px; }';
  h += 'h1 { text-align: center; color: #f59e0b; margin-bottom: 5px; }';
  h += '.subtitulo { text-align: center; color: #666; font-size: 14px; margin-bottom: 20px; }';
  h += 'table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }';
  h += 'th { background: #f59e0b; color: #fff; padding: 12px; text-align: left; border: 1px solid #ddd; }';
  h += 'td { padding: 10px; border: 1px solid #ddd; }';
  h += 'tr:nth-child(even) { background: #fdf2e9; }';
  h += '.total-row { font-weight: bold; background: #fef3c7 !important; border-top: 2px solid #f59e0b; }';
  h += '.text-right { text-align: right; }';
  h += '</style></head><body>';

  h += '<h1>Reporte de Ventas por Mesero</h1>';
  h += '<div class="subtitulo">Período: <strong>' + rangoTxt + '</strong> | Generado: ' + new Date().toLocaleString('es-MX') + '</div>';

  var totalVentas = 0;
  var totalServicio = 0;

  h += '<table>';
  h += '<thead><tr>';
  h += '<th>Mesero</th><th class="text-right">Mesas Atendidas</th>';
  h += '<th class="text-right">Ventas Totales</th><th class="text-right">Servicio 10%</th>';
  h += '</tr></thead><tbody>';

  Object.values(porMesero).forEach(function(m) {
    totalVentas += m.ventas;
    totalServicio += m.servicio;

    h += '<tr>';
    h += '<td><strong>' + m.nombre + '</strong></td>';
    h += '<td class="text-right">' + m.mesas + '</td>';
    h += '<td class="text-right">' + formatearMonedaReporte(m.ventas, tasaHoy) + '</td>';
    h += '<td class="text-right" style="color:#f59e0b; font-weight:bold;">' + formatearMonedaReporte(m.servicio, tasaHoy) + '</td>';
    h += '</tr>';
  });

  h += '<tr class="total-row">';
  h += '<td colspan="2">TOTALES</td>';
  h += '<td class="text-right">' + formatearMonedaReporte(totalVentas, tasaHoy) + '</td>';
  h += '<td class="text-right" style="color:#f59e0b;">' + formatearMonedaReporte(totalServicio, tasaHoy) + '</td>';
  h += '</tr>';

  h += '</tbody></table>';
  h += '<br><p style="text-align: center; font-size: 11px; color: #666;">*** Generado por Café Control ***</p>';
  h += '</body></html>';

  // Descargar
  var blob = new Blob([h], { type: 'text/html;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.setAttribute('href', url);
  
  var hoy = new Date().toISOString().slice(0, 10);
  link.setAttribute('download', 'Reporte_Meseros_' + hoy + '.html');
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// ==========================================================================
// FUNCIONES DE REPORTES (VENTAS Y MESEROS) - VERSIÓN DEFINITIVA
// ==========================================================================

// 1. Función auxiliar para mostrar BsF y $ juntos
function formatearMonedaReporte(montoBsF, tasa) {
  var montoBsFStr = 'BsF ' + parseFloat(montoBsF || 0).toFixed(2);
  if (tasa && tasa > 0) {
    var montoUSD = parseFloat(montoBsF || 0) / tasa;
    return montoBsFStr + ' <br><small style="color:#666; font-size:10px;">($' + montoUSD.toFixed(2) + ')</small>';
  }
  return montoBsFStr;
}

// ==========================================================================
// EXPORTAR REPORTE DE VENTAS (CON UTILIDAD CLARA)
// ==========================================================================
window.exportarVentasCSV = function() {
  if (!appState.salesHistory || appState.salesHistory.length === 0) {
    alert('No hay ventas registradas para exportar.');
    return;
  }

  var filtroEl = document.getElementById('reporte-ventas-filtro');
  var filtro = filtroEl ? filtroEl.value : 'mes';
  
  var ahora = new Date();
  var inicio, fin;
  var tituloRango = '';

  if (filtro === 'hoy') {
    inicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 0, 0, 0);
    fin = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59);
    tituloRango = 'Hoy (' + ahora.toLocaleDateString('es-MX') + ')';
  } else if (filtro === 'semana') {
    var diaSemana = ahora.getDay();
    var diasDesdeLunes = diaSemana === 0 ? 6 : diaSemana - 1;
    inicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - diasDesdeLunes, 0, 0, 0);
    fin = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59);
    tituloRango = 'Esta Semana';
  } else if (filtro === 'mes') {
    inicio = new Date(ahora.getFullYear(), ahora.getMonth(), 1, 0, 0, 0);
    fin = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0, 23, 59, 59);
    tituloRango = 'Este Mes (' + ahora.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }) + ')';
  } else {
    inicio = new Date(0);
    fin = new Date(2100, 0, 1);
    tituloRango = 'Historial Completo';
  }

  var ventasFiltradas = appState.salesHistory.filter(function(v) {
    var fechaVenta = new Date(v.fechaISO || v.date);
    return fechaVenta >= inicio && fechaVenta <= fin;
  });

  if (ventasFiltradas.length === 0) {
    alert('No hay ventas registradas en el período seleccionado.');
    return;
  }

  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var tasaHoy = parseFloat(config.empresa ? config.empresa.tasaCambio : 0) || 0;

  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Reporte de Ventas</title>';
  h += '<style>';
  h += 'body { font-family: Arial, sans-serif; background: #fff; color: #000; padding: 20px; }';
  h += 'h1 { text-align: center; color: #d97706; margin-bottom: 5px; }';
  h += '.subtitulo { text-align: center; color: #666; font-size: 14px; margin-bottom: 20px; }';
  h += 'table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }';
  h += 'th { background: #f59e0b; color: #fff; padding: 10px; text-align: left; border: 1px solid #ddd; }';
  h += 'td { padding: 8px; border: 1px solid #ddd; }';
  h += 'tr:nth-child(even) { background: #fdf2e9; }';
  h += '.total-row { font-weight: bold; background: #fef3c7 !important; border-top: 2px solid #f59e0b; }';
  h += '.text-right { text-align: right; }';
  h += '.text-success { color: #10b981; font-weight: bold; }';
  h += '</style></head><body>';

  h += '<h1>Reporte de Ventas y Utilidad</h1>';
  h += '<div class="subtitulo">Período: <strong>' + tituloRango + '</strong> | Generado: ' + new Date().toLocaleString('es-MX') + '</div>';
  
  var totalGeneral = 0;
  var utilidadGeneral = 0;
  var costoGeneral = 0;

  h += '<table>';
  h += '<thead><tr>';
  h += '<th>Folio</th><th>Fecha</th><th>Método</th>';
  h += '<th class="text-right">Total Vendido</th>';
  h += '<th class="text-right">Costo</th>';
  h += '<th class="text-right">Ganancia</th>';
  h += '</tr></thead><tbody>';

  ventasFiltradas.forEach(function(venta) {
    var total = parseFloat(venta.total || 0);
    var costo = parseFloat(venta.costoTotal || 0);
    var utilidad = total - costo; 
    
    totalGeneral += total;
    costoGeneral += costo;
    utilidadGeneral += utilidad;

    h += '<tr>';
    h += '<td>' + (venta.ticketId || '') + '</td>';
    h += '<td>' + (venta.date || '') + '</td>';
    h += '<td>' + (venta.method || 'Efectivo') + '</td>';
    h += '<td class="text-right">' + formatearMonedaReporte(total, tasaHoy) + '</td>';
    h += '<td class="text-right" style="color: #ef4444;">' + formatearMonedaReporte(costo, tasaHoy) + '</td>';
    h += '<td class="text-right text-success">' + formatearMonedaReporte(utilidad, tasaHoy) + '</td>';
    h += '</tr>';
  });

  h += '<tr class="total-row">';
  h += '<td colspan="3">TOTALES GENERALES</td>';
  h += '<td class="text-right">' + formatearMonedaReporte(totalGeneral, tasaHoy) + '</td>';
  h += '<td class="text-right" style="color: #ef4444;">' + formatearMonedaReporte(costoGeneral, tasaHoy) + '</td>';
  h += '<td class="text-right text-success">' + formatearMonedaReporte(utilidadGeneral, tasaHoy) + '</td>';
  h += '</tr>';

  h += '</tbody></table>';
  h += '<br><p style="text-align: center; font-size: 11px; color: #666;">*** Generado por Café Control ***</p>';
  h += '</body></html>';

  var blob = new Blob([h], { type: 'text/html;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.setAttribute('href', url);
  
  var hoy = new Date().toISOString().slice(0, 10);
  link.setAttribute('download', 'Reporte_' + filtro.toUpperCase() + '_' + hoy + '.html');
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// 3. Exportar Reporte de Meseros
window.exportarReporteMeseros = function() {
  var ventas = obtenerVentasDelRango().filter(function(v) { return v.meseroId; });
  
  if (ventas.length === 0) { 
    alert('No hay datos de meseros para exportar en este período.'); 
    return; 
  }

  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var tasaHoy = parseFloat(config.empresa ? config.empresa.tasaCambio : 0) || 0;

  var rangoTxt = 'Período Seleccionado';
  if (window.meserosFiltroRango === 'hoy') rangoTxt = 'Hoy (' + new Date().toLocaleDateString('es-MX') + ')';
  else if (window.meserosFiltroRango === 'semana') rangoTxt = 'Esta Semana';
  else if (window.meserosFiltroRango === 'mes') rangoTxt = 'Este Mes';

  var porMesero = {};
  ventas.forEach(function(v) {
    var mid = v.meseroId;
    if (!porMesero[mid]) porMesero[mid] = { nombre: v.meseroNombre, mesas: 0, ventas: 0, servicio: 0 };
    porMesero[mid].mesas++;
    porMesero[mid].ventas += parseFloat(v.total) || 0;
    porMesero[mid].servicio += parseFloat(v.servicioMonto) || 0;
  });

  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Reporte de Meseros</title>';
  h += '<style>';
  h += 'body { font-family: Arial, sans-serif; background: #fff; color: #000; padding: 20px; }';
  h += 'h1 { text-align: center; color: #f59e0b; margin-bottom: 5px; }';
  h += '.subtitulo { text-align: center; color: #666; font-size: 14px; margin-bottom: 20px; }';
  h += 'table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }';
  h += 'th { background: #f59e0b; color: #fff; padding: 12px; text-align: left; border: 1px solid #ddd; }';
  h += 'td { padding: 10px; border: 1px solid #ddd; }';
  h += 'tr:nth-child(even) { background: #fdf2e9; }';
  h += '.total-row { font-weight: bold; background: #fef3c7 !important; border-top: 2px solid #f59e0b; }';
  h += '.text-right { text-align: right; }';
  h += '</style></head><body>';

  h += '<h1>Reporte de Ventas por Mesero</h1>';
  h += '<div class="subtitulo">Período: <strong>' + rangoTxt + '</strong> | Generado: ' + new Date().toLocaleString('es-MX') + '</div>';

  var totalVentas = 0;
  var totalServicio = 0;

  h += '<table>';
  h += '<thead><tr>';
  h += '<th>Mesero</th><th class="text-right">Mesas Atendidas</th>';
  h += '<th class="text-right">Ventas Totales</th><th class="text-right">Servicio 10%</th>';
  h += '</tr></thead><tbody>';

  Object.values(porMesero).forEach(function(m) {
    totalVentas += m.ventas;
    totalServicio += m.servicio;

    h += '<tr>';
    h += '<td><strong>' + m.nombre + '</strong></td>';
    h += '<td class="text-right">' + m.mesas + '</td>';
    h += '<td class="text-right">' + formatearMonedaReporte(m.ventas, tasaHoy) + '</td>';
    h += '<td class="text-right" style="color:#f59e0b; font-weight:bold;">' + formatearMonedaReporte(m.servicio, tasaHoy) + '</td>';
    h += '</tr>';
  });

  h += '<tr class="total-row">';
  h += '<td colspan="2">TOTALES</td>';
  h += '<td class="text-right">' + formatearMonedaReporte(totalVentas, tasaHoy) + '</td>';
  h += '<td class="text-right" style="color:#f59e0b;">' + formatearMonedaReporte(totalServicio, tasaHoy) + '</td>';
  h += '</tr>';

  h += '</tbody></table>';
  h += '<br><p style="text-align: center; font-size: 11px; color: #666;">*** Generado por Café Control ***</p>';
  h += '</body></html>';

  var blob = new Blob([h], { type: 'text/html;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.setAttribute('href', url);
  
  var hoy = new Date().toISOString().slice(0, 10);
  link.setAttribute('download', 'Reporte_Meseros_' + hoy + '.html');
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/* ==========================================================================
   PARCHE PERMANENTE PARA EL MÓDULO DE COMPRAS
   ========================================================================== */

// 1. Arreglar el borrado de compras
window.eliminarCompra = function(id) {
    if (!confirm('⚠️ ¿Estás seguro de que deseas eliminar esta compra?\n\nEl stock de los productos se restará automáticamente.')) return;
    
    var compra = null;
    if (appState.compras) {
        for (var i = 0; i < appState.compras.length; i++) {
            if (appState.compras[i].id === id) { compra = appState.compras[i]; break; }
        }
    }
    if (!compra) { alert('Compra no encontrada'); return; }

    // Restar el stock de los productos
    if (compra.items && compra.items.length > 0) {
        compra.items.forEach(function(item) {
            for (var j = 0; j < appState.products.length; j++) {
                if (appState.products[j].id === item.productId) {
                    appState.products[j].stock = Math.max(0, appState.products[j].stock - item.qty);
                    if (appState.products[j].stock === 0) appState.products[j].status = 'Agotado';
                    break;
                }
            }
        });
    }

    // Eliminar del historial
    appState.compras = appState.compras.filter(function(c) { return c.id !== id; });
    saveData();
    
    // Refrescar vistas
    if (typeof renderComprasTable === 'function') renderComprasTable();
    if (typeof renderInventoryTable === 'function') renderInventoryTable();
    if (typeof actualizarStatsCompras === 'function') actualizarStatsCompras();
    if (typeof renderAllViews === 'function') renderAllViews();
    
    alert('✅ Compra eliminada y stock restado correctamente.');
};

// 2. Arreglar el refresco automático del selector de productos después de guardar
document.addEventListener('click', function(e) {
    var btnGuardar = e.target.closest('#btn-guardar-compra');
    if (btnGuardar) {
        // Esperamos 1.5 segundos a que el sistema guarde la compra originalmente
        setTimeout(function() {
            // Forzar la actualización de la lista de productos en los selects
            if (typeof cargarSelectsProductos === 'function') cargarSelectsProductos();
            if (typeof renderComprasTable === 'function') renderComprasTable();
            if (typeof renderInventoryTable === 'function') renderInventoryTable();
            console.log('✅ Selects de compras actualizados automáticamente post-guardado');
        }, 1500);
    }
});

console.log('✅ Parches de compras cargados permanentemente.');

// ==========================================================================
// SISTEMA DE RESPALDO (BACKUP) Y RESTAURACIÓN
// ==========================================================================

// 1. Función para EXPORTAR (Descargar el JSON)
window.exportarRespaldo = function() {
  // Recopilamos toda la información importante del sistema
  var backupData = {
    version: '2.5',
    fechaExportacion: new Date().toISOString(),
    db: appState, // Aquí van productos, ventas, grupos, usuarios, etc.
    config: JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'),
    licencia: JSON.parse(localStorage.getItem('CAFE_CONTROL_LICENSE') || '{}'),
    tipoNegocio: localStorage.getItem('CAFE_CONTROL_TIPO_NEGOCIO')
  };

  // Convertimos a texto JSON
  var jsonStr = JSON.stringify(backupData, null, 2);
  
  // Creamos el archivo para descargar
  var blob = new Blob([jsonStr], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.href = url;
  
  // Nombre del archivo con la fecha
  var fecha = new Date().toISOString().slice(0, 10);
  link.download = 'Respaldo_CafeControl_' + fecha + '.json';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  console.log('✅ Respaldo exportado correctamente.');
  alert('✅ Respaldo descargado. Guárdalo en un lugar seguro (como tu Google Drive).');
};

// 2. Función para IMPORTAR (Restaurar desde un archivo)
window.importarRespaldo = function(event) {
  var file = event.target.files[0];
  if (!file) return;

  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var data = JSON.parse(e.target.result);
      
      if (!data.db) {
        alert('❌ El archivo no es un respaldo válido de Café Control.');
        return;
      }

      if (!confirm('⚠️ ADVERTENCIA:\n\nAl importar este respaldo, se BORRARÁN todos los datos actuales y se reemplazarán por los del archivo.\n\n¿Estás seguro de continuar?')) {
        return;
      }

      // 1. Restaurar Base de Datos (Productos, Ventas, etc.)
      appState = data.db;
      saveData();

      // 2. Restaurar Configuración
      if (data.config) {
        localStorage.setItem('CAFE_CONTROL_CONFIG', JSON.stringify(data.config));
      }

      // 3. Restaurar Licencia
      if (data.licencia) {
        localStorage.setItem('CAFE_CONTROL_LICENSE', JSON.stringify(data.licencia));
      }

      // 4. Restaurar Tipo de Negocio
      if (data.tipoNegocio) {
        localStorage.setItem('CAFE_CONTROL_TIPO_NEGOCIO', data.tipoNegocio);
      }

      alert('✅ Respaldo restaurado con éxito. El sistema se reiniciará para aplicar los cambios.');
      location.reload();

    } catch (err) {
      alert('❌ Error al leer el archivo. Asegúrate de que sea un JSON válido.');
      console.error(err);
    }
  };
  reader.readAsText(file);
};
// ==========================================================================
// GENERADOR SECRETO DE CÓDIGOS DE LICENCIA (Para el Administrador)
// ==========================================================================
document.addEventListener('DOMContentLoaded', function() {
    
    // Escuchamos cuando presionas las teclas "Shift + Ctrl + G" en la pantalla de licencias
    document.addEventListener('keydown', function(e) {
        if (e.shiftKey && e.ctrlKey && e.key === 'G') {
            e.preventDefault();
            
            // Verificamos que estemos en la pestaña de licencias (opcional pero más seguro)
            var esAdmin = window.currentUser && window.currentUser.role === 'admin';
            if (!esAdmin) return; // Solo el admin puede generar códigos

            var tipo = prompt('¿Qué tipo de licencia deseas generar?\n\n1. PRUEBA (15 días)\n2. COMPLETA (30 días)\n\nEscribe 1 o 2:');
            if (!tipo) return;

            var sufijo = (tipo === '1') ? 'P' : 'M';
            var dias = (tipo === '1') ? 15 : 30;

            // Generamos un código aleatorio de 16 caracteres
            var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            var codigoGenerado = '';
            for (var i = 0; i < 15; i++) {
                codigoGenerado += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            codigoGenerado += sufijo; // Le ponemos la P o M al final

            // Formateamos el código: XXXX-XXXX-XXXX-XXXX
            var codigoFormateado = codigoGenerado.match(/.{1,4}/g).join('-');

            // Mostramos el código generado
            alert('✅ CÓDIGO GENERADO (' + dias + ' días)\n\n' + 
                  'Código: ' + codigoFormateado + '\n\n' +
                  'Cópialo y envíaselo a tu cliente.');

            // Opcional: Lo copiamos automáticamente al portapapeles
            navigator.clipboard.writeText(codigoFormateado).then(function() {
                console.log('Código copiado al portapapeles');
            });
        }
    });
    
    console.log('✅ Generador Secreto de Licencias activado.');
});