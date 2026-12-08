/* ==========================================================================
   MESEROS.JS - Módulo de Gestión de Meseros y Turnos
   ========================================================================== */

(function() {
  'use strict';

  // ==========================================================================
  // INICIALIZAR ESTRUCTURAS
  // ==========================================================================
  function inicializarEstructuras() {
    if (!window.appState) {
      setTimeout(inicializarEstructuras, 200);
      return;
    }
    if (!appState.meseros) appState.meseros = [];
    if (!appState.turnos) {
      appState.turnos = [
        { id: 'turno_mañana', nombre: 'Mañana', desde: '06:00', hasta: '14:00', color: '#f59e0b', emoji: '🌅', activo: true, createdAt: new Date().toISOString() },
        { id: 'turno_tarde', nombre: 'Tarde', desde: '14:00', hasta: '22:00', color: '#3b82f6', emoji: '☀️', activo: true, createdAt: new Date().toISOString() },
        { id: 'turno_noche', nombre: 'Noche', desde: '22:00', hasta: '06:00', color: '#8b5cf6', emoji: '🌙', activo: true, createdAt: new Date().toISOString() }
      ];
    }
    if (typeof saveData === 'function') saveData();
    console.log('✅ Meseros y Turnos inicializados:', appState.meseros.length, 'meseros,', appState.turnos.length, 'turnos');
  }

  // ==========================================================================
  // UTILIDADES
  // ==========================================================================
  function calcularDuracion(desde, hasta) {
    if (!desde || !hasta) return '0h';
    var partes1 = desde.split(':');
    var partes2 = hasta.split(':');
    var min1 = parseInt(partes1[0]) * 60 + parseInt(partes1[1]);
    var min2 = parseInt(partes2[0]) * 60 + parseInt(partes2[1]);
    var diff = min2 - min1;
    if (diff < 0) diff += 24 * 60;
    var horas = Math.floor(diff / 60);
    var mins = diff % 60;
    return horas + 'h' + (mins > 0 ? ' ' + mins + 'm' : '');
  }

  // ==========================================================================
  // TURNOS - RENDERIZAR TABLA
  // ==========================================================================
  window.renderTablaTurnos = function() {
    var tbody = document.getElementById('tabla-turnos-meseros-body');
    if (!tbody) return;

    var turnos = appState.turnos || [];

    if (turnos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#9ca3af;">Sin turnos. Hacé clic en "Nuevo Turno"</td></tr>';
      return;
    }

    var html = '';
    turnos.forEach(function(t) {
      var estadoClass = t.activo ? 'success' : 'danger';
      var estadoTexto = t.activo ? '🟢 Activo' : '🔴 Inactivo';
      var duracion = calcularDuracion(t.desde, t.hasta);

      html += '<tr>';
      html += '<td><div style="width:30px; height:30px; background:' + t.color + '; border-radius:50%;"></div></td>';
      html += '<td><strong>' + (t.emoji || '') + ' ' + (t.nombre || '-') + '</strong></td>';
      html += '<td><span style="font-family:monospace;">' + t.desde + ' - ' + t.hasta + '</span></td>';
      html += '<td>' + duracion + '</td>';
      html += '<td><span class="badge badge-' + estadoClass + '">' + estadoTexto + '</span></td>';
      html += '<td>';
      html += '<button class="btn btn-secondary btn-icon" style="width:30px; height:30px; margin-right:4px;" onclick="editarTurno(\'' + t.id + '\')" title="Editar"><i class="fa-solid fa-pen"></i></button>';
      html += '<button class="btn btn-warning btn-icon" style="width:30px; height:30px; margin-right:4px;" onclick="toggleTurno(\'' + t.id + '\')" title="' + (t.activo ? 'Desactivar' : 'Activar') + '"><i class="fa-solid fa-' + (t.activo ? 'toggle-on' : 'toggle-off') + '"></i></button>';
      html += '<button class="btn btn-danger btn-icon" style="width:30px; height:30px;" onclick="eliminarTurno(\'' + t.id + '\')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>';
      html += '</td>';
      html += '</tr>';
    });

    tbody.innerHTML = html;
  };

 // TURNOS - ABRIR MODAL NUEVO
window.abrirModalTurno = function() {
    // 1. ¡EL CANDADO CLAVE! Limpiamos el ID para que no diga "undefined"
    document.getElementById('turno-id').value = ''; 
    
    // 2. Cambiamos el título del modal
    var titulo = document.getElementById('modal-turno-titulo');
    if (titulo) titulo.innerHTML = '<i class="fa-solid fa-plus"></i> Nuevo Turno';
    
    // 3. Limpiamos y ponemos valores por defecto
    document.getElementById('turno-nombre').value = '';
    document.getElementById('turno-desde').value = '06:00';
    document.getElementById('turno-hasta').value = '14:00';
    document.getElementById('turno-emoji').value = '☕';
    document.getElementById('turno-activo').checked = true;
    
    // 4. Reseteamos los colores
    var colorInput = document.getElementById('turno-color');
    if (colorInput) colorInput.value = '#f59e0b'; // Color naranja por defecto
    
    var errorDiv = document.getElementById('turno-error');
    if (errorDiv) errorDiv.style.display = 'none';

    // 5. Actualizamos los bordes de los botones de color (para que se vea marcado el naranja)
    document.querySelectorAll('.turno-color-btn').forEach(function(btn) {
        if (btn.dataset.color === '#f59e0b') {
            btn.style.border = '3px solid #fff';
        } else {
            btn.style.border = '3px solid transparent';
        }
    });

    // 6. Abrimos el modal
    openModal('modal-turno');
};

  // ==========================================================================
  // TURNOS - EDITAR
  // ==========================================================================
  window.editarTurno = function(id) {
    var turno = null;
    for (var i = 0; i < appState.turnos.length; i++) {
      if (appState.turnos[i].id === id) {
        turno = appState.turnos[i];
        break;
      }
    }
    if (!turno) return;

    document.getElementById('modal-turno-titulo').innerHTML = '<i class="fa-solid fa-pen"></i> Editar: ' + turno.nombre;
    document.getElementById('turno-id').value = turno.id;
    document.getElementById('turno-nombre').value = turno.nombre || '';
    document.getElementById('turno-desde').value = turno.desde || '06:00';
    document.getElementById('turno-hasta').value = turno.hasta || '14:00';
    document.getElementById('turno-emoji').value = turno.emoji || '';
    document.getElementById('turno-activo').checked = !!turno.activo;
    document.getElementById('turno-color').value = turno.color || '#f59e0b';
    document.getElementById('turno-error').style.display = 'none';

    document.querySelectorAll('.turno-color-btn').forEach(function(btn) {
      if (btn.dataset.color === turno.color) {
        btn.style.border = '3px solid #fff';
      } else {
        btn.style.border = '3px solid transparent';
      }
    });

    openModal('modal-turno');
  };

  // ==========================================================================
  // TURNOS - GUARDAR
  // ==========================================================================
  // TURNOS - GUARDAR
window.guardarTurno = function(e) {
  if (e) e.preventDefault();
  
  // 1. Obtenemos los valores
  var id = document.getElementById('turno-id') ? document.getElementById('turno-id').value : '';
  var nombre = document.getElementById('turno-nombre') ? document.getElementById('turno-nombre').value.trim() : '';
  var desde = document.getElementById('turno-desde') ? document.getElementById('turno-desde').value : '';
  var hasta = document.getElementById('turno-hasta') ? document.getElementById('turno-hasta').value : '';
  
  // Obtenemos el color (el que está seleccionado)
  var color = '#f59e0b'; // Por defecto
  var colorBtn = document.querySelector('.color-btn.active');
  if (colorBtn) color = colorBtn.dataset.color;
  
  var emoji = document.getElementById('turno-emoji') ? document.getElementById('turno-emoji').value.trim() : '';
  var activo = document.getElementById('turno-activo') ? document.getElementById('turno-activo').checked : true;

  if (!nombre) { alert('El nombre del turno es obligatorio'); return; }

  // 2. LÓGICA DE GUARDADO
  if (id && id !== 'undefined' && id !== 'null' && id !== '') {
    // ES UNA EDICIÓN
    for (var i = 0; i < appState.turnos.length; i++) {
      if (appState.turnos[i].id === id) {
        appState.turnos[i].nombre = nombre;
        appState.turnos[i].desde = desde;
        appState.turnos[i].hasta = hasta;
        appState.turnos[i].color = color;
        appState.turnos[i].emoji = emoji;
        appState.turnos[i].activo = activo;
        appState.turnos[i].updatedAt = new Date().toISOString();
        break;
      }
    }
  } else {
    // ES UN TURNO NUEVO
    appState.turnos.push({
      id: 'turno_' + Date.now(), // ID único generado al momento
      nombre: nombre,
      desde: desde,
      hasta: hasta,
      color: color,
      emoji: emoji,
      activo: activo,
      createdAt: new Date().toISOString()
    });
  }

  // 3. Guardamos en la nube, cerramos el modal y refrescamos
  if (typeof saveData === 'function') saveData();
  if (typeof closeModal === 'function') closeModal('modal-turno'); // Asegúrate que el ID de tu modal sea este
  renderTablaTurnos();
};

  // ==========================================================================
  // TURNOS - TOGGLE
  // ==========================================================================
  window.toggleTurno = function(id) {
    for (var i = 0; i < appState.turnos.length; i++) {
      if (appState.turnos[i].id === id) {
        appState.turnos[i].activo = !appState.turnos[i].activo;
        break;
      }
    }
    if (typeof saveData === 'function') saveData();
    renderTablaTurnos();
  };

  // ==========================================================================
  // TURNOS - ELIMINAR
  // ==========================================================================
  window.eliminarTurno = function(id) {
    var turno = null;
    for (var i = 0; i < appState.turnos.length; i++) {
      if (appState.turnos[i].id === id) {
        turno = appState.turnos[i];
        break;
      }
    }
    if (!turno) return;

    if (!confirm('¿Eliminar el turno "' + turno.nombre + '"?')) return;

    appState.turnos = appState.turnos.filter(function(t) { return t.id !== id; });
    if (typeof saveData === 'function') saveData();
    renderTablaTurnos();
    console.log('🗑️ Turno eliminado:', turno.nombre);
  };

  // ==========================================================================
  // MESEROS - RENDERIZAR TABLA
  // ==========================================================================
  window.renderTablaMeseros = function() {
    var tbody = document.getElementById('tabla-meseros-body');
    if (!tbody) return;

    var meseros = appState.meseros || [];

    if (meseros.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#9ca3af;">Sin meseros registrados</td></tr>';
      return;
    }

    var html = '';
    meseros.forEach(function(m) {
      var estadoClass = m.activo ? 'success' : 'danger';
      var estadoTexto = m.activo ? '🟢 Activo' : '🔴 Inactivo';

      var turnosHtml = '';
      var turnosAsignados = m.turnos || [];
      if (turnosAsignados.length > 0) {
        turnosAsignados.forEach(function(tid) {
          var turno = null;
          for (var i = 0; i < appState.turnos.length; i++) {
            if (appState.turnos[i].id === tid) { turno = appState.turnos[i]; break; }
          }
          if (turno) {
            turnosHtml += '<span style="background:' + turno.color + '; color:#fff; padding:2px 8px; border-radius:12px; font-size:0.75rem; margin-right:3px; display:inline-block; margin-bottom:3px;">' + (turno.emoji || '') + ' ' + turno.nombre + '</span>';
          }
        });
      }
      if (!turnosHtml) turnosHtml = '<span style="color:#9ca3af; font-size:0.8rem;">Sin turno</span>';

      html += '<tr>';
      html += '<td><strong>' + (m.nombre || '') + ' ' + (m.apellido || '') + '</strong>' +
              (m.notas ? '<div style="font-size:0.75rem; color:#9ca3af;">' + m.notas + '</div>' : '') + '</td>';
      html += '<td><span style="font-family:monospace; background:rgba(0,0,0,0.3); padding:3px 8px; border-radius:4px; letter-spacing:2px;">' + (m.pin || '----') + '</span></td>';
      html += '<td>' + (m.telefono || '-') + '</td>';
      html += '<td>' + turnosHtml + '</td>';
      html += '<td><span class="badge badge-' + estadoClass + '">' + estadoTexto + '</span></td>';
      html += '<td>';
      html += '<button class="btn btn-secondary btn-icon" style="width:30px; height:30px; margin-right:4px;" onclick="editarMesero(\'' + m.id + '\')" title="Editar"><i class="fa-solid fa-pen"></i></button>';
      html += '<button class="btn btn-warning btn-icon" style="width:30px; height:30px; margin-right:4px;" onclick="toggleMesero(\'' + m.id + '\')" title="' + (m.activo ? 'Desactivar' : 'Activar') + '"><i class="fa-solid fa-' + (m.activo ? 'toggle-on' : 'toggle-off') + '"></i></button>';
      html += '<button class="btn btn-danger btn-icon" style="width:30px; height:30px;" onclick="eliminarMesero(\'' + m.id + '\')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>';
      html += '</td>';
      html += '</tr>';
    });

    tbody.innerHTML = html;
  };

  // ==========================================================================
  // MESEROS - ABRIR MODAL
  // ==========================================================================
  window.abrirModalMesero = function() {
    document.getElementById('modal-mesero-titulo').innerHTML = '<i class="fa-solid fa-user-plus"></i> Nuevo Mesero';
    document.getElementById('mesero-id').value = '';
    document.getElementById('mesero-nombre').value = '';
    document.getElementById('mesero-apellido').value = '';
    document.getElementById('mesero-pin').value = '';
    document.getElementById('mesero-telefono').value = '';
    document.getElementById('mesero-notas').value = '';
    document.getElementById('mesero-activo').checked = true;
    document.getElementById('mesero-error').style.display = 'none';

    window.renderizarCheckboxesTurnos([]);

    openModal('modal-mesero');
    setTimeout(function() {
      document.getElementById('mesero-nombre').focus();
    }, 200);
  };

  // ==========================================================================
  // MESEROS - EDITAR
  // ==========================================================================
  window.editarMesero = function(id) {
    var mesero = null;
    for (var i = 0; i < appState.meseros.length; i++) {
      if (appState.meseros[i].id === id) {
        mesero = appState.meseros[i];
        break;
      }
    }
    if (!mesero) return;

    document.getElementById('modal-mesero-titulo').innerHTML = '<i class="fa-solid fa-pen"></i> Editar: ' + mesero.nombre + ' ' + mesero.apellido;
    document.getElementById('mesero-id').value = mesero.id;
    document.getElementById('mesero-nombre').value = mesero.nombre || '';
    document.getElementById('mesero-apellido').value = mesero.apellido || '';
    document.getElementById('mesero-pin').value = mesero.pin || '';
    document.getElementById('mesero-telefono').value = mesero.telefono || '';
    document.getElementById('mesero-notas').value = mesero.notas || '';
    document.getElementById('mesero-activo').checked = !!mesero.activo;
    document.getElementById('mesero-error').style.display = 'none';

    window.renderizarCheckboxesTurnos(mesero.turnos || []);

    openModal('modal-mesero');
  };

  // ==========================================================================
  // MESEROS - RENDERIZAR CHECKBOXES DE TURNOS (SINTAXIS CORREGIDA)
  // ==========================================================================
  window.renderizarCheckboxesTurnos = function(turnosSeleccionados) {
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

  // ==========================================================================
  // MESEROS - GUARDAR
  // ==========================================================================
  window.guardarMesero = function() {
    var id = document.getElementById('mesero-id').value;
    var nombre = document.getElementById('mesero-nombre').value.trim();
    var apellido = document.getElementById('mesero-apellido').value.trim();
    var pin = document.getElementById('mesero-pin').value.trim();
    var telefono = document.getElementById('mesero-telefono').value.trim();
    var notas = document.getElementById('mesero-notas').value.trim();
    var activo = document.getElementById('mesero-activo').checked;
    var errorDiv = document.getElementById('mesero-error');

    var turnosSeleccionados = [];
    document.querySelectorAll('.mesero-turno-check:checked').forEach(function(cb) {
      turnosSeleccionados.push(cb.value);
    });

    function mostrarError(msg) {
      errorDiv.textContent = '⚠️ ' + msg;
      errorDiv.style.display = 'block';
    }

    if (!nombre) { mostrarError('El nombre es obligatorio'); return; }
    if (!apellido) { mostrarError('El apellido es obligatorio'); return; }
    if (!pin) { mostrarError('El PIN es obligatorio'); return; }
    if (pin.length < 3) { mostrarError('El PIN debe tener al menos 3 caracteres'); return; }
    if (!/^\d+$/.test(pin)) { mostrarError('El PIN solo puede tener números'); return; }
    if (turnosSeleccionados.length === 0) { mostrarError('Debés asignar al menos un turno'); return; }

    var pinDuplicado = false;
    (appState.meseros || []).forEach(function(m) {
      if (m.pin === pin && m.id !== id) pinDuplicado = true;
    });
    if (pinDuplicado) { mostrarError('Ya existe un mesero con ese PIN'); return; }

    errorDiv.style.display = 'none';

    if (id) {
      for (var i = 0; i < appState.meseros.length; i++) {
        if (appState.meseros[i].id === id) {
          appState.meseros[i].nombre = nombre;
          appState.meseros[i].apellido = apellido;
          appState.meseros[i].pin = pin;
          appState.meseros[i].telefono = telefono;
          appState.meseros[i].notas = notas;
          appState.meseros[i].turnos = turnosSeleccionados;
          appState.meseros[i].activo = activo;
          appState.meseros[i].updatedAt = new Date().toISOString();
          break;
        }
      }
    } else {
      appState.meseros.push({
        id: 'mesero_' + Date.now(),
        nombre: nombre,
        apellido: apellido,
        pin: pin,
        telefono: telefono,
        notas: notas,
        turnos: turnosSeleccionados,
        activo: activo,
        createdAt: new Date().toISOString()
      });
    }

    if (typeof saveData === 'function') saveData();
    renderTablaMeseros();
    cerrarModal('modal-mesero');
  };

  // ==========================================================================
  // MESEROS - TOGGLE
  // ==========================================================================
  window.toggleMesero = function(id) {
    for (var i = 0; i < appState.meseros.length; i++) {
      if (appState.meseros[i].id === id) {
        appState.meseros[i].activo = !appState.meseros[i].activo;
        break;
      }
    }
    if (typeof saveData === 'function') saveData();
    renderTablaMeseros();
  };

  // ==========================================================================
  // MESEROS - ELIMINAR
  // ==========================================================================
  window.eliminarMesero = function(id) {
    var mesero = null;
    for (var i = 0; i < appState.meseros.length; i++) {
      if (appState.meseros[i].id === id) {
        mesero = appState.meseros[i];
        break;
      }
    }
    if (!mesero) return;

    if (!confirm('¿Eliminar al mesero "' + mesero.nombre + ' ' + mesero.apellido + '"?')) return;

    appState.meseros = appState.meseros.filter(function(m) { return m.id !== id; });
    if (typeof saveData === 'function') saveData();
    renderTablaMeseros();
  };

  // ==========================================================================
  // WIRING: COLORES DEL MODAL DE TURNO
  // ==========================================================================
  function wireColoresTurno() {
    document.querySelectorAll('.turno-color-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.turno-color-btn').forEach(function(b) {
          b.style.border = '3px solid transparent';
        });
        btn.style.border = '3px solid #fff';
        document.getElementById('turno-color').value = btn.dataset.color;
      });
    });
  }

  // ==========================================================================
  // WIRING: TABS DE CONFIGURACIÓN
  // ==========================================================================
  function wireTabs() {
    document.querySelectorAll('.settings-tab-btn').forEach(function(tab) {
      tab.addEventListener('click', function() {
        setTimeout(function() {
          if (tab.dataset.settings === 'meseros') renderTablaMeseros();
          if (tab.dataset.settings === 'turnos') renderTablaTurnos();
        }, 100);
      });
    });
  }

  // ==========================================================================
  // ARRANQUE
  // ==========================================================================
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
      inicializarEstructuras();
      wireColoresTurno();
      wireTabs();
      console.log('✅ Módulo de Meseros + Turnos cargado');
    }, 1500);
  });

})();