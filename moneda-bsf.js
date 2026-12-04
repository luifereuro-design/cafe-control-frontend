/* ==========================================================================
   MONEDA-BSF.JS - Parche global de moneda: $ → BsF
   Se carga después de app.js y test_grupos.js
   ========================================================================== */

(function() {
  'use strict';

  var MONEDA_BSF = 'BsF';

  // ---------------------------------------------------------------
  // 1. Reemplazo global en tablas y elementos estáticos
  // ---------------------------------------------------------------

  function reemplazarSimboloEnElemento(el) {
    if (!el) return;
    // Solo si el texto empieza con "$" seguido de dígito
    if (/^\$[\d,]+\.\d{2}/.test(el.textContent.trim())) {
      el.textContent = el.textContent.replace(/^\$/, MONEDA_BSF + ' ');
    }
  }

  function reemplazarEnContenedor(selector) {
    var cont = document.querySelector(selector);
    if (!cont) return;
    cont.querySelectorAll('strong, td, span, div').forEach(reemplazarSimboloEnElemento);
  }

  // ---------------------------------------------------------------
  // 2. Envolver funciones que pintan $ manualmente
  // ---------------------------------------------------------------

  // -- Base de datos --
  var _renderDBProductsTable = window.renderDBProductsTable;
  window.renderDBProductsTable = function() {
    if (_renderDBProductsTable) _renderDBProductsTable.apply(this, arguments);
    reemplazarEnContenedor('#db-products-table');
  };

  // -- Inventario --
  var _renderInventoryTable = window.renderInventoryTable;
  window.renderInventoryTable = function() {
    if (_renderInventoryTable) _renderInventoryTable.apply(this, arguments);
    reemplazarEnContenedor('#inventory-table-body');
  };

  // -- Historial de ventas --
  var _renderSalesHistory = window.renderSalesHistory;
  window.renderSalesHistory = function() {
    if (_renderSalesHistory) _renderSalesHistory.apply(this, arguments);
    reemplazarEnContenedor('#sales-history-table');
  };

  // -- Métricas de ventas --
  var _updateStatsAndMetrics = window.updateStatsAndMetrics;
  window.updateStatsAndMetrics = function() {
    if (_updateStatsAndMetrics) _updateStatsAndMetrics.apply(this, arguments);
    ['metric-total-sales', 'metric-avg-ticket'].forEach(function(id) {
      reemplazarSimboloEnElemento(document.getElementById(id));
    });
  };

  // -- Stats de mesas --
  var _actualizarStatsMesas = window.actualizarStatsMesas;
  window.actualizarStatsMesas = function() {
    if (_actualizarStatsMesas) _actualizarStatsMesas.apply(this, arguments);
    reemplazarSimboloEnElemento(document.getElementById('mesas-por-pagar'));
  };

  // -- Cards de mesas --
  var _renderMesaCard = window.renderMesaCard;
  window.renderMesaCard = function(mesa) {
    var html = _renderMesaCard ? _renderMesaCard.apply(this, arguments) : '';
    return html.replace(/\$([\d,]+\.\d{2})/g, MONEDA_BSF + ' $1');
  };

  // -- Caja --
  var _actualizarUICaja = window.actualizarUICaja;
  window.actualizarUICaja = function() {
    if (_actualizarUICaja) _actualizarUICaja.apply(this, arguments);
    var cont = document.getElementById('caja-estado-container');
    if (cont) cont.querySelectorAll('.caja-metrica-valor, .caja-desglose-item strong').forEach(reemplazarSimboloEnElemento);
  };

  // ---------------------------------------------------------------
  // 3. Interceptar window.open para tickets impresos
  // ---------------------------------------------------------------

  function reemplazarEnHTMLTicket(html) {
    // Solo dentro de spans/divs con precios (evita romper JS o CSS)
    return html
      .replace(/(<span[^>]*>)\$([\d,]+\.\d{2})/g, '$1' + MONEDA_BSF + ' $2')
      .replace(/(<div[^>]*>)\$([\d,]+\.\d{2})/g, '$1' + MONEDA_BSF + ' $2')
      .replace(/(<strong[^>]*>)\$([\d,]+\.\d{2})/g, '$1' + MONEDA_BSF + ' $2')
      .replace(/(-\s*)\$([\d,]+\.\d{2})/g, '$1-' + MONEDA_BSF + ' $2');
  }

  var _windowOpen = window.open;
  window.open = function(url, name, features) {
    var win = _windowOpen.apply(this, arguments);
    if (!win) return win;

    var ventanasTicket = ['ImprimirTicket', 'ReimprimirTicket', 'CierreCaja', 'Division', 'Comanda'];
    if (name && ventanasTicket.indexOf(name) !== -1) {
      var _write = win.document.write.bind(win.document);
      win.document.write = function(html) {
        return _write(reemplazarEnHTMLTicket(html));
      };
    }
    return win;
  };

  // ---------------------------------------------------------------
  // 4. Exponer helper global
  // ---------------------------------------------------------------
  window.MONEDA_BSF = MONEDA_BSF;
  window.fmtBsF = function(valor) {
    return MONEDA_BSF + ' ' + Number(valor || 0).toFixed(2);
  };

  console.log('✅ moneda-bsf.js cargado — Moneda global:', MONEDA_BSF);
})();