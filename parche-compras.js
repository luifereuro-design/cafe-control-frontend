// ==========================================================================
// PARCHE LIMPIO: Ceros y botón de la basura
// ==========================================================================

document.addEventListener('DOMContentLoaded', function() {
    // Arreglar los ceros
    document.addEventListener('focusin', function(e) {
        if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'number') {
            if (e.target.value === '0' || e.target.value === '0.00') e.target.value = '';
        }
    });
    document.addEventListener('focusout', function(e) {
        if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'number') {
            if (e.target.value === '') e.target.value = '0';
        }
    });

    // Arreglar la basura
    document.addEventListener('click', function(e) {
        if (e.target.closest('.compra-item-eliminar')) {
            e.preventDefault();
            e.stopPropagation();
            var btn = e.target.closest('.compra-item-eliminar');
            var fila = btn.closest('tr');
            if (fila) {
                var idx = fila.dataset.idx;
                var filaPres = document.querySelector('tr.fila-presentacion[data-parent="' + idx + '"]');
                if (filaPres) filaPres.remove();
                fila.remove();
                if (window.compraActual && window.compraActual.items) {
                    window.compraActual.items.splice(idx, 1);
                }
                if (typeof recalcularTotalesCompra === 'function') recalcularTotalesCompra();
            }
        }
    }, true);
});
// ==========================================================================
// PARCHE MAESTRO: Reporte Diario de Ventas
// ==========================================================================
document.addEventListener('DOMContentLoaded', function() {
    
    // 1. Poner la fecha de hoy por defecto en el calendario
    setTimeout(function() {
        var inputFecha = document.getElementById('fecha-reporte-diario');
        if (inputFecha && !inputFecha.value) {
            inputFecha.value = new Date().toISOString().slice(0, 10);
        }
    }, 1000);

    // 2. Escuchar el clic en el botón "Descargar Reporte"
    setTimeout(function() {
        var btnExportar = document.getElementById('btn-exportar-ventas');
        if (btnExportar) {
            // Clonamos el botón para quitarle la función vieja rota
            var btnNuevo = btnExportar.cloneNode(true);
            btnExportar.parentNode.replaceChild(btnNuevo, btnExportar);

            btnNuevo.addEventListener('click', function(e) {
                e.preventDefault();
                
                // Obtener fecha seleccionada
                var inputFecha = document.getElementById('fecha-reporte-diario');
                var fechaFiltro = inputFecha && inputFecha.value ? inputFecha.value : new Date().toISOString().slice(0, 10);
                
                // Filtrar ventas del día
                var ventasDelDia = (appState.salesHistory || []).filter(function(v) {
                    if (v.fechaISO) return v.fechaISO.slice(0, 10) === fechaFiltro;
                    if (v.date) {
                        var partes = v.date.split(',')[0].split('/');
                        if (partes.length === 3) {
                            var f = partes[2] + '-' + partes[1].padStart(2, '0') + '-' + partes[0].padStart(2, '0');
                            return f === fechaFiltro;
                        }
                    }
                    return false;
                });

                if (ventasDelDia.length === 0) {
                    alert('No hay ventas registradas para el día ' + fechaFiltro);
                    return;
                }

                // Calcular totales
                var totalVendido = 0, totalCosto = 0, totalUtilidad = 0;
                var totalEfectivo = 0, totalTarjeta = 0, totalTransferencia = 0;

                ventasDelDia.forEach(function(v) {
                    var t = parseFloat(v.total) || 0;
                    var c = parseFloat(v.costoTotal) || 0;
                    var u = parseFloat(v.utilidad) || (t - c);
                    
                    totalVendido += t;
                    totalCosto += c;
                    totalUtilidad += u;

                    var metodo = (v.method || 'Efectivo').toLowerCase();
                    if (metodo === 'efectivo') totalEfectivo += t;
                    else if (metodo === 'tarjeta') totalTarjeta += t;
                    else if (metodo === 'transferencia') totalTransferencia += t;
                });

                // Datos empresa
                var config = {};
                try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
                var nombreEmpresa = (config.empresa || {}).nombre || 'Café Control POS';

                // Generar HTML
                var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Reporte Diario - ' + fechaFiltro + '</title>';
                html += '<style>';
                html += 'body { font-family: Arial, sans-serif; background: #fff; color: #000; padding: 20px; }';
                html += 'h1 { text-align: center; color: #d97706; margin-bottom: 5px; }';
                html += '.subtitulo { text-align: center; color: #666; font-size: 14px; margin-bottom: 20px; }';
                html += '.resumen-grid { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 20px; }';
                html += '.resumen-card { flex: 1; padding: 15px; border-radius: 8px; text-align: center; border: 1px solid #ddd; }';
                html += '.resumen-card .label { font-size: 12px; color: #666; text-transform: uppercase; }';
                html += '.resumen-card .valor { font-size: 20px; font-weight: bold; margin-top: 5px; }';
                html += 'table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }';
                html += 'th { background: #1f2937; color: #fff; padding: 10px; text-align: left; }';
                html += 'td { padding: 8px; border-bottom: 1px solid #ddd; }';
                html += 'tr:nth-child(even) { background: #f9f9f9; }';
                html += '.total-row { font-weight: bold; background: #fef3c7 !important; border-top: 2px solid #f59e0b; }';
                html += '.text-right { text-align: right; }';
                html += '.text-success { color: #10b981; font-weight: bold; }';
                html += '.text-danger { color: #ef4444; }';
                html += '</style></head><body>';
                
                html += '<h1>Reporte Diario de Ventas</h1>';
                html += '<div class="subtitulo">' + nombreEmpresa + ' | Fecha: <strong>' + fechaFiltro + '</strong> | Generado: ' + new Date().toLocaleString('es-MX') + '</div>';

                html += '<div class="resumen-grid">';
                html += '<div class="resumen-card" style="background:#f0fdf4;"><div class="label">Total Vendido</div><div class="valor" style="color:#10b981;">$' + totalVendido.toFixed(2) + '</div></div>';
                html += '<div class="resumen-card" style="background:#fef2f2;"><div class="label">Costo Total</div><div class="valor" style="color:#ef4444;">$' + totalCosto.toFixed(2) + '</div></div>';
                html += '<div class="resumen-card" style="background:#eff6ff;"><div class="label">Utilidad</div><div class="valor" style="color:#3b82f6;">$' + totalUtilidad.toFixed(2) + '</div></div>';
                html += '</div>';

                html += '<h3 style="color:#333; border-bottom: 2px solid #f59e0b; padding-bottom: 5px;">Desglose por Método de Pago</h3>';
                html += '<table style="margin-bottom: 30px; max-width: 500px;">';
                html += '<tr><th>Método</th><th class="text-right">Total</th></tr>';
                html += '<tr><td>Efectivo</td><td class="text-right text-success">$' + totalEfectivo.toFixed(2) + '</td></tr>';
                html += '<tr><td>Tarjeta</td><td class="text-right" style="color:#3b82f6;">$' + totalTarjeta.toFixed(2) + '</td></tr>';
                html += '<tr><td>Transferencia</td><td class="text-right" style="color:#8b5cf6;">$' + totalTransferencia.toFixed(2) + '</td></tr>';
                html += '</table>';

                html += '<h3 style="color:#333; border-bottom: 2px solid #f59e0b; padding-bottom: 5px;">Detalle de Tickets (' + ventasDelDia.length + ')</h3>';
                html += '<table><thead><tr><th>Folio</th><th>Hora</th><th>Método</th><th>Cajero</th><th class="text-right">Total</th><th class="text-right">Costo</th><th class="text-right">Ganancia</th></tr></thead><tbody>';
                
                ventasDelDia.forEach(function(v) {
                    var t = parseFloat(v.total) || 0;
                    var c = parseFloat(v.costoTotal) || 0;
                    var u = parseFloat(v.utilidad) || (t - c);
                    var hora = v.date ? v.date.split(',')[1] : '--';
                    
                    html += '<tr>';
                    html += '<td>' + (v.ticketId || '-') + '</td>';
                    html += '<td>' + hora + '</td>';
                    html += '<td>' + (v.method || '-') + '</td>';
                    html += '<td>' + (v.cashierName || '-') + '</td>';
                    html += '<td class="text-right">$' + t.toFixed(2) + '</td>';
                    html += '<td class="text-right text-danger">$' + c.toFixed(2) + '</td>';
                    html += '<td class="text-right text-success">$' + u.toFixed(2) + '</td>';
                    html += '</tr>';
                });

                html += '<tr class="total-row"><td colspan="4">TOTALES DEL DÍA</td><td class="text-right">$' + totalVendido.toFixed(2) + '</td><td class="text-right text-danger">$' + totalCosto.toFixed(2) + '</td><td class="text-right text-success">$' + totalUtilidad.toFixed(2) + '</td></tr>';
                html += '</tbody></table>';
                html += '<br><p style="text-align: center; font-size: 11px; color: #666;">*** Generado por ' + nombreEmpresa + ' ***</p></body></html>';

                // Descargar
                var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
                var url = URL.createObjectURL(blob);
                var a = document.createElement('a');
                a.href = url;
                a.download = 'Reporte_Ventas_' + fechaFiltro + '.html';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            });
            console.log('✅ Botón de reporte diario blindado y conectado.');
        }
    }, 2000);
});
// ==========================================================================
// PARCHE MAESTRO: Generador de Reporte de Inventario para Imprimir
// ==========================================================================
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
        var btnImprimir = document.getElementById('btn-imprimir-inventario');
        
        if (btnImprimir) {
            // Clonamos el botón por si acaso para limpiar eventos viejos
            var nuevoBtn = btnImprimir.cloneNode(true);
            btnImprimir.parentNode.replaceChild(nuevoBtn, btnImprimir);

            nuevoBtn.addEventListener('click', function(e) {
                e.preventDefault();

                // 1. Obtener datos de la empresa
                var config = {};
                try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
                var empresa = config.empresa || {};
                var nombreEmpresa = empresa.nombre || 'Café Control POS';

                // 2. Obtener los productos y calcular totales globales
                var productos = window.appState && appState.products ? appState.products : [];
                
                if (productos.length === 0) {
                    alert('No hay productos en el inventario para imprimir.');
                    return;
                }

                var totalStock = 0;
                var valorTotalInventario = 0;

                // 3. Generar el HTML del reporte
                var html = '<!DOCTYPE html><html><head><meta charset="UTF-8">';
                html += '<title>Inventario - ' + nombreEmpresa + '</title>';
                html += '<style>';
                html += 'body { font-family: Arial, sans-serif; background: #fff; color: #000; padding: 20px; }';
                html += 'h1 { text-align: center; color: #d97706; margin-bottom: 5px; }';
                html += '.subtitulo { text-align: center; color: #666; font-size: 14px; margin-bottom: 20px; }';
                html += 'table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }';
                html += 'th { background: #1f2937; color: #fff; padding: 10px; text-align: left; }';
                html += 'td { padding: 8px; border-bottom: 1px solid #ddd; }';
                html += 'tr:nth-child(even) { background: #f9f9f9; }';
                html += '.col-check { width: 40px; text-align: center; }';
                html += '.text-right { text-align: right; }';
                html += '.text-success { color: #10b981; font-weight: bold; }';
                html += '.text-danger { color: #ef4444; font-weight: bold; }';
                html += '.total-row { font-weight: bold; background: #fef3c7 !important; border-top: 2px solid #f59e0b; }';
                html += '@media print { .no-print { display: none; } body { padding: 0; } }';
                html += '</style></head><body>';
                
                html += '<div class="no-print" style="text-align: right; margin-bottom: 10px;">';
                html += '<button onclick="window.print()" style="padding: 10px 20px; background: #10b981; color: #fff; border: none; border-radius: 5px; cursor: pointer; font-weight: bold;">🖨️ Imprimir / Guardar PDF</button>';
                html += '</div>';

                html += '<h1>Reporte de Inventario Físico</h1>';
                html += '<div class="subtitulo">' + nombreEmpresa + ' | Generado: ' + new Date().toLocaleString('es-MX') + '</div>';

                html += '<table>';
                html += '<thead><tr>';
                html += '<th class="col-check">✓</th>'; // Columna para tachar a mano
                html += '<th>Producto</th>';
                html += '<th>Código</th>';
                html += '<th>Grupo</th>';
                html += '<th class="text-right">Stock (Sistema)</th>';
                html += '<th class="text-right" style="width: 100px;">Conteo Físico</th>'; // Espacio para escribir
                html += '<th class="text-right">Costo BsF</th>';
                html += '</tr></thead><tbody>';

                productos.forEach(function(p) {
                    var stock = parseFloat(p.stock) || 0;
                    var costo = parseFloat(p.cost) || 0;
                    var cantEnGrupo = '';
                    
                    // Buscar el nombre del grupo
                    if (window.appState && appState.groups) {
                        for (var i = 0; i < appState.groups.length; i++) {
                            if (appState.groups[i].id === p.groupId) {
                                cantEnGrupo = appState.groups[i].name;
                                break;
                            }
                        }
                    }

                    totalStock += stock;
                    valorTotalInventario += (stock * costo);

                    var stockStyle = stock <= 5 ? 'text-danger' : 'text-success';

                    html += '<tr>';
                    html += '<td class="col-check" style="font-size: 16px;">[  ]</td>';
                    html += '<td><strong>' + (p.name || '-') + '</strong></td>';
                    html += '<td>' + (p.code || '-') + '</td>';
                    html += '<td>' + (cantEnGrupo || '-') + '</td>';
                    html += '<td class="text-right ' + stockStyle + '">' + stock + '</td>';
                    html += '<td style="border-bottom: 1px solid #000; text-align: center;">&nbsp;</td>'; // Línea para escribir a mano
                    html += '<td class="text-right">$' + costo.toFixed(2) + '</td>';
                    html += '</tr>';
                });

                html += '<tr class="total-row">';
                html += '<td colspan="4">TOTALES GENERALES</td>';
                html += '<td class="text-right">' + totalStock + ' unds</td>';
                html += '<td></td>';
                html += '<td class="text-right">$' + valorTotalInventario.toFixed(2) + '</td>';
                html += '</tr>';

                html += '</tbody></table>';
                html += '<br><p style="text-align: center; font-size: 11px; color: #666;">*** Firmas de Responsable ***</p>';
                html += '<br><br><div style="display: flex; justify-content: space-around; margin-top: 50px;">';
                html += '<div style="border-top: 1px solid #000; width: 200px; text-align: center; padding-top: 5px; font-size: 12px;">Firma Conteo</div>';
                html += '<div style="border-top: 1px solid #000; width: 200px; text-align: center; padding-top: 5px; font-size: 12px;">Firma Administrador</div>';
                html += '</div>';

                html += '</body></html>';

                // 4. Abrir el reporte en una nueva ventana (para que se pueda imprimir directo)
                var ventana = window.open('', 'ReporteInventario', 'width=900,height=700');
                if (!ventana) {
                    alert('Permite ventanas emergentes para ver el reporte.');
                    return;
                }
                ventana.document.write(html);
                ventana.document.close();
            });
            
            console.log('✅ Botón de Imprimir Inventario conectado.');
        }
    }, 2500); // Esperamos 2.5s a que cargue todo
});
// ==========================================================================
// HERRAMIENTA DE DESARROLLADOR: Resetear Licencia con "Shift + Ctrl + L"
// ==========================================================================
document.addEventListener('keydown', function(e) {
    // Shift + Ctrl + L
    if (e.shiftKey && e.ctrlKey && e.key === 'L') {
        e.preventDefault();
        
        if (!window.currentUser || window.currentUser.role !== 'admin') {
            alert('Solo el administrador puede resetear la licencia.');
            return;
        }

        if (confirm('⚠️ ¿Borrar la licencia actual para probar desde cero?\n\nEl sistema se bloqueará y pedirá un nuevo código.')) {
            localStorage.removeItem('CAFE_CONTROL_LICENSE');
            location.reload();
        }
    }
});
// ==========================================================================
// HERRAMIENTA DE DESARROLLADOR: Resetear Licencia con "Shift + Ctrl + L"
// ==========================================================================
document.addEventListener('keydown', function(e) {
    // Shift + Ctrl + L
    if (e.shiftKey && e.ctrlKey && e.key === 'L') {
        e.preventDefault();
        
        if (!window.currentUser || window.currentUser.role !== 'admin') {
            alert('Solo el administrador puede resetear la licencia.');
            return;
        }

        if (confirm('⚠️ ¿Borrar la licencia actual para probar desde cero?\n\nEl sistema se bloqueará y pedirá un nuevo código.')) {
            localStorage.removeItem('CAFE_CONTROL_LICENSE');
            location.reload();
        }
    }
});