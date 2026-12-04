/* ==========================================================================
   PARCHES CAFÉ CONTROL - Correcciones de bugs
   ==========================================================================
   Este archivo corrige bugs sin modificar app.js.
   Se carga DESPUÉS de app.js en index.html.
   ========================================================================== */

console.log('🔧 Cargando parches de Café Control...');

// ==========================================================================
// ✅ PARCHE #5: La tasa de cambio se borra al refrescar
// ==========================================================================
(function() {
  var _cargarEmpresaOrig = window.cargarEmpresa;
  
  window.cargarEmpresa = function() {
    if (_cargarEmpresaOrig) _cargarEmpresaOrig();
    
    try {
      var config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}');
      var e = config.empresa || {};
      
      var tasaEl = document.getElementById('tasa-cambio-dia');
      if (tasaEl && e.tasaCambio !== undefined) {
        tasaEl.value = e.tasaCambio || '';
      }
      
      var checkDivisa = document.getElementById('modo-divisa-activo');
      if (checkDivisa) {
        checkDivisa.checked = e.modoDivisaActivo || false;
      }
      
      console.log('✅ PARCHES #5: Tasa cargada correctamente:', e.tasaCambio || '(vacía)');
    } catch (err) {
      console.error('Error en parche #5:', err);
    }
  };
  
  console.log('✅ PARCHES #5: Tasa se mantiene al refrescar');
})();

// ==========================================================================
// ✅ PARCHE #14: No funciona crear mesas
// ==========================================================================
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
      window.crearMesasPorCantidad = function() {
        console.log('🔧 PARCHES #14: Ejecutando crearMesasPorCantidad...');
        
        try {
          var cantidadEl = document.getElementById('cantidad-mesas');
          var prefijoEl = document.getElementById('prefijo-mesas');
          var inicioEl = document.getElementById('numero-inicial');
          var eliminarEl = document.getElementById('mesas-eliminar-existentes');
          
          if (!cantidadEl) {
            console.error('❌ No se encuentra el campo cantidad-mesas');
            alert('Error: no se encuentra el campo de cantidad. Recargá la página.');
            return;
          }
          
          var cantidad = parseInt(cantidadEl.value) || 0;
          var prefijo = (prefijoEl ? prefijoEl.value.trim() : '') || 'Mesa';
          var inicio = parseInt(inicioEl ? inicioEl.value : 1) || 1;
          var eliminarExistentes = eliminarEl ? eliminarEl.checked : false;
          
          console.log('📊 Datos:', { cantidad, prefijo, inicio, eliminarExistentes });
          
          if (cantidad < 1 || cantidad > 100) {
            alert('La cantidad debe estar entre 1 y 100');
            return;
          }
          
          if (!appState.mesas) {
            appState.mesas = [];
          }
          
          if (eliminarExistentes) {
            if (!confirm('⚠️ Se eliminarán todas las mesas existentes.\n\n¿Continuar?')) {
              return;
            }
            appState.mesas = [];
          }
          
          var baseId = Date.now();
          var creadas = 0;
          
          for (var i = 0; i < cantidad; i++) {
            var numero = inicio + i;
            var nombre = prefijo + ' ' + numero;
            
            var existe = false;
            for (var j = 0; j < appState.mesas.length; j++) {
              if (appState.mesas[j].nombre === nombre) {
                existe = true;
                break;
              }
            }
            
            if (!existe) {
              appState.mesas.push({
                id: 'mesa_' + (baseId + i),
                nombre: nombre,
                numero: numero,
                estado: 'libre',
                orden: [],
                cliente: '',
                mesero: '',
                notas: '',
                fechaApertura: null,
                total: 0
              });
              creadas++;
            }
          }
          
          saveData();
          
          if (typeof cerrarModal === 'function') {
            cerrarModal('modal-agregar-mesas');
          }
          
          if (typeof actualizarVistaMesas === 'function') {
            actualizarVistaMesas();
          }
          if (typeof actualizarMenuMesas === 'function') {
            actualizarMenuMesas();
          }
          
          alert('✅ Se crearon ' + creadas + ' mesas correctamente');
          console.log('✅ PARCHES #14: ' + creadas + ' mesas creadas');
          
        } catch (err) {
          console.error('❌ Error en parche #14:', err);
          alert('Error al crear mesas: ' + err.message);
        }
      };
      
      console.log('✅ PARCHES #14: Crear mesas arreglado');
    }, 3000);
  });
})();

// ==========================================================================
// ✅ PARCHE #13: Multiplicador de tasa vs cálculo
// ==========================================================================
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
      window.getTasaCambio = function() {
        try {
          var config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}');
          var empresa = config.empresa || {};
          
          var tasa = parseFloat(empresa.tasaCambio) || 0;
          var activo = !!empresa.modoDivisaActivo;
          
          if (tasa > 0 && (tasa < 0.01 || tasa > 100000)) {
            console.warn('⚠️ Tasa fuera de rango:', tasa);
          }
          
          return {
            tasa: tasa,
            activo: activo
          };
        } catch (e) {
          return { tasa: 0, activo: false };
        }
      };
      
      console.log('✅ PARCHES #13: getTasaCambio validado');
    }, 3000);
  });
})();

// ==========================================================================
// ✅ PARCHE #9 v3: Las ventas no se reflejan en la caja
// ==========================================================================
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
      window.calcularVentasTurno = function() {
  var resultado = { efectivo: 0, tarjeta: 0, transferencia: 0, total: 0, cantidad: 0 };
  try {
    var turnoActivo = null;
    if (appState.turnos && Array.isArray(appState.turnos)) {
      for (var i = 0; i < appState.turnos.length; i++) {
        if (appState.turnos[i].estado === 'abierto') { turnoActivo = appState.turnos[i]; break; }
      }
    }
    if (!turnoActivo) return resultado;
    if (!appState.salesHistory || !Array.isArray(appState.salesHistory)) return resultado;

    var fechaApertura = new Date(turnoActivo.fechaApertura).getTime();
    if (isNaN(fechaApertura)) return resultado;

    appState.salesHistory.forEach(function(venta) {
      var total = parseFloat(venta.total) || 0;
      if (total <= 0) return;

      var fechaVenta = venta.fechaISO
        ? new Date(venta.fechaISO).getTime()
        : new Date(venta.date).getTime();
      if (isNaN(fechaVenta)) return;
      if (fechaVenta < fechaApertura) return;
      if (venta.cashierName && turnoActivo.cajero && venta.cashierName !== turnoActivo.cajero) return;

      resultado.total += total;
      resultado.cantidad++;
      var m = (venta.method || 'Efectivo').toLowerCase().trim();
      if (m === 'efectivo') resultado.efectivo += total;
      else if (m === 'tarjeta') resultado.tarjeta += total;
      else if (m === 'transferencia') resultado.transferencia += total;
      else resultado.efectivo += total;
    });
  } catch (err) { console.error('Error calcularVentasTurno:', err); }
  return resultado;
};
      
      if (typeof actualizarUICaja === 'function') {
        actualizarUICaja();
      }
      
      console.log('✅ PARCHES #9 v3: Ventas en caja arreglado');
    }, 3000);
  });
})();

// ==========================================================================
// ✅ PARCHE #10 v4: Reparar botón Caja + actualización automática
// ==========================================================================
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
      var btnViejo = document.querySelector('.nav-btn[data-tab="caja"]');
      
      if (btnViejo) {
        var tabName = btnViejo.dataset.tab;
        
        btnViejo.addEventListener('click', function(e) {
          console.log('🔧 PARCHES #10 v4: Click en Caja detectado');
          
          document.querySelectorAll('.nav-btn').forEach(function(b) {
            b.classList.remove('active');
          });
          document.querySelectorAll('.tab-pane').forEach(function(p) {
            p.classList.remove('active');
          });
          
          btnViejo.classList.add('active');
          var pane = document.getElementById('tab-' + tabName);
          if (pane) pane.classList.add('active');
          
          if (typeof verificarEstadoCaja === 'function') {
            verificarEstadoCaja();
          }
          if (typeof actualizarUICaja === 'function') {
            actualizarUICaja();
          }
          
          if (typeof renderAllViews === 'function') {
            renderAllViews();
          }
        });
        
        console.log('✅ PARCHES #10 v4: Botón Caja reparado');
      }
      
      var ultimoResultado = '';
      setInterval(function() {
        var tabCaja = document.getElementById('tab-caja');
        if (tabCaja && tabCaja.classList.contains('active')) {
          try {
            var resultado = typeof calcularVentasTurno === 'function' ? calcularVentasTurno() : null;
            if (resultado) {
              var resultadoStr = JSON.stringify(resultado);
              if (resultadoStr !== ultimoResultado) {
                if (typeof actualizarUICaja === 'function') actualizarUICaja();
                ultimoResultado = resultadoStr;
              }
            }
          } catch (e) {}
        }
      }, 3000);
      
      console.log('✅ PARCHES #10 v4: Auto-actualización + reparación de botón');
    }, 4000);
  });
})();

// ==========================================================================
// ✅ PARCHE #11: Los botones del menú no responden (span captura el clic)
// ==========================================================================
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
      // ✅ 1. Agregar CSS que hace que los hijos de los botones no capturen clics
      var style = document.createElement('style');
      style.id = 'parche-11-pointer-events';
      style.textContent = `
        /* Hijos de botones del menú NO capturan clics */
        .nav-btn *,
        .nav-btn span,
        .nav-btn i,
        .nav-btn svg {
          pointer-events: none !important;
        }
        
        /* El botón SÍ captura clics */
        .nav-btn {
          pointer-events: auto !important;
          cursor: pointer !important;
        }
        
        /* Aplicar lo mismo a otros botones similares */
        .cat-pill *,
        .cat-pill span,
        .pay-method-btn *,
        .pay-method-btn span,
        .pay-method-btn i,
        .settings-tab-btn *,
        .settings-tab-btn span,
        .settings-tab-btn i {
          pointer-events: none !important;
        }
        
        /* Y a los botones principales */
        .cat-pill,
        .pay-method-btn,
        .settings-tab-btn {
          pointer-events: auto !important;
          cursor: pointer !important;
        }
      `;
      
      if (!document.getElementById('parche-11-pointer-events')) {
        document.head.appendChild(style);
      }
      
      // ✅ 2. Aplicar directamente por si acaso (fallback)
      document.querySelectorAll('.nav-btn span, .nav-btn i').forEach(function(el) {
        el.style.pointerEvents = 'none';
      });
      
      console.log('✅ PARCHES #11: Botones del menú arreglados (pointer-events)');
    }, 1500);
  });
})();

// ==========================================================================
// MENSAJE FINAL
// ==========================================================================
console.log('✅ Todos los parches cargados correctamente');
console.log('   - #5:  Tasa se mantiene al refrescar');
console.log('   - #9:  Ventas en caja');
console.log('   - #10: Botón Caja reparado + auto-actualización');
console.log('   - #11: Botones del menú funcionan (pointer-events)');
console.log('   - #13: Multiplicador de tasa');
console.log('   - #14: Crear mesas');

// ==========================================================================
// ✅ PARCHE #12: Activar paneles de Meseros y Turnos
// ==========================================================================
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
      // Escuchar clics en las pestañas de configuración
      document.querySelectorAll('.settings-tab-btn').forEach(function(tab) {
        tab.addEventListener('click', function() {
          var seccion = tab.dataset.settings;
          
          // Ocultar todos los paneles
          document.querySelectorAll('.settings-pane').forEach(function(pane) {
            pane.classList.remove('active');
          });
          
          // Mostrar el panel correspondiente
          var panel = document.getElementById('settings-' + seccion);
          if (panel) {
            panel.classList.add('active');
            console.log('✅ Panel activado:', seccion);
          }
          
          // Renderizar el contenido según la sección
          if (seccion === 'meseros' && typeof renderTablaMeseros === 'function') {
            renderTablaMeseros();
          }
          if (seccion === 'turnos' && typeof renderTablaTurnos === 'function') {
            renderTablaTurnos();
          }
        });
      });
      
      console.log('✅ PARCHES #12: Paneles de Configuración arreglados');
    }, 2000);
  });
})();
// ==========================================================================
// ✅ PARCHE #13: Activar paneles de Meseros y Turnos + Renderizar
// ==========================================================================
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
      // Escuchar clics en las pestañas de configuración
      document.querySelectorAll('.settings-tab-btn').forEach(function(tab) {
        tab.addEventListener('click', function() {
          var seccion = tab.dataset.settings;
          
          // Remover active de todas las pestañas y paneles
          document.querySelectorAll('.settings-tab-btn').forEach(function(t) {
            t.classList.remove('active');
          });
          document.querySelectorAll('.settings-pane').forEach(function(p) {
            p.classList.remove('active');
            p.style.display = 'none';  // Forzar display
          });
          
          // Activar la pestaña actual
          tab.classList.add('active');
          
          // Activar el panel correspondiente
          var panel = document.getElementById('settings-' + seccion);
          if (panel) {
            panel.classList.add('active');
            panel.style.display = 'block';  // Forzar display
            console.log('✅ Panel activado:', seccion);
          }
          
          // Renderizar contenido
          setTimeout(function() {
            if (seccion === 'meseros' && typeof renderTablaMeseros === 'function') {
              renderTablaMeseros();
              console.log('✅ Meseros renderizados');
            }
            if (seccion === 'turnos' && typeof renderTablaTurnos === 'function') {
              renderTablaTurnos();
              console.log('✅ Turnos renderizados');
            }
            if (seccion === 'empresa' && typeof cargarEmpresa === 'function') {
              cargarEmpresa();
            }
            if (seccion === 'programa' && typeof cargarPrograma === 'function') {
              cargarPrograma();
            }
            if (seccion === 'licencia' && typeof cargarLicencia === 'function') {
              cargarLicencia();
            }
          }, 100);
        });
      });
      
      // También al cargar la página, activar la primera pestaña
      setTimeout(function() {
        var primeraTab = document.querySelector('.settings-tab-btn');
        if (primeraTab) primeraTab.click();
      }, 500);
      
      console.log('✅ PARCHES #13: Paneles de Configuración OK');
    }, 2000);
  });
})();
// ==========================================================================
// ✅ PARCHE #16: Exponer renderizarCheckboxesTurnos como global
// ==========================================================================
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
      // Crear una versión global de la función
      window.renderizarCheckboxesTurnosGlobal = function(turnosSeleccionados) {
        var container = document.getElementById('mesero-turnos-checkboxes');
        if (!container) return;
        
        var turnos = (appState.turnos || []).filter(function(t) {
          return t && t.nombre && t.activo !== false;
        });
        
        if (turnos.length === 0) {
          container.innerHTML = '<p style="color:#f59e0b; text-align:center; grid-column:1/-1; font-size:0.85rem; margin:0;">⚠️ No hay turnos. Andá a <strong>Configuración → Turnos</strong></p>';
          return;
        }
        
        var html = '';
        turnos.forEach(function(t) {
          var checked = (turnosSeleccionados || []).indexOf(t.id) !== -1 ? 'checked' : '';
          html += '<label style="display:flex; align-items:center; gap:8px; padding:8px 10px; background:rgba(0,0,0,0.2); border-radius:6px; cursor:pointer; border-left:4px solid ' + (t.color || '#667eea') + ';">';
          html += '<input type="checkbox" class="mesero-turno-check" value="' + t.id + '" ' + checked + ' style="width:16px; height:16px; cursor:pointer;">';
          html += '<span style="color:#fff; font-size:0.85rem;">' + (t.emoji || '') + ' ' + t.nombre + '</span>';
          html += '<span style="color:#9ca3af; font-size:0.7rem; margin-left:auto;">' + (t.desde || '') + '-' + (t.hasta || '') + '</span>';
          html += '</label>';
        });
        
        container.innerHTML = html;
      };
      
      // Sobrescribir abrirModalMesero
      var _abrirOrig = window.abrirModalMesero;
      window.abrirModalMesero = function() {
        if (_abrirOrig) _abrirOrig();
        setTimeout(function() {
          window.renderizarCheckboxesTurnosGlobal([]);
        }, 300);
      };
      
      // Sobrescribir editarMesero
      var _editarOrig = window.editarMesero;
      window.editarMesero = function(id) {
        if (_editarOrig) _editarOrig(id);
        setTimeout(function() {
          var mesero = null;
          for (var i = 0; i < appState.meseros.length; i++) {
            if (appState.meseros[i].id === id) { mesero = appState.meseros[i]; break; }
          }
          window.renderizarCheckboxesTurnosGlobal(mesero ? (mesero.turnos || []) : []);
        }, 300);
      };
      
      console.log('✅ PARCHES #16: Turnos globales en modal de mesero');
    }, 3000);
  });
})();

// ==========================================================================
// PARCHE: Buscador dinámico para la tabla de Inventario
// ==========================================================================
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
        var inputBusqueda = document.getElementById('inventory-search-input');
        if (inputBusqueda) {
            inputBusqueda.addEventListener('input', function() {
                var texto = this.value.toLowerCase().trim();
                var filas = document.querySelectorAll('#inventory-table-body tr');
                
                var contadorVisibles = 0;
                filas.forEach(function(fila) {
                    // Si la tabla se está mostrando vacía, no hacer nada
                    if (fila.querySelector('td[colspan]')) return;
                    
                    // Obtenemos el texto de la fila (Nombre, Código, Grupo)
                    var textoFila = fila.textContent.toLowerCase();
                    
                    if (textoFila.indexOf(texto) !== -1) {
                        fila.style.display = ''; // Mostrar
                        contadorVisibles++;
                    } else {
                        fila.style.display = 'none'; // Ocultar
                    }
                });

                // Si no hay resultados, mostrar un mensaje (opcional)
                var tbody = document.getElementById('inventory-table-body');
                var filaVacia = document.getElementById('inv-no-results');
                if (contadorVisibles === 0 && texto !== '') {
                    if (!filaVacia) {
                        var tr = document.createElement('tr');
                        tr.id = 'inv-no-results';
                        tr.innerHTML = '<td colspan="6" style="text-align:center; padding:20px; color:#9ca3af;">No se encontraron productos que coincidan con "' + texto + '"</td>';
                        tbody.appendChild(tr);
                    }
                } else {
                    if (filaVacia) filaVacia.remove();
                }
            });
        }
    }, 1500);
});