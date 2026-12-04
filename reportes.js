/* ==========================================================================
   REPORTES.JS - Módulo de Reportes de Café Control
   ========================================================================== */

(function() {
  'use strict';

  var datosReporteActual = [];

  // ABRIR MODAL
  window.abrirReporteMeseros = function() {
    cargarMeserosEnSelect();
    
    var hoy = new Date();
    var primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    var ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
    
    document.getElementById('reporte-desde').value = formatearFechaInput(primerDia);
    document.getElementById('reporte-hasta').value = formatearFechaInput(ultimoDia);
    
    document.getElementById('reporte-contenido').innerHTML = 
      '<p style="text-align:center; color:#9ca3af; padding:30px;">' +
      '<i class="fa-solid fa-chart-bar" style="font-size:3rem; margin-bottom:15px; display:block;"></i>' +
      'Seleccioná los filtros y hacé clic en "Generar Reporte"</p>';
    
    document.getElementById('btn-exportar-reporte').style.display = 'none';
    document.getElementById('btn-imprimir-reporte').style.display = 'none';
    
    openModal('modal-reporte-meseros');
    
    setTimeout(function() {
      generarReporteMeseros();
    }, 300);
  };

  // CARGAR MESEROS
  function cargarMeserosEnSelect() {
    var select = document.getElementById('reporte-mesero');
    if (!select) return;
    
    var meseros = {};
    (appState.salesHistory || []).forEach(function(v) {
      if (v.meseroNombre) meseros[v.meseroNombre] = true;
    });
    
    (appState.users || []).forEach(function(u) {
      if (u.name) meseros[u.name] = true;
    });
    
    var html = '<option value="todos">Todos los meseros</option>';
    Object.keys(meseros).sort().forEach(function(m) {
      html += '<option value="' + m + '">' + m + '</option>';
    });
    
    select.innerHTML = html;
  }

  // GENERAR REPORTE
  window.generarReporteMeseros = function() {
    var desde = document.getElementById('reporte-desde').value;
    var hasta = document.getElementById('reporte-hasta').value;
    var meseroFiltro = document.getElementById('reporte-mesero').value;
    
    if (!desde || !hasta) {
      alert('Seleccioná las fechas');
      return;
    }
    
    var fechaDesde = new Date(desde + 'T00:00:00').getTime();
    var fechaHasta = new Date(hasta + 'T23:59:59').getTime();
    
    var ventas = (appState.salesHistory || []).filter(function(v) {
      var fechaVenta = null;
      if (v.fechaISO) {
        fechaVenta = new Date(v.fechaISO).getTime();
      } else if (v.date) {
        fechaVenta = parsearFechaVieja(v.date);
      }
      
      if (!fechaVenta) return false;
      if (fechaVenta < fechaDesde || fechaVenta > fechaHasta) return false;
      if (meseroFiltro !== 'todos' && v.meseroNombre !== meseroFiltro) return false;
      
      return true;
    });
    
    if (ventas.length === 0) {
      document.getElementById('reporte-contenido').innerHTML = 
        '<p style="text-align:center; color:#9ca3af; padding:30px;">' +
        '<i class="fa-solid fa-inbox" style="font-size:3rem; margin-bottom:15px; display:block;"></i>' +
        'No hay ventas en el período seleccionado</p>';
      document.getElementById('btn-exportar-reporte').style.display = 'none';
      document.getElementById('btn-imprimir-reporte').style.display = 'none';
      return;
    }
    
    var porMesero = {};
    var totales = {
      tickets: 0,
      ingreso: 0,
      ingresoUSD: 0,
      costo: 0,
      costoUSD: 0,
      utilidad: 0,
      utilidadUSD: 0
    };
    
    ventas.forEach(function(v) {
      var mesero = v.meseroNombre || 'Venta Directa (sin mesero)';
      
      if (!porMesero[mesero]) {
        porMesero[mesero] = {
          nombre: mesero,
          tickets: 0,
          ingreso: 0,
          ingresoUSD: 0,
          costo: 0,
          costoUSD: 0,
          utilidad: 0,
          utilidadUSD: 0,
          metodos: { Efectivo: 0, Tarjeta: 0, Transferencia: 0 }
        };
      }
      
      var m = porMesero[mesero];
      var tasaDia = parseFloat(v.tasaDia) || getTasaActual();
      
      m.tickets += 1;
      m.ingreso += parseFloat(v.total) || 0;
      m.ingresoUSD += parseFloat(v.totalUSD) || (tasaDia > 0 ? (v.total / tasaDia) : 0);
      m.costo += parseFloat(v.costoTotal) || 0;
      m.costoUSD += parseFloat(v.costoTotalUSD) || (tasaDia > 0 ? ((v.costoTotal || 0) / tasaDia) : 0);
      m.utilidad += parseFloat(v.utilidad) || 0;
      m.utilidadUSD += parseFloat(v.utilidadUSD) || (tasaDia > 0 ? ((v.utilidad || 0) / tasaDia) : 0);
      
      if (m.metodos[v.method] !== undefined) {
        m.metodos[v.method] += parseFloat(v.total) || 0;
      }
      
      totales.tickets += 1;
      totales.ingreso += parseFloat(v.total) || 0;
      totales.ingresoUSD += parseFloat(v.totalUSD) || (tasaDia > 0 ? (v.total / tasaDia) : 0);
      totales.costo += parseFloat(v.costoTotal) || 0;
      totales.costoUSD += parseFloat(v.costoTotalUSD) || (tasaDia > 0 ? ((v.costoTotal || 0) / tasaDia) : 0);
      totales.utilidad += parseFloat(v.utilidad) || 0;
      totales.utilidadUSD += parseFloat(v.utilidadUSD) || (tasaDia > 0 ? ((v.utilidad || 0) / tasaDia) : 0);
    });
    
    var meserosOrdenados = Object.keys(porMesero).map(function(k) {
      return porMesero[k];
    }).sort(function(a, b) {
      return b.utilidad - a.utilidad;
    });
    
    datosReporteActual = meserosOrdenados;
    
    renderizarReporte(meserosOrdenados, totales, desde, hasta, ventas.length);
    
    document.getElementById('btn-exportar-reporte').style.display = 'inline-block';
    document.getElementById('btn-imprimir-reporte').style.display = 'inline-block';
  };

  // PARSEAR FECHAS VIEJAS
  function parsearFechaVieja(fechaStr) {
    try {
      var partes = fechaStr.match(/(\d+)\/(\d+)\/(\d+),\s+(\d+):(\d+):(\d+)\s+(a\.m\.|p\.m\.)/i);
      if (!partes) return null;
      
      var dia = parseInt(partes[1]);
      var mes = parseInt(partes[2]) - 1;
      var anio = parseInt(partes[3]);
      var hora = parseInt(partes[4]);
      var min = parseInt(partes[5]);
      var seg = parseInt(partes[6]);
      var ampm = partes[7].toLowerCase();
      
      if (ampm.indexOf('p') !== -1 && hora < 12) hora += 12;
      if (ampm.indexOf('a') !== -1 && hora === 12) hora = 0;
      
      return new Date(anio, mes, dia, hora, min, seg).getTime();
    } catch (e) {
      return null;
    }
  }

  function getTasaActual() {
    var config = {};
    try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
    return parseFloat((config.empresa || {}).tasaCambio) || 0;
  }

  // RENDERIZAR
  function renderizarReporte(meseros, totales, desde, hasta, cantidadVentas) {
    var html = '';
    
    html += '<div style="background:linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius:12px; padding:20px; margin-bottom:20px; color:white;">';
    html += '<h2 style="margin:0 0 8px 0; font-size:1.3rem;">📊 Reporte de Ventas por Mesero</h2>';
    html += '<p style="margin:0; opacity:0.9; font-size:0.9rem;">Período: ' + formatearFecha(desde) + ' al ' + formatearFecha(hasta) + '</p>';
    html += '<p style="margin:5px 0 0 0; opacity:0.9; font-size:0.9rem;">Total: ' + cantidadVentas + ' tickets · ' + meseros.length + ' meseros</p>';
    html += '</div>';
    
    html += '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:12px; margin-bottom:20px;">';
    html += tarjeta('💰 Ingreso Total', totales.ingreso, totales.ingresoUSD, '#10b981', 'rgba(16,185,129,0.15)', 'rgba(16,185,129,0.3)');
    html += tarjeta('📦 Costo Total', totales.costo, totales.costoUSD, '#f59e0b', 'rgba(245,158,11,0.15)', 'rgba(245,158,11,0.3)');
    html += tarjeta('✨ Utilidad Total', totales.utilidad, totales.utilidadUSD, '#10b981', 'rgba(16,185,129,0.15)', 'rgba(16,185,129,0.3)');
    var margenTotal = totales.ingreso > 0 ? ((totales.utilidad / totales.ingreso) * 100) : 0;
    html += '<div style="background:rgba(139,92,246,0.15); border:1px solid rgba(139,92,246,0.3); border-radius:10px; padding:15px;">';
    html += '<div style="color:#9ca3af; font-size:0.75rem; text-transform:uppercase;">📈 Margen</div>';
    html += '<div style="color:#8b5cf6; font-size:1.4rem; font-weight:bold; margin-top:5px;">' + margenTotal.toFixed(2) + '%</div>';
    html += '</div>';
    html += '</div>';
    
    html += '<h3 style="color:#f59e0b; margin-bottom:15px;">🏆 Ranking por Mesero</h3>';
    html += '<div style="background:rgba(0,0,0,0.2); border-radius:10px; padding:15px; margin-bottom:20px;">';
    
    meseros.forEach(function(m, index) {
      var medalla = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '#' + (index + 1);
      var margen = m.ingreso > 0 ? ((m.utilidad / m.ingreso) * 100) : 0;
      var ticketProm = m.tickets > 0 ? (m.ingreso / m.tickets) : 0;
      var ticketPromUSD = m.tickets > 0 ? (m.ingresoUSD / m.tickets) : 0;
      
      html += '<div style="background:rgba(255,255,255,0.05); border-left:4px solid ' + (index === 0 ? '#f59e0b' : '#667eea') + '; border-radius:8px; padding:15px; margin-bottom:12px;">';
      
      html += '<div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; flex-wrap:wrap; gap:8px;">';
      html += '<div style="display:flex; align-items:center; gap:10px;">';
      html += '<span style="font-size:1.5rem;">' + medalla + '</span>';
      html += '<div>';
      html += '<div style="color:#fff; font-weight:bold; font-size:1.05rem;">' + m.nombre + '</div>';
      html += '<div style="color:#9ca3af; font-size:0.8rem;">' + m.tickets + ' tickets procesados</div>';
      html += '</div>';
      html += '</div>';
      html += '<div style="text-align:right;">';
      html += '<div style="color:#10b981; font-weight:bold; font-size:1.1rem;">BsF ' + fmt(m.utilidad) + '</div>';
      html += '<div style="color:#9ca3af; font-size:0.8rem;">Utilidad ($' + fmt(m.utilidadUSD) + ')</div>';
      html += '</div>';
      html += '</div>';
      
      html += '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:10px; font-size:0.85rem;">';
      html += detalle('Ingreso', 'BsF ' + fmt(m.ingreso), '$' + fmt(m.ingresoUSD));
      html += detalle('Costo', 'BsF ' + fmt(m.costo), '$' + fmt(m.costoUSD));
      html += detalle('Ticket Prom.', 'BsF ' + fmt(ticketProm), '$' + fmt(ticketPromUSD));
      html += detalle('Margen', margen.toFixed(2) + '%', '');
      html += '</div>';
      
      html += '</div>';
    });
    
    html += '</div>';
    
    html += '<h3 style="color:#f59e0b; margin-bottom:15px;">💳 Ventas por Método de Pago</h3>';
    var tEfectivo = 0, tTarjeta = 0, tTransfer = 0;
    meseros.forEach(function(m) {
      tEfectivo += m.metodos.Efectivo || 0;
      tTarjeta += m.metodos.Tarjeta || 0;
      tTransfer += m.metodos.Transferencia || 0;
    });
    var tMetodos = tEfectivo + tTarjeta + tTransfer;
    
    html += '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:12px;">';
    html += metodo('💵 Efectivo', tEfectivo, tMetodos, '#10b981');
    html += metodo('💳 Tarjeta', tTarjeta, tMetodos, '#3b82f6');
    html += metodo('📱 Transferencia', tTransfer, tMetodos, '#8b5cf6');
    html += '</div>';
    
    document.getElementById('reporte-contenido').innerHTML = html;
  }

  function tarjeta(titulo, montoBsF, montoUSD, color, bg, border) {
    return '<div style="background:' + bg + '; border:1px solid ' + border + '; border-radius:10px; padding:15px;">' +
      '<div style="color:#9ca3af; font-size:0.75rem; text-transform:uppercase;">' + titulo + '</div>' +
      '<div style="color:' + color + '; font-size:1.4rem; font-weight:bold; margin-top:5px;">BsF ' + fmt(montoBsF) + '</div>' +
      '<div style="color:#9ca3af; font-size:0.85rem; margin-top:3px;">$' + fmt(montoUSD) + '</div>' +
      '</div>';
  }

  function detalle(label, valBsF, valUSD) {
    var h = '<div style="background:rgba(0,0,0,0.2); border-radius:6px; padding:8px 10px;">';
    h += '<div style="color:#9ca3af; font-size:0.7rem; text-transform:uppercase;">' + label + '</div>';
    h += '<div style="color:#fff; font-weight:600; margin-top:3px;">' + valBsF + '</div>';
    if (valUSD) h += '<div style="color:#9ca3af; font-size:0.75rem;">' + valUSD + '</div>';
    h += '</div>';
    return h;
  }

  function metodo(titulo, monto, total, color) {
    var pct = total > 0 ? ((monto / total) * 100) : 0;
    var h = '<div style="background:rgba(0,0,0,0.2); border-radius:10px; padding:15px;">';
    h += '<div style="display:flex; justify-content:space-between; margin-bottom:8px;">';
    h += '<span style="color:' + color + '; font-weight:600;">' + titulo + '</span>';
    h += '<span style="color:#9ca3af; font-size:0.85rem;">' + pct.toFixed(1) + '%</span>';
    h += '</div>';
    h += '<div style="color:#fff; font-size:1.2rem; font-weight:bold;">BsF ' + fmt(monto) + '</div>';
    h += '<div style="background:rgba(255,255,255,0.1); height:6px; border-radius:3px; margin-top:8px; overflow:hidden;">';
    h += '<div style="background:' + color + '; height:100%; width:' + pct + '%;"></div>';
    h += '</div></div>';
    return h;
  }

  function fmt(n) {
    var num = parseFloat(n) || 0;
    return num.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatearFecha(fechaISO) {
    var partes = fechaISO.split('-');
    if (partes.length !== 3) return fechaISO;
    return partes[2] + '/' + partes[1] + '/' + partes[0];
  }

  function formatearFechaInput(fecha) {
    var y = fecha.getFullYear();
    var m = String(fecha.getMonth() + 1).padStart(2, '0');
    var d = String(fecha.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  // LIMPIAR
  window.limpiarFiltrosReporte = function() {
    document.getElementById('reporte-mesero').value = 'todos';
    var hoy = new Date();
    var primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    var ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
    document.getElementById('reporte-desde').value = formatearFechaInput(primerDia);
    document.getElementById('reporte-hasta').value = formatearFechaInput(ultimoDia);
    generarReporteMeseros();
  };

  // EXPORTAR EXCEL
  window.exportarReporteMeseros = function() {
    if (!datosReporteActual || datosReporteActual.length === 0) {
      alert('Primero generá el reporte');
      return;
    }
    
    if (typeof XLSX === 'undefined') {
      alert('La librería XLSX no está cargada');
      return;
    }
    
    var desde = document.getElementById('reporte-desde').value;
    var hasta = document.getElementById('reporte-hasta').value;
    
    var datos = [];
    datos.push(['REPORTE DE VENTAS POR MESERO']);
    datos.push(['Período:', desde + ' al ' + hasta]);
    datos.push(['Generado:', new Date().toLocaleString('es-VE')]);
    datos.push([]);
    datos.push(['Mesero', 'Tickets', 'Ingreso BsF', 'Ingreso USD', 'Costo BsF', 'Costo USD', 'Utilidad BsF', 'Utilidad USD', 'Margen %', 'Ticket Prom BsF']);
    
    var tT=0, tI=0, tIU=0, tC=0, tCU=0, tU=0, tUU=0;
    
    datosReporteActual.forEach(function(m) {
      var margen = m.ingreso > 0 ? ((m.utilidad / m.ingreso) * 100) : 0;
      var tProm = m.tickets > 0 ? (m.ingreso / m.tickets) : 0;
      
      datos.push([
        m.nombre, m.tickets,
        parseFloat(m.ingreso.toFixed(2)), parseFloat(m.ingresoUSD.toFixed(2)),
        parseFloat(m.costo.toFixed(2)), parseFloat(m.costoUSD.toFixed(2)),
        parseFloat(m.utilidad.toFixed(2)), parseFloat(m.utilidadUSD.toFixed(2)),
        parseFloat(margen.toFixed(2)), parseFloat(tProm.toFixed(2))
      ]);
      
      tT += m.tickets; tI += m.ingreso; tIU += m.ingresoUSD;
      tC += m.costo; tCU += m.costoUSD; tU += m.utilidad; tUU += m.utilidadUSD;
    });
    
    datos.push([]);
    datos.push([
      'TOTALES', tT,
      parseFloat(tI.toFixed(2)), parseFloat(tIU.toFixed(2)),
      parseFloat(tC.toFixed(2)), parseFloat(tCU.toFixed(2)),
      parseFloat(tU.toFixed(2)), parseFloat(tUU.toFixed(2)),
      tI > 0 ? parseFloat(((tU / tI) * 100).toFixed(2)) : 0,
      tT > 0 ? parseFloat((tI / tT).toFixed(2)) : 0
    ]);
    
    var wb = XLSX.utils.book_new();
    var ws = XLSX.utils.aoa_to_sheet(datos);
    ws['!cols'] = [{wch:25},{wch:10},{wch:15},{wch:15},{wch:15},{wch:15},{wch:15},{wch:15},{wch:12},{wch:18}];
    XLSX.utils.book_append_sheet(wb, ws, 'Reporte Meseros');
    XLSX.writeFile(wb, 'Reporte_Meseros_' + desde + '_a_' + hasta + '.xlsx');
    console.log('✅ Reporte exportado');
  };

  // IMPRIMIR
  window.imprimirReporteMeseros = function() {
    if (!datosReporteActual || datosReporteActual.length === 0) {
      alert('Primero generá el reporte');
      return;
    }
    
    var desde = document.getElementById('reporte-desde').value;
    var hasta = document.getElementById('reporte-hasta').value;
    var ventana = window.open('', 'ReporteMeseros', 'width=900,height=700');
    if (!ventana) { alert('Permití las ventanas emergentes'); return; }
    
    var h = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Reporte de Meseros</title>';
    h += '<style>body{font-family:Arial,sans-serif;padding:20px;}h1{text-align:center;color:#2c3e50;}table{width:100%;border-collapse:collapse;margin-top:20px;}th,td{border:1px solid #ddd;padding:8px;text-align:left;}th{background:#667eea;color:white;}.total{font-weight:bold;background:#f0f0f0;}</style>';
    h += '</head><body>';
    h += '<h1>Reporte de Ventas por Mesero</h1>';
    h += '<p style="text-align:center;">Período: ' + formatearFecha(desde) + ' al ' + formatearFecha(hasta) + '</p>';
    h += '<table><thead><tr><th>Mesero</th><th>Tickets</th><th>Ingreso BsF</th><th>Ingreso USD</th><th>Costo BsF</th><th>Utilidad BsF</th><th>Utilidad USD</th><th>Margen</th></tr></thead><tbody>';
    
    var tT=0, tI=0, tIU=0, tC=0, tU=0, tUU=0;
    datosReporteActual.forEach(function(m) {
      var margen = m.ingreso > 0 ? ((m.utilidad / m.ingreso) * 100) : 0;
      h += '<tr><td>' + m.nombre + '</td><td>' + m.tickets + '</td><td>' + fmt(m.ingreso) + '</td><td>$' + fmt(m.ingresoUSD) + '</td><td>' + fmt(m.costo) + '</td><td>' + fmt(m.utilidad) + '</td><td>$' + fmt(m.utilidadUSD) + '</td><td>' + margen.toFixed(2) + '%</td></tr>';
      tT+=m.tickets; tI+=m.ingreso; tIU+=m.ingresoUSD; tC+=m.costo; tU+=m.utilidad; tUU+=m.utilidadUSD;
    });
    
    h += '<tr class="total"><td>TOTALES</td><td>' + tT + '</td><td>' + fmt(tI) + '</td><td>$' + fmt(tIU) + '</td><td>' + fmt(tC) + '</td><td>' + fmt(tU) + '</td><td>$' + fmt(tUU) + '</td><td>' + (tI > 0 ? ((tU/tI)*100).toFixed(2) : 0) + '%</td></tr>';
    h += '</tbody></table>';
    h += '<p style="text-align:center; margin-top:30px; color:#666; font-size:12px;">Generado: ' + new Date().toLocaleString('es-VE') + '</p>';
    h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
    h += '</body></html>';
    
    ventana.document.write(h);
    ventana.document.close();
  };

  console.log('✅ Módulo de reportes cargado');

})();