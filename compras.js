/* ==========================================================================
   COMPRAS.JS - Módulo de Compras a Proveedores (VERSIÓN DEFINITIVA)
   ========================================================================== */

(function() {
  'use strict';

  var compraActual = { items: [] };
  var MARGEN_DEFAULT = 40;
  var IVA_PORCENTAJE = 16;

  // ---------------------------------------------------------------
  // INICIALIZACIÓN
  // ---------------------------------------------------------------
  function inicializarCompras() {
    if (!window.appState) { setTimeout(inicializarCompras, 200); return; }
    if (!appState.compras) { appState.compras = []; if (typeof saveData === 'function') saveData(); }
    if (!appState.proveedores) { appState.proveedores = []; }
    console.log('✅ Módulo de compras inicializado. Compras:', appState.compras.length);

    if (!document.getElementById('compra-quitar-flechas-style')) {
      var styleCompra = document.createElement('style');
      styleCompra.id = 'compra-quitar-flechas-style';
      styleCompra.textContent =
        '#modal-nueva-compra input[type="number"]::-webkit-inner-spin-button,' +
        '#modal-nueva-compra input[type="number"]::-webkit-outer-spin-button {' +
        '  -webkit-appearance: none; margin: 0; }' +
        '#modal-nueva-compra input[type="number"] {' +
        '  -moz-appearance: textfield; appearance: textfield; }';
      document.head.appendChild(styleCompra);
    }
  }

  // ---------------------------------------------------------------
  // UTILIDADES
  // ---------------------------------------------------------------
  function getTasaGuardada() {
    try {
      var config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}');
      return parseFloat((config.empresa || {}).tasaCambio) || 0;
    } catch (e) { return 0; }
  }
  function fmtBsF(v) { return 'BsF ' + Number(v || 0).toFixed(2); }
  function fmtUSD(v) { return '$' + Number(v || 0).toFixed(2); }
  function hoyISO() { return new Date().toISOString().slice(0, 10); }

  function buscarProducto(id) {
    if (!id || !appState.products) return null;
    for (var i = 0; i < appState.products.length; i++) {
      if (appState.products[i].id === id) return appState.products[i];
    }
    return null;
  }

  function construirOpcionesProductos() {
    var html = '';
    (appState.products || []).forEach(function(p) {
      html += '<option value="' + p.id + '">' + (p.icon || '•') + ' ' + p.name + ' (' + p.code + ')</option>';
    });
    return html;
  }

  // ---------------------------------------------------------------
  // ABRIR MODAL
  // ---------------------------------------------------------------
  function abrirModalNuevaCompra() {
    compraActual.items = [];
    document.getElementById('compra-proveedor').value = '';
    document.getElementById('compra-rif').value = '';
    document.getElementById('compra-factura').value = '';
    document.getElementById('compra-fecha').value = hoyISO();
    document.getElementById('compra-tasa').value = getTasaGuardada() || '';
    document.getElementById('compra-aplicar-iva').checked = false;
    document.getElementById('compra-margen-default').value = MARGEN_DEFAULT;
    document.getElementById('compra-actualizar-costo').checked = true;
    document.getElementById('compra-actualizar-stock').checked = true;
    document.getElementById('compra-actualizar-precio').checked = true;

    cargarDatalistProveedores();
    
    // ✅ FIX: Limpiamos la tabla de raíz
    var tbody = document.getElementById('compra-items-body');
    if (tbody) tbody.innerHTML = '';
    
    agregarFilaItem();
    recalcularTotalesCompra();
    openModal('modal-nueva-compra');
  }

  function cargarDatalistProveedores() {
    var datalist = document.getElementById('proveedores-lista');
    if (!datalist) return;
    datalist.innerHTML = '';
    var proveedores = {};
    (appState.proveedores || []).forEach(function(p) {
      if (p.nombre) proveedores[p.nombre] = p.rif || '';
    });
    (appState.compras || []).forEach(function(c) {
      if (c.proveedor && !proveedores[c.proveedor]) proveedores[c.proveedor] = c.rif || '';
    });
    Object.keys(proveedores).sort().forEach(function(nombre) {
      var opt = document.createElement('option');
      opt.value = nombre;
      if (proveedores[nombre]) opt.label = 'RIF: ' + proveedores[nombre];
      datalist.appendChild(opt);
    });
  }

  // ---------------------------------------------------------------
  // AGREGAR FILA
  // ---------------------------------------------------------------
  function agregarFilaItem() {
    var tbody = document.getElementById('compra-items-body');
    if (!tbody) return;

    var idx = compraActual.items.length;
    compraActual.items.push({
      productId: '',
      nombre: '',
      modo: 'unidad',
      cantidad: 1,
      precioUnitUSD: 0,
      presentacionNombre: 'Paquete',
      unidadesPorPresentacion: 1,
      cantidadPresentaciones: 1,
      precioPresentacionBsF: 0,
      totalUnidades: 1,
      costoUnitarioReal: 0,
      margen: parseInt(document.getElementById('compra-margen-default').value) || 40
    });

    var tr = document.createElement('tr');
    tr.dataset.idx = idx;
    tr.innerHTML =
      '<td>' +
        '<div style="display:flex; gap:6px; align-items:center;">' +
          '<select class="compra-item-producto" style="flex:1; padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#fff;">' +
            '<option value="">-- Seleccionar --</option>' + construirOpcionesProductos() +
          '</select>' +
          '<button type="button" class="btn-crear-prod-rapido" title="Crear producto" style="padding:6px 10px; background:#3b82f6; border:none; border-radius:6px; color:#fff; cursor:pointer; font-size:0.8rem;">' +
            '<i class="fa-solid fa-plus"></i>' +
          '</button>' +
        '</div>' +
      '</td>' +
      '<td>' +
        '<select class="compra-item-modo" style="width:100%; padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#fff; font-size:0.8rem;">' +
          '<option value="unidad">Unidad</option>' +
          '<option value="presentacion">Presentación</option>' +
        '</select>' +
      '</td>' +
      '<td><input type="number" class="compra-item-cant" min="0.01" step="0.01" value="1" style="width:100%; padding:10px 8px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#fff; text-align:center; font-weight:bold;"></td>' +
      '<td><input type="number" class="compra-item-precio" min="0" step="0.01" value="0.00" style="width:100%; padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#10b981; text-align:right; font-weight:bold;"></td>' +
      '<td><span class="compra-item-subtotal" style="color:#fff; font-weight:bold;">$0.00</span></td>' +
      '<td><input type="number" class="compra-item-margen" min="0" max="500" step="1" value="' + compraActual.items[idx].margen + '" style="width:100%; padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#f59e0b; text-align:center; font-weight:bold;"></td>' +
      '<td><span class="compra-item-venta" style="color:#10b981; font-weight:bold;">BsF 0.00</span></td>' +
      '<td><button type="button" class="btn btn-danger btn-icon compra-item-eliminar" style="width:28px; height:28px;" onclick="window.eliminarFilaCompra(' + idx + ')"><i class="fa-solid fa-trash"></i></button></td>';

    tbody.appendChild(tr);

    var trPres = document.createElement('tr');
    trPres.className = 'fila-presentacion';
    trPres.dataset.parent = idx;
    trPres.style.display = 'none';
    trPres.style.background = 'rgba(245,158,11,0.06)';
    trPres.innerHTML =
      '<td colspan="8" style="padding:12px 15px; border-top:1px dashed rgba(245,158,11,0.3);">' +
        '<div style="display:flex; flex-wrap:wrap; gap:14px; align-items:flex-end;">' +
          '<div style="display:flex; flex-direction:column; gap:4px;">' +
            '<label style="font-size:0.75rem; color:#f59e0b;">📦 Presentación</label>' +
            '<select class="pres-nombre" style="padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(245,158,11,0.4); border-radius:6px; color:#fff; min-width:130px;">' +
              '<option value="Paquete">Paquete</option>' +
              '<option value="Caja">Caja</option>' +
              '<option value="Bolsa">Bolsa</option>' +
              '<option value="Kg">Kg</option>' +
              '<option value="Litro">Litro</option>' +
            '</select>' +
          '</div>' +
          '<div style="display:flex; flex-direction:column; gap:4px;">' +
            '<label style="font-size:0.75rem; color:#f59e0b;">🔢 Unid. por present.</label>' +
            '<input type="number" class="pres-unidades" step="0.01" min="0.01" value="1" style="width:100px; padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(245,158,11,0.4); border-radius:6px; color:#fff; text-align:center;">' +
          '</div>' +
          '<div style="display:flex; flex-direction:column; gap:4px;">' +
            '<label style="font-size:0.75rem; color:#f59e0b;">📊 Cant. present.</label>' +
            '<input type="number" class="pres-cantidad" step="0.01" min="0.01" value="1" style="width:100px; padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(245,158,11,0.4); border-radius:6px; color:#fff; text-align:center;">' +
          '</div>' +
          '<div style="display:flex; flex-direction:column; gap:4px;">' +
            '<label style="font-size:0.75rem; color:#f59e0b;">💰 Costo present. BsF</label>' +
            '<input type="number" class="pres-costo-bsf" step="0.01" min="0" value="0" style="width:120px; padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(245,158,11,0.4); border-radius:6px; color:#fff; text-align:center;">' +
          '</div>' +
          '<div style="display:flex; flex-direction:column; gap:4px; margin-left:auto;">' +
            '<label style="font-size:0.75rem; color:#10b981;">📈 Resumen</label>' +
            '<div class="pres-resumen" style="font-size:0.85rem; color:#10b981; background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3); border-radius:6px; padding:8px 12px; white-space:nowrap;">' +
              'Total: 0 unid · Costo unit: BsF 0.00' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</td>';

    tbody.appendChild(trPres);

    wireFilaItem(tr, idx);
    wireFilaPresentacion(trPres, idx);

    var btnCrear = tr.querySelector('.btn-crear-prod-rapido');
    if (btnCrear) {
      btnCrear.addEventListener('click', function() { abrirModalCrearProductoRapido(idx); });
    }

    recalcularTotalesCompra();
  }

  // ---------------------------------------------------------------
  // ELIMINAR FILA (Global)
  // ---------------------------------------------------------------
  window.eliminarFilaCompra = function(idx) {
    if (!confirm('¿Eliminar esta fila?')) return;
    
    var tbody = document.getElementById('compra-items-body');
    if (tbody) {
        var filaProd = tbody.querySelector('tr[data-idx="' + idx + '"]');
        var filaPres = tbody.querySelector('tr[data-parent="' + idx + '"]');
        if (filaProd) filaProd.remove();
        if (filaPres) filaPres.remove();
    }
    
    reconstruirItemsDesdeDOM();
    recalcularTotalesCompra();
    console.log('✅ Fila ' + idx + ' eliminada.');
  };

  // ---------------------------------------------------------------
  // WIRE FILA PRINCIPAL
  // ---------------------------------------------------------------
  function wireFilaItem(tr, idx) {
    var sel = tr.querySelector('.compra-item-producto');
    var selModo = tr.querySelector('.compra-item-modo');
    var inpCant = tr.querySelector('.compra-item-cant');
    var inpPrecio = tr.querySelector('.compra-item-precio');
    var inpMargen = tr.querySelector('.compra-item-margen');

    sel.addEventListener('change', function() {
      compraActual.items[idx].productId = sel.value;
      var p = buscarProducto(sel.value);
      compraActual.items[idx].nombre = p ? p.name : '';
      recalcularTotalesCompra();
    });

    selModo.addEventListener('change', function() {
      compraActual.items[idx].modo = selModo.value;
      var trPres = document.querySelector('#compra-items-body tr.fila-presentacion[data-parent="' + idx + '"]');
      if (trPres) trPres.style.display = (selModo.value === 'presentacion') ? '' : 'none';
      recalcularTotalesCompra();
    });

    inpCant.addEventListener('input', function() {
      var v = parseFloat(inpCant.value) || 0;
      var it = compraActual.items[idx];
      if (it.modo === 'presentacion') {
        it.cantidadPresentaciones = v;
        var trPres = document.querySelector('#compra-items-body tr.fila-presentacion[data-parent="' + idx + '"]');
        if (trPres) {
          var inpCantPres = trPres.querySelector('.pres-cantidad');
          if (inpCantPres) inpCantPres.value = inpCant.value;
        }
      } else {
        it.cantidad = v;
      }
      recalcularTotalesCompra();
    });

    inpPrecio.addEventListener('input', function() {
      compraActual.items[idx].precioUnitUSD = parseFloat(inpPrecio.value) || 0;
      recalcularTotalesCompra();
    });

    inpMargen.addEventListener('input', function() {
      compraActual.items[idx].margen = parseFloat(inpMargen.value) || 0;
      recalcularTotalesCompra();
    });
  }

  // ---------------------------------------------------------------
  // WIRE SUB-FILA PRESENTACIÓN
  // ---------------------------------------------------------------
  function wireFilaPresentacion(trPres, idx) {
    var selNombre = trPres.querySelector('.pres-nombre');
    var inpUnidades = trPres.querySelector('.pres-unidades');
    var inpCantPres = trPres.querySelector('.pres-cantidad');
    var inpCostoBsF = trPres.querySelector('.pres-costo-bsf');

    selNombre.addEventListener('change', function() {
      compraActual.items[idx].presentacionNombre = selNombre.value;
      recalcularTotalesCompra();
    });

    if (inpUnidades) {
        inpUnidades.addEventListener('input', function() {
          compraActual.items[idx].unidadesPorPresentacion = parseFloat(inpUnidades.value) || 0;
          recalcularTotalesCompra();
        });
    }

    if (inpCantPres) {
        inpCantPres.addEventListener('input', function() {
          compraActual.items[idx].cantidadPresentaciones = parseFloat(inpCantPres.value) || 0;
          var tr = document.querySelector('#compra-items-body tr[data-idx="' + idx + '"]');
          if (tr) {
            var inpCantPrincipal = tr.querySelector('.compra-item-cant');
            if (inpCantPrincipal) inpCantPrincipal.value = inpCantPres.value;
          }
          recalcularTotalesCompra();
        });
    }

    if (inpCostoBsF) {
        inpCostoBsF.addEventListener('input', function() {
          compraActual.items[idx].precioPresentacionBsF = parseFloat(inpCostoBsF.value) || 0;
          recalcularTotalesCompra();
        });
    }
  }

  // ---------------------------------------------------------------
  // RECONSTRUIR ITEMS DESDE DOM
  // ---------------------------------------------------------------
  function reconstruirItemsDesdeDOM() {
    var filas = document.querySelectorAll('#compra-items-body tr[data-idx]');
    var nuevos = [];
    Array.prototype.forEach.call(filas, function(tr) {
      var idxViejo = parseInt(tr.dataset.idx, 10);
      var itemViejo = compraActual.items[idxViejo] || {};
      var sel = tr.querySelector('.compra-item-producto');
      var selModo = tr.querySelector('.compra-item-modo');
      var cant = tr.querySelector('.compra-item-cant');
      var precio = tr.querySelector('.compra-item-precio');
      var margen = tr.querySelector('.compra-item-margen');
      
      if (!sel) return;

      nuevos.push({
        productId: sel.value,
        nombre: (buscarProducto(sel.value) || {}).name || '',
        modo: selModo ? selModo.value : 'unidad',
        cantidad: parseFloat(cant.value) || 0,
        precioUnitUSD: parseFloat(precio.value) || 0,
        presentacionNombre: itemViejo.presentacionNombre || 'Paquete',
        unidadesPorPresentacion: itemViejo.unidadesPorPresentacion || 1,
        cantidadPresentaciones: itemViejo.cantidadPresentaciones || 1,
        precioPresentacionBsF: itemViejo.precioPresentacionBsF || 0,
        totalUnidades: itemViejo.totalUnidades || 0,
        costoUnitarioReal: itemViejo.costoUnitarioReal || 0,
        margen: parseFloat(margen.value) || 0
      });
    });
    compraActual.items = nuevos;
  }

  // ---------------------------------------------------------------
  // RECÁLCULO DE TOTALES
  // ---------------------------------------------------------------
  function recalcularTotalesCompra() {
    var tasa = parseFloat(document.getElementById('compra-tasa').value) || 0;
    var aplicaIva = document.getElementById('compra-aplicar-iva').checked;
    var filas = document.querySelectorAll('#compra-items-body tr[data-idx]');

    var subtotalUSD = 0;

    Array.prototype.forEach.call(filas, function(tr) {
      var idx = parseInt(tr.dataset.idx, 10);
      var it = compraActual.items[idx];
      if (!it) return;

      var margen = it.margen || 0;
      var modo = it.modo || 'unidad';

      var totalUnidades = 0;
      var costoUnitarioReal = 0;
      var costoUnitBsF = 0;
      var subUSD = 0;

      if (modo === 'presentacion') {
        var unidPorPres = parseFloat(it.unidadesPorPresentacion) || 0;
        var cantPres = parseFloat(it.cantidadPresentaciones) || 0;
        var costoPresBsF = parseFloat(it.precioPresentacionBsF) || 0;

        totalUnidades = unidPorPres * cantPres;
        costoUnitBsF = (unidPorPres > 0) ? (costoPresBsF / unidPorPres) : 0;
        costoUnitarioReal = (tasa > 0) ? (costoUnitBsF / tasa) : 0;
        var subBsF = cantPres * costoPresBsF;
        subUSD = (tasa > 0) ? (subBsF / tasa) : 0;

        var inpPrecioTr = tr.querySelector('.compra-item-precio');
        if (inpPrecioTr) inpPrecioTr.value = costoUnitarioReal.toFixed(2);
        it.precioUnitUSD = costoUnitarioReal;

        var trPres = document.querySelector('#compra-items-body tr.fila-presentacion[data-parent="' + idx + '"]');
        if (trPres) {
          var resumen = trPres.querySelector('.pres-resumen');
          if (resumen) {
            resumen.textContent = 'Total: ' + totalUnidades.toFixed(2) + ' unid · Costo unit: ' + fmtBsF(costoUnitBsF);
          }
        }
      } else {
        var cant = parseFloat(it.cantidad) || 0;
        var precioUSD = parseFloat(it.precioUnitUSD) || 0;
        totalUnidades = cant;
        costoUnitarioReal = precioUSD;
        costoUnitBsF = precioUSD * tasa;
        subUSD = cant * precioUSD;
      }

      it.totalUnidades = totalUnidades;
      it.costoUnitarioReal = costoUnitarioReal;
      it.subtotalUSD = subUSD;

      subtotalUSD += subUSD;

      var costoUnitConIva = aplicaIva ? costoUnitBsF * (1 + IVA_PORCENTAJE / 100) : costoUnitBsF;
      var precioVentaSugerido = costoUnitConIva * (1 + margen / 100);

      var celdaSub = tr.querySelector('.compra-item-subtotal');
      var celdaVenta = tr.querySelector('.compra-item-venta');
      if (celdaSub) celdaSub.textContent = fmtUSD(subUSD);
      if (celdaVenta) celdaVenta.textContent = fmtBsF(precioVentaSugerido);
    });

    var subtotalBsF = subtotalUSD * tasa;
    var ivaBsF = aplicaIva ? subtotalBsF * (IVA_PORCENTAJE / 100) : 0;
    var totalBsF = subtotalBsF + ivaBsF;
    var totalUSD = tasa > 0 ? totalBsF / tasa : subtotalUSD;

    document.getElementById('compra-subtotal-usd').textContent = fmtUSD(subtotalUSD);
    document.getElementById('compra-subtotal-bsf').textContent = fmtBsF(subtotalBsF);
    document.getElementById('compra-iva-bsf').textContent = fmtBsF(ivaBsF);
    document.getElementById('compra-total-bsf').textContent = fmtBsF(totalBsF);
    document.getElementById('compra-total-usd').textContent = fmtUSD(totalUSD);
  }

    function guardarCompra() {
    reconstruirItemsDesdeDOM();
    recalcularTotalesCompra();

    var proveedor = document.getElementById('compra-proveedor').value.trim();
    var rif = document.getElementById('compra-rif').value.trim().toUpperCase();
    var factura = document.getElementById('compra-factura').value.trim();
    var fecha = document.getElementById('compra-fecha').value || hoyISO();
    var tasa = parseFloat(document.getElementById('compra-tasa').value) || 0;
    var aplicaIva = document.getElementById('compra-aplicar-iva').checked;

    if (!proveedor) { alert('Ingresa el nombre del proveedor'); return; }
    if (tasa <= 0) { alert('La tasa BCV debe ser mayor a 0'); return; }
    if (compraActual.items.length === 0) { alert('Agrega al menos un producto'); return; }

    for (var i = 0; i < compraActual.items.length; i++) {
      var itChk = compraActual.items[i];
      if (!itChk.productId) { alert('Hay una fila sin producto seleccionado'); return; }
      if (itChk.modo === 'presentacion') {
        if ((itChk.unidadesPorPresentacion || 0) <= 0) { alert('Hay una presentación con 0 unidades'); return; }
        if ((itChk.cantidadPresentaciones || 0) <= 0) { alert('Hay una fila con 0 presentaciones'); return; }
        if ((itChk.precioPresentacionBsF || 0) <= 0) { alert('Hay una fila con costo de presentación 0'); return; }
      } else {
        if ((itChk.cantidad || 0) <= 0) { alert('Hay una fila con cantidad 0'); return; }
        if ((itChk.precioUnitUSD || 0) <= 0) { alert('Hay una fila con precio $ 0'); return; }
      }
    }

    var optCosto = document.getElementById('compra-actualizar-costo').checked;
    var optStock = document.getElementById('compra-actualizar-stock').checked;
    var optPrecio = document.getElementById('compra-actualizar-precio').checked;

    var subtotalUSD = 0;
    var itemsGuardar = [];

    compraActual.items.forEach(function(it) {
      var modo = it.modo || 'unidad';
      var totalUnidades = 0;
      var costoUnitBsF = 0;
      var subUSD = 0;
      var itemObj = {
        productId: it.productId,
        nombre: it.nombre,
        modo: modo,
        margen: it.margen
      };

      if (modo === 'presentacion') {
        var unidPorPres = parseFloat(it.unidadesPorPresentacion) || 0;
        var cantPres = parseFloat(it.cantidadPresentaciones) || 0;
        var costoPresBsF = parseFloat(it.precioPresentacionBsF) || 0;

        totalUnidades = unidPorPres * cantPres;
        costoUnitBsF = (unidPorPres > 0) ? (costoPresBsF / unidPorPres) : 0;
        subUSD = cantPres * (costoPresBsF / tasa);

        itemObj.presentacionNombre = it.presentacionNombre || 'Presentación';
        itemObj.unidadesPorPresentacion = unidPorPres;
        itemObj.cantidadPresentaciones = cantPres;
        itemObj.precioPresentacionBsF = Number(costoPresBsF.toFixed(2));
        itemObj.totalUnidades = totalUnidades;
        itemObj.costoUnitarioReal = Number(costoUnitBsF.toFixed(2));
        itemObj.cantidad = totalUnidades;
        itemObj.precioUnitUSD = Number((costoUnitBsF / tasa).toFixed(4));
      } else {
        var cant = parseFloat(it.cantidad) || 0;
        var precioUSD = parseFloat(it.precioUnitUSD) || 0;
        totalUnidades = cant;
        costoUnitBsF = precioUSD * tasa;
        subUSD = cant * precioUSD;

        itemObj.cantidad = cant;
        itemObj.precioUnitUSD = precioUSD;
        itemObj.totalUnidades = totalUnidades;
        itemObj.costoUnitarioReal = Number(precioUSD.toFixed(2));
      }

      itemObj.subtotalUSD = Number(subUSD.toFixed(4));
      itemObj.costoUnitBsF = Number(costoUnitBsF.toFixed(2));
      itemObj.costoUnitConIva = aplicaIva ? Number((costoUnitBsF * (1 + IVA_PORCENTAJE / 100)).toFixed(2)) : Number(costoUnitBsF.toFixed(2));
      itemObj.precioVentaSugerido = Number((itemObj.costoUnitConIva * (1 + it.margen / 100)).toFixed(2));

      subtotalUSD += subUSD;
      itemsGuardar.push(itemObj);
    });

    var subtotalBsF = subtotalUSD * tasa;
    var ivaBsF = aplicaIva ? subtotalBsF * (IVA_PORCENTAJE / 100) : 0;
    var totalBsF = subtotalBsF + ivaBsF;
    var totalUSD = totalBsF / tasa;

    var compra = {
      id: 'compra_' + Date.now(),
      fecha: fecha,
      fechaRegistro: new Date().toISOString(),
      proveedor: proveedor,
      rif: rif,
      factura: factura,
      tasa: tasa,
      aplicoIva: aplicaIva,
      items: itemsGuardar,
      subtotalUSD: subtotalUSD,
      subtotalBsF: subtotalBsF,
      ivaBsF: ivaBsF,
      totalBsF: totalBsF,
      totalUSD: totalUSD,
      actualizoCosto: optCosto,
      actualizoStock: optStock,
      actualizoPrecio: optPrecio,
      usuario: (window.currentUser && window.currentUser.name) || 'Sistema'
    };

    var productosActualizados = 0;
    var productosNoEncontrados = [];

    itemsGuardar.forEach(function(it) {
      var p = buscarProducto(it.productId);
      if (!p) { productosNoEncontrados.push(it.nombre); return; }

      if (optCosto) p.cost = Number(it.costoUnitConIva.toFixed(2));

      if (optStock) {
        var stockActual = parseFloat(p.stock) || 0;
        var sumar = parseFloat(it.totalUnidades) || 0;
        p.stock = Number((stockActual + sumar).toFixed(3));
        if (p.stock > 0 && p.status === 'Agotado') p.status = 'Disponible';
      }

      if (optPrecio) p.price = Number(it.precioVentaSugerido.toFixed(2));

      productosActualizados++;
    });

    if (!appState.proveedores) appState.proveedores = [];
    var proveedorExistente = null;
    for (var pi = 0; pi < appState.proveedores.length; pi++) {
      if (appState.proveedores[pi].nombre.toLowerCase() === proveedor.toLowerCase()) {
        proveedorExistente = appState.proveedores[pi];
        break;
      }
    }
    if (proveedorExistente) {
      if (rif && proveedorExistente.rif !== rif) proveedorExistente.rif = rif;
    } else {
      appState.proveedores.push({
        nombre: proveedor,
        rif: rif || '',
        fechaRegistro: new Date().toISOString()
      });
    }

   // ✅ CORRECCIÓN 1: Asegurar que appState.compras y proveedores existan
if (!appState.compras) appState.compras = [];
if (!appState.proveedores) appState.proveedores = [];

appState.compras.unshift(compra);
    
    // ✅ CORRECCIÓN 2: Llamar a saveData de forma segura (async)
    if (typeof saveData === 'function') {
      saveData().then(function() {
        console.log('Compra guardada en la nube exitosamente');
      }).catch(function(err) {
        console.error('Error guardando compra en la nube:', err);
        alert('⚠️ La compra se guardó localmente, pero hubo un error subiéndola a la nube. Revisa tu conexión.');
      });
    } else {
      console.warn('saveData no está definida. La compra no se guardará en la nube.');
    }

    if (typeof renderAllViews === 'function') renderAllViews();
    if (typeof renderInventoryTable === 'function') renderInventoryTable();
    if (typeof renderDBProductsTable === 'function') renderDBProductsTable();
    renderTablaCompras();
    renderEstadisticasCompras();

    cerrarModal('modal-nueva-compra');

    var msg = '✅ Compra guardada correctamente\n\n' +
              'Proveedor: ' + proveedor + '\n' +
              (rif ? 'RIF: ' + rif + '\n' : '') +
              'Total: ' + fmtBsF(totalBsF) + '\n' +
              'Productos actualizados: ' + productosActualizados;
    if (productosNoEncontrados.length > 0) {
      msg += '\n\n⚠️ No se encontraron: ' + productosNoEncontrados.join(', ');
    }
    alert(msg);
  }
  // ---------------------------------------------------------------
  // RENDER TABLA HISTORIAL
  // ---------------------------------------------------------------
  function renderTablaCompras() {
    var tbody = document.getElementById('compras-tabla-body');
    if (!tbody) return;

    var busqueda = (document.getElementById('compras-search') || {}).value || '';
    busqueda = busqueda.toLowerCase().trim();
    var desde = (document.getElementById('compras-filtro-desde') || {}).value || '';
    var hasta = (document.getElementById('compras-filtro-hasta') || {}).value || '';

    var lista = (appState.compras || []).slice();

    if (busqueda) {
      lista = lista.filter(function(c) {
        return (c.proveedor || '').toLowerCase().indexOf(busqueda) !== -1 ||
               (c.factura || '').toLowerCase().indexOf(busqueda) !== -1 ||
               (c.rif || '').toLowerCase().indexOf(busqueda) !== -1;
      });
    }
    if (desde) lista = lista.filter(function(c) { return (c.fecha || '') >= desde; });
    if (hasta) lista = lista.filter(function(c) { return (c.fecha || '') <= hasta; });

    if (lista.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:20px; color:#9ca3af;">Sin compras para mostrar</td></tr>';
      return;
    }

    var html = '';
    lista.forEach(function(c) {
      var itemsCount = (c.items || []).reduce(function(s, i) { return s + (parseFloat(i.totalUnidades) || parseFloat(i.cantidad) || 0); }, 0);
      html += '<tr>';
      html += '<td>' + formatearFecha(c.fecha) + '</td>';
      html += '<td><strong>' + (c.proveedor || '-') + '</strong></td>';
      html += '<td>' + (c.rif || '-') + '</td>';
      html += '<td>' + (c.factura || '-') + '</td>';
      html += '<td>' + fmtBsF(c.tasa) + '</td>';
      html += '<td>' + itemsCount.toFixed(2) + '</td>';
      html += '<td><strong style="color:#f59e0b;">' + fmtBsF(c.totalBsF) + '</strong></td>';
      html += '<td>' + (c.usuario || '-') + '</td>';
      html += '<td>';
      html += '<button class="btn btn-secondary btn-icon" style="width:30px; height:30px; margin-right:4px;" onclick="window.__verCompra(\'' + c.id + '\')" title="Ver detalle"><i class="fa-solid fa-eye"></i></button>';
      html += '<button class="btn btn-danger btn-icon" style="width:30px; height:30px;" onclick="window.__eliminarCompra(\'' + c.id + '\')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>';
      html += '</td>';
      html += '</tr>';
    });
    tbody.innerHTML = html;
  }

  function formatearFecha(iso) {
    if (!iso) return '-';
    var partes = iso.split('-');
    if (partes.length !== 3) return iso;
    return partes[2] + '/' + partes[1] + '/' + partes[0];
  }

  // ---------------------------------------------------------------
  // ESTADÍSTICAS
  // ---------------------------------------------------------------
  function renderEstadisticasCompras() {
    var hoy = hoyISO();
    var mesActual = hoy.slice(0, 7);

    var hoyBsF = 0, mesBsF = 0, totalBsF = 0, cantidad = 0;

    (appState.compras || []).forEach(function(c) {
      var t = parseFloat(c.totalBsF) || 0;
      totalBsF += t;
      cantidad++;
      if ((c.fecha || '') === hoy) hoyBsF += t;
      if ((c.fecha || '').slice(0, 7) === mesActual) mesBsF += t;
    });

    var elHoy = document.getElementById('compras-stat-hoy');
    var elMes = document.getElementById('compras-stat-mes');
    var elTotal = document.getElementById('compras-stat-total');
    var elCant = document.getElementById('compras-stat-cantidad');

    if (elHoy) elHoy.textContent = fmtBsF(hoyBsF);
    if (elMes) elMes.textContent = fmtBsF(mesBsF);
    if (elTotal) elTotal.textContent = fmtBsF(totalBsF);
    if (elCant) elCant.textContent = cantidad;
  }

  // ---------------------------------------------------------------
  // VER COMPRA
  // ---------------------------------------------------------------
  function verCompra(id) {
    var c = null;
    for (var i = 0; i < (appState.compras || []).length; i++) {
      if (appState.compras[i].id === id) { c = appState.compras[i]; break; }
    }
    if (!c) { alert('Compra no encontrada'); return; }

    var cont = document.getElementById('ver-compra-contenido');
    if (!cont) return;

    var html = '';
    html += '<div style="background:rgba(59,130,246,0.08); border:1px solid rgba(59,130,246,0.25); border-radius:10px; padding:15px; margin-bottom:15px;">';
    html += '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px,1fr)); gap:10px;">';
    html += '<div><div style="color:#9ca3af; font-size:0.75rem;">Proveedor</div><strong style="color:#fff;">' + c.proveedor + '</strong></div>';
    html += '<div><div style="color:#9ca3af; font-size:0.75rem;">RIF</div><strong style="color:#fff;">' + (c.rif || '-') + '</strong></div>';
    html += '<div><div style="color:#9ca3af; font-size:0.75rem;">Factura</div><strong style="color:#fff;">' + (c.factura || '-') + '</strong></div>';
    html += '<div><div style="color:#9ca3af; font-size:0.75rem;">Fecha</div><strong style="color:#fff;">' + formatearFecha(c.fecha) + '</strong></div>';
    html += '<div><div style="color:#9ca3af; font-size:0.75rem;">Tasa</div><strong style="color:#f59e0b;">' + fmtBsF(c.tasa) + '</strong></div>';
    html += '<div><div style="color:#9ca3af; font-size:0.75rem;">Usuario</div><strong style="color:#fff;">' + (c.usuario || '-') + '</strong></div>';
    html += '</div></div>';

    html += '<div class="table-responsive"><table class="data-table">';
    html += '<thead><tr>';
    html += '<th>Producto</th><th>Detalle</th><th>Cant.</th><th>Precio $</th><th>Subtotal $</th><th>Costo BsF</th><th>% Gan.</th><th>Venta BsF</th>';
    html += '</tr></thead><tbody>';
    (c.items || []).forEach(function(it) {
      var detalle = '';
      if (it.modo === 'presentacion') {
        detalle = '📦 ' + it.cantidadPresentaciones + ' ' + (it.presentacionNombre || 'Present.') +
                  ' × ' + it.unidadesPorPresentacion + ' unid.';
      } else {
        detalle = it.cantidad + ' unidades';
      }
      
      // 🛠️ ARREGLO AQUÍ: Calculamos el total multiplicando por las unidades
      var cantUnidades = (it.totalUnidades || it.cantidad);
      var totalVentaFila = (it.precioVentaSugerido * cantUnidades);

      html += '<tr>';
      html += '<td>' + (it.nombre || '-') + '</td>';
      html += '<td style="font-size:0.85rem; color:#9ca3af;">' + detalle + '</td>';
      html += '<td>' + cantUnidades + '</td>';
      html += '<td>' + fmtUSD(it.precioUnitUSD) + '</td>';
      html += '<td>' + fmtUSD(it.subtotalUSD) + '</td>';
      html += '<td>' + fmtBsF(it.costoUnitConIva || it.costoUnitBsF) + '</td>';
      html += '<td>' + it.margen + '%</td>';
      html += '<td><strong style="color:#10b981;">' + fmtBsF(totalVentaFila) + '</strong></td>';
      html += '</tr>';
    });
    html += '</tbody></table></div>';

    html += '<div style="background:rgba(0,0,0,0.3); border-radius:10px; padding:15px; margin-top:15px;">';
    html += '<div style="display:grid; grid-template-columns:1fr auto; gap:8px; max-width:400px; margin-left:auto;">';
    html += '<div style="color:#9ca3af;">Subtotal:</div><strong style="color:#fff; text-align:right;">' + fmtBsF(c.subtotalBsF) + '</strong>';
    if (c.aplicoIva) html += '<div style="color:#9ca3af;">IVA (16%):</div><strong style="color:#fff; text-align:right;">' + fmtBsF(c.ivaBsF) + '</strong>';
    html += '<div style="color:#f59e0b; border-top:1px solid rgba(255,255,255,0.15); padding-top:8px; margin-top:4px; font-size:1.1rem;">TOTAL:</div>';
    html += '<strong style="color:#f59e0b; text-align:right; border-top:1px solid rgba(255,255,255,0.15); padding-top:8px; margin-top:4px; font-size:1.3rem;">' + fmtBsF(c.totalBsF) + '</strong>';
    html += '<div style="color:#9ca3af;">Total $:</div><strong style="color:#10b981; text-align:right;">' + fmtUSD(c.totalUSD) + '</strong>';
    html += '</div></div>';

    html += '<div style="margin-top:15px; color:#9ca3af; font-size:0.85rem;">';
    html += '<strong style="color:#fff;">Al guardar:</strong> ';
    var acciones = [];
    if (c.actualizoCosto) acciones.push('✅ Costo actualizado');
    if (c.actualizoStock) acciones.push('✅ Stock sumado');
    if (c.actualizoPrecio) acciones.push('✅ Precio venta actualizado');
    html += acciones.join(' · ') || 'Ninguna acción sobre inventario';
    html += '</div>';

    cont.innerHTML = html;
    openModal('modal-ver-compra');
}

  // ---------------------------------------------------------------
  // ELIMINAR COMPRA
  // ---------------------------------------------------------------
  function eliminarCompra(id) {
    if (!confirm('¿Eliminar esta compra del historial?\n\nNOTA: Esto NO revierte los cambios en el inventario.')) return;
    appState.compras = (appState.compras || []).filter(function(c) { return c.id !== id; });
    if (typeof saveData === 'function') saveData();
    renderTablaCompras();
    renderEstadisticasCompras();
  }

  // ---------------------------------------------------------------
  // EXPORTAR CSV
  // ---------------------------------------------------------------
  function exportarCompras() {
    return;
    var compras = appState.compras || [];
    if (compras.length === 0) { alert('No hay compras para exportar'); return; }

    var csv = 'Fecha,Proveedor,RIF,Factura,Tasa,Items,Subtotal BsF,IVA BsF,Total BsF,Total USD,Usuario\n';
    compras.forEach(function(c) {
      var itemsCount = (c.items || []).reduce(function(s, i) { return s + (parseFloat(i.totalUnidades) || parseFloat(i.cantidad) || 0); }, 0);
      csv += [
        c.fecha,
        '"' + (c.proveedor || '') + '"',
        '"' + (c.rif || '') + '"',
        '"' + (c.factura || '') + '"',
        (c.tasa || 0).toFixed(2),
        itemsCount,
        (c.subtotalBsF || 0).toFixed(2),
        (c.ivaBsF || 0).toFixed(2),
        (c.totalBsF || 0).toFixed(2),
        (c.totalUSD || 0).toFixed(2),
        '"' + (c.usuario || '') + '"'
      ].join(',') + '\n';
    });

    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'compras_' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------------------------------------------------------------
  // WIRE EVENTOS GENERALES
  // ---------------------------------------------------------------
  function wireEventosGenerales() {
    var inputProveedor = document.getElementById('compra-proveedor');
    if (inputProveedor) {
      inputProveedor.addEventListener('change', function() {
        var nombre = this.value.trim();
        if (!nombre) return;
        var rifEncontrado = '';
        (appState.proveedores || []).forEach(function(p) {
          if (p.nombre.toLowerCase() === nombre.toLowerCase()) rifEncontrado = p.rif || '';
        });
        if (!rifEncontrado) {
          (appState.compras || []).forEach(function(c) {
            if (c.proveedor && c.proveedor.toLowerCase() === nombre.toLowerCase() && c.rif) rifEncontrado = c.rif;
          });
        }
        if (rifEncontrado) {
          var inputRif = document.getElementById('compra-rif');
          if (inputRif && !inputRif.value) inputRif.value = rifEncontrado;
        }
      });
    }

    var tasa = document.getElementById('compra-tasa');
    if (tasa) tasa.addEventListener('input', recalcularTotalesCompra);

    var iva = document.getElementById('compra-aplicar-iva');
    if (iva) iva.addEventListener('change', recalcularTotalesCompra);

    var btnAdd = document.getElementById('btn-compra-add-item');
    if (btnAdd) btnAdd.addEventListener('click', agregarFilaItem);

    var btnGuardar = document.getElementById('btn-guardar-compra');
    if (btnGuardar) btnGuardar.addEventListener('click', guardarCompra);

    var btnNueva = document.getElementById('btn-nueva-compra');
    if (btnNueva) btnNueva.addEventListener('click', abrirModalNuevaCompra);

    var btnExp = document.getElementById('btn-exportar-compras');
    if (btnExp) btnExp.addEventListener('click', exportarCompras);

    var s = document.getElementById('compras-search');
    if (s) s.addEventListener('input', renderTablaCompras);
    var d = document.getElementById('compras-filtro-desde');
    if (d) d.addEventListener('change', renderTablaCompras);
    var h = document.getElementById('compras-filtro-hasta');
    if (h) h.addEventListener('change', renderTablaCompras);
    var limp = document.getElementById('btn-compras-limpiar-filtros');
    if (limp) limp.addEventListener('click', function() {
      if (s) s.value = '';
      if (d) d.value = '';
      if (h) h.value = '';
      renderTablaCompras();
    });

    var btnNav = document.querySelector('.nav-btn[data-tab="compras"]');
    if (btnNav) {
      btnNav.addEventListener('click', function() {
        setTimeout(function() {
          renderTablaCompras();
          renderEstadisticasCompras();
        }, 200);
      });
    }
  }

  // ---------------------------------------------------------------
  // CREAR PRODUCTO RÁPIDO
  // ---------------------------------------------------------------
  window._filaDestinoParaNuevoProducto = null;

  function abrirModalCrearProductoRapido(idx) {
    window._filaDestinoParaNuevoProducto = idx;

    document.getElementById('nuevo-prod-codigo').value = '';
    document.getElementById('nuevo-prod-nombre').value = '';
    document.getElementById('nuevo-prod-icono').value = '';
    document.getElementById('nuevo-prod-desc').value = '';
    document.getElementById('nuevo-prod-precio').value = '';
    document.getElementById('nuevo-prod-error').style.display = 'none';
    document.getElementById('form-grupo-rapido').style.display = 'none';
    document.getElementById('nuevo-grupo-nombre').value = '';
    document.getElementById('nuevo-grupo-icono').value = '';
    document.getElementById('nuevo-grupo-color').value = '#f59e0b';

    cargarGruposEnSelectRapido();

    var codigos = (appState.products || []).map(function(p) {
      var m = (p.code || '').match(/PROD-(\d+)/);
      return m ? parseInt(m[1], 10) : 0;
    });
    var maxCod = codigos.length > 0 ? Math.max.apply(null, codigos) : 0;
    document.getElementById('nuevo-prod-codigo').value = 'PROD-' + String(maxCod + 1).padStart(3, '0');

    openModal('modal-crear-producto-rapido');
    setTimeout(function() {
      document.getElementById('nuevo-prod-nombre').focus();
    }, 200);
  }

  function cargarGruposEnSelectRapido() {
    var sel = document.getElementById('nuevo-prod-grupo');
    if (!sel) return;
    var html = '<option value="">-- Seleccionar --</option>';
    (appState.groups || []).forEach(function(g) {
      html += '<option value="' + g.id + '">' + (g.icon || '•') + ' ' + g.name + '</option>';
    });
    sel.innerHTML = html;
  }

  function wireBotonCrearGrupo() {
    var btn = document.getElementById('btn-crear-grupo-rapido');
    if (btn && !btn.dataset.wired) {
      btn.dataset.wired = '1';
      btn.addEventListener('click', function() {
        var form = document.getElementById('form-grupo-rapido');
        if (form) {
          form.style.display = form.style.display === 'none' ? 'block' : 'none';
          if (form.style.display === 'block') {
            setTimeout(function() {
              document.getElementById('nuevo-grupo-nombre').focus();
            }, 100);
          }
        }
      });
    }

    var btnGuardar = document.getElementById('btn-guardar-grupo-rapido');
    if (btnGuardar && !btnGuardar.dataset.wired) {
      btnGuardar.dataset.wired = '1';
      btnGuardar.addEventListener('click', function() {
        var nombre = document.getElementById('nuevo-grupo-nombre').value.trim();
        var icono = document.getElementById('nuevo-grupo-icono').value.trim() || 'G';
        var color = document.getElementById('nuevo-grupo-color').value || '#f59e0b';

        if (!nombre) { alert('Escribe el nombre del grupo'); return; }

        var existe = (appState.groups || []).some(function(g) {
          return g.name.toLowerCase() === nombre.toLowerCase();
        });
        if (existe) { alert('Ya existe un grupo con ese nombre'); return; }

        var nuevoGrupo = {
          id: 'g_' + Date.now(),
          name: nombre,
          icon: icono,
          color: color
        };
        appState.groups.push(nuevoGrupo);
        if (typeof saveData === 'function') saveData();

        cargarGruposEnSelectRapido();
        document.getElementById('nuevo-prod-grupo').value = nuevoGrupo.id;

        document.getElementById('form-grupo-rapido').style.display = 'none';
        document.getElementById('nuevo-grupo-nombre').value = '';
        document.getElementById('nuevo-grupo-icono').value = '';

        if (typeof renderDBGroupsGrid === 'function') renderDBGroupsGrid();
        if (typeof updateDBGroupDropdowns === 'function') updateDBGroupDropdowns();
        console.log('✅ Grupo creado:', nuevoGrupo.name);
      });
    }
  }

  function wireBotonCrearProducto() {
    var btn = document.getElementById('btn-crear-producto-confirmar');
    if (!btn || btn.dataset.wired) return;
    btn.dataset.wired = '1';

    btn.addEventListener('click', function() {
      var codigo = document.getElementById('nuevo-prod-codigo').value.trim();
      var nombre = document.getElementById('nuevo-prod-nombre').value.trim();
      var grupoId = document.getElementById('nuevo-prod-grupo').value;
      var icono = document.getElementById('nuevo-prod-icono').value.trim() || '📦';
      var desc = document.getElementById('nuevo-prod-desc').value.trim();
      var precioSugerido = parseFloat(document.getElementById('nuevo-prod-precio').value) || 0;
      var errorDiv = document.getElementById('nuevo-prod-error');

      function mostrarError(msg) {
        errorDiv.textContent = '⚠️ ' + msg;
        errorDiv.style.display = 'block';
      }

      if (!nombre) { mostrarError('El nombre es obligatorio'); return; }
      if (!grupoId) { mostrarError('Selecciona un grupo'); return; }

      if (codigo) {
        var dup = (appState.products || []).some(function(p) {
          return (p.code || '').toLowerCase() === codigo.toLowerCase();
        });
        if (dup) { mostrarError('Ya existe un producto con el código "' + codigo + '"'); return; }
      } else {
        codigo = 'PROD-' + Date.now().toString().slice(-6);
      }

      var nuevoProducto = {
        id: 'p_' + Date.now(),
        code: codigo,
        barcode: '750' + Math.floor(1000000000 + Math.random() * 9000000000),
        name: nombre,
        groupId: grupoId,
        price: precioSugerido,
        cost: 0,
        stock: 0,
        status: 'Disponible',
        icon: icono,
        desc: desc,
        modifiers: { milk: false, size: false, sugar: false, extras: false }
      };

      appState.products.push(nuevoProducto);
      if (typeof saveData === 'function') saveData();

      refrescarSelectsProductosEnFilas();

      if (window._filaDestinoParaNuevoProducto !== null) {
        var fila = document.querySelector('#compra-items-body tr[data-idx="' + window._filaDestinoParaNuevoProducto + '"]');
        if (fila) {
          var sel = fila.querySelector('.compra-item-producto');
          if (sel) {
            sel.value = nuevoProducto.id;
            var evt = new Event('change', { bubbles: true });
            sel.dispatchEvent(evt);
          }
        }
      }

      if (typeof renderAllViews === 'function') renderAllViews();
      if (typeof renderDBProductsTable === 'function') renderDBProductsTable();

      cerrarModal('modal-crear-producto-rapido');

      alert('✅ Producto creado:\n\n' +
            'Código: ' + codigo + '\n' +
            'Nombre: ' + nombre + '\n\n' +
            'Se agregó a la compra actual.');

      console.log('✅ Producto nuevo creado:', nuevoProducto);
    });
  }

  function refrescarSelectsProductosEnFilas() {
    var selects = document.querySelectorAll('#compra-items-body .compra-item-producto');
    Array.prototype.forEach.call(selects, function(sel) {
      var valorActual = sel.value;
      var nuevoHtml = '<option value="">-- Seleccionar --</option>' + construirOpcionesProductos();
      sel.innerHTML = nuevoHtml;
      sel.value = valorActual;
    });
  }

  // ---------------------------------------------------------------
  // INICIALIZACIÓN FINAL
  // ---------------------------------------------------------------
  function initCompras() {
    inicializarCompras();
    wireEventosGenerales();   
    wireBotonCrearGrupo();
    wireBotonCrearProducto();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCompras);
  } else {
    initCompras();
  }

  window.addEventListener('load', function() {
    setTimeout(function() {
      wireEventosGenerales();
      wireBotonCrearGrupo();
      wireBotonCrearProducto();
      console.log('✅ FIX: eventos de compras re-enganchados (load)');
    }, 800);
  });

  // Exponer al scope global para listeners manuales / onclick inline
  window.__abrirModalNuevaCompra = abrirModalNuevaCompra;
  window.__agregarFilaItem = agregarFilaItem;
  window.__recalcularTotalesCompra = recalcularTotalesCompra;
  window.__guardarCompra = guardarCompra;
  window.__verCompra = verCompra;
  window.__eliminarCompra = eliminarCompra;

  console.log('✅ Módulo de compras cargado y eventos conectados');

})();