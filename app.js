finalizarVenta/* ==========================================================================
   CAFE CONTROL - MOTOR COMPLETO ARREGLADO
   ========================================================================== */
// ==========================================================================
// MODIFICADORES POR DEFECTO
// ==========================================================================
var DEFAULT_MODIFICADORES = [
  {
    id: 'mod_tamano',
    nombre: 'Tamaño',
    icono: '🔧',
    tipo: 'unico',        // 'unico' = 1 opción | 'multiple' = varias
    opciones: [
      { nombre: 'Chico', precio: 0 },
      { nombre: 'Mediano', precio: 10 },
      { nombre: 'Grande', precio: 20 }
    ],
    activo: true,
    aplicaA: 'todos',     // 'todos' | 'productos' | 'grupos'
    productos: [],        // IDs de productos (si aplicaA es 'productos')
    grupos: []            // IDs de grupos (si aplicaA es 'grupos')
  },
  {
    id: 'mod_leche',
    nombre: 'Tipo de Leche',
    icono: '🥛',
    tipo: 'unico',
    opciones: [
      { nombre: 'Entera', precio: 0 },
      { nombre: 'Deslactosada', precio: 0 },
      { nombre: 'Avena', precio: 12 },
      { nombre: 'Almendra', precio: 12 }
    ],
    activo: true,
    aplicaA: 'todos',
    productos: [],
    grupos: []
  },
  {
    id: 'mod_azucar',
    nombre: 'Azúcar',
    icono: '🍬',
    tipo: 'unico',
    opciones: [
      { nombre: 'Sin Azúcar', precio: 0 },
      { nombre: 'Normal', precio: 0 },
      { nombre: 'Stevia', precio: 0 }
    ],
    activo: true,
    aplicaA: 'todos',
    productos: [],
    grupos: []
  },
  {
    id: 'mod_extras',
    nombre: 'Extras',
    icono: '✨',
    tipo: 'multiple',
    opciones: [
      { nombre: 'Shot Espresso', precio: 15 },
      { nombre: 'Caramelo', precio: 8 },
      { nombre: 'Crema', precio: 10 }
    ],
    activo: true,
    aplicaA: 'todos',
    productos: [],
    grupos: []
  },
  {
    id: 'mod_sin_ingredientes',
    nombre: 'Sin ingredientes',
    icono: '🚫',
    tipo: 'multiple',
    opciones: [
      { nombre: 'Sin sal', precio: 0 },
      { nombre: 'Sin pimienta', precio: 0 },
      { nombre: 'Sin ajo', precio: 0 },
      { nombre: 'Sin cebolla', precio: 0 }
    ],
    activo: true,
    aplicaA: 'todos',
    productos: [],
    grupos: []
  }
];

// --- USUARIOS POR DEFECTO ---
var DEFAULT_USERS = [
  { id: 'u_admin', username: 'admin', name: 'Administrador Principal', pin: '1234', role: 'admin' },
  { id: 'u_caja1', username: 'cajero1', name: 'Cajero 1 - Turno Manana', pin: '1111', role: 'cashier' },
  { id: 'u_caja2', username: 'cajero2', name: 'Cajero 2 - Turno Tarde', pin: '2222', role: 'cashier' },
  { id: 'u_caja3', username: 'cajero3', name: 'Cajero 3 - Turno Noche', pin: '3333', role: 'cashier' }
];

var DEFAULT_DATABASE = {
  users: DEFAULT_USERS,
  groups: [],
  products: [],
  salesHistory: []
};
var appState = { users: [], groups: [], products: [], salesHistory: [], modificadores: [], libroContable: [], mesas: [] };
var currentUser = null;
var currentCart = [];
var currentCategoryFilter = 'ALL';
var currentCustomizingProduct = null;

// ==========================================================================
// PERSISTENCIA (CONECTADA A RENDER - MULTIUSUARIO)
// ==========================================================================
// ==========================================================================
// CONFIGURACIÓN MULTI-TENANT
// ==========================================================================
// 1. Declaramos EQUIPMENT_ID de forma global para que no choque con otros archivos
window.EQUIPMENT_ID = localStorage.getItem('CAFE_CONTROL_EQUIPMENT');

// Si es una PC nueva (sin ID guardado), generamos uno automáticamente
if (!window.EQUIPMENT_ID) {
  window.EQUIPMENT_ID = generarEquipmentID();
  localStorage.setItem('CAFE_CONTROL_EQUIPMENT', window.EQUIPMENT_ID);
  console.log("🆕 Nuevo Workspace generado:", window.EQUIPMENT_ID);
} else {
  console.log("✅ Workspace cargado:", window.EQUIPMENT_ID);
}

// 2. Configuramos las variables de API usando el Workspace
window.API_KEY = localStorage.getItem('CAFE_CONTROL_API_KEY') || 'mi-clave-secreta-123'; 
window.API_URL = `https://cafe-control-backend.onrender.com/api/data?workspace=${window.EQUIPMENT_ID}`;


// ==========================================================================
// --- FIN CONFIGURACIÓN MULTI-TENANT ---
// Avisar a los demás módulos que los datos ya están listos

async function loadData() {
    console.log("⏳ Cargando datos desde Render...");
    try {
        const response = await fetch(window.API_URL, {
            method: 'GET',
            headers: { 'x-api-key': window.API_KEY }
        });
        if (!response.ok) throw new Error('Error en la red');
        
        const cloud = await response.json();
        
        if (cloud && typeof cloud === 'object') {
            appState = cloud;
            
            // Escudo para que nunca falte el admin
            if (!appState.users || appState.users.length === 0) {
                appState.users = [{ id: 'u_admin', username: 'admin', name: 'Administrador Principal', pin: '1234', role: 'admin' }];
            }
            
            // Asegurar que existan los arrays
            if (!appState.mesas) appState.mesas = [];
            if (!appState.meseros) appState.meseros = [];
            if (!appState.turnos) appState.turnos = [];
            if (!appState.products) appState.products = [];
            if (!appState.salesHistory) appState.salesHistory = [];
            
            console.log('✅ Datos cargados. Usuarios:', appState.users.length, 'Mesas:', appState.mesas.length);
        }
    } catch (error) {
        console.error("❌ Error cargando datos:", error);
        appState.users = [{ id: 'u_admin', username: 'admin', name: 'Administrador Principal', pin: '1234', role: 'admin' }];
    }
    
    // Refrescar Login
    if (typeof renderLoginUserSelect === 'function') renderLoginUserSelect();

    // Forzar repintado
    setTimeout(function() {
        if (typeof actualizarVistaMesas === 'function') actualizarVistaMesas();
        if (typeof renderTablaMeseros === 'function') renderTablaMeseros();
    }, 1000);

    window.dispatchEvent(new Event('datosListos'));
}
// ==========================================================================
// FUNCIONES DE SESIÓN (RECUPERADAS)
// ==========================================================================
function restaurarSesion() {
  try {
    var saved = sessionStorage.getItem('CAFE_CONTROL_SESSION');
    if (saved) {
      var user = JSON.parse(saved);
      if (user && user.id) { currentUser = user; return true; }
    }
  } catch (e) {}
  return false;
}

function guardarSesion() {
  if (currentUser) {
    try { 
      sessionStorage.setItem('CAFE_CONTROL_SESSION', JSON.stringify(currentUser)); 
    } catch (e) {}
  }
}

function limpiarSesion() {
  try { 
    sessionStorage.removeItem('CAFE_CONTROL_SESSION');
    localStorage.removeItem('CAFE_CONTROL_SESSION');
  } catch (e) {}
}

async function saveData() {
    try {
        // 1. Traer lo que hay en el backend AHORA MISMO (lo más nuevo)
        const getRes = await fetch(window.API_URL, { headers: { 'x-api-key': window.API_KEY } });
        let cloudData = {};
        if (getRes.ok) {
            cloudData = await getRes.json();
        }

        // 2. FUSIÓN MAESTRA: Traer del backend lo que no tengo en mi PC
        // USUARIOS
        if (cloudData.users && cloudData.users.length > 0) {
            cloudData.users.forEach(function(cloudUser) {
                var existe = appState.users.find(function(u) { return u.id === cloudUser.id; });
                if (!existe) {
                    appState.users.push(cloudUser); // Si la otra PC lo creó, lo traigo
                }
            });
        }

        // MESAS
        if (cloudData.mesas && cloudData.mesas.length > 0) {
            cloudData.mesas.forEach(function(cloudMesa) {
                var existe = appState.mesas.find(function(m) { return m.id === cloudMesa.id; });
                if (!existe) appState.mesas.push(cloudMesa);
            });
        }

        // MESEROS
        if (cloudData.meseros && cloudData.meseros.length > 0) {
            cloudData.meseros.forEach(function(cloudMesero) {
                var existe = appState.meseros.find(function(m) { return m.id === cloudMesero.id; });
                if (!existe) appState.meseros.push(cloudMesero);
            });
        }

        // TURNOS
        if (cloudData.turnos && cloudData.turnos.length > 0) {
            cloudData.turnos.forEach(function(cloudTurno) {
                var existe = appState.turnos.find(function(t) { return t.id === cloudTurno.id; });
                if (!existe) appState.turnos.push(cloudTurno);
            });
        }

        // 3. Guardar el estado final fusionado en el backend
        const response = await fetch(window.API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': window.API_KEY
            },
            body: JSON.stringify(appState)
        });
        
        if (!response.ok) throw new Error('POST ' + response.status);
        
        console.log("💾 Guardado FUSIONADO OK. Usuarios:", appState.users.length);
        localStorage.setItem('CAFE_BACKUP_LOCAL', JSON.stringify(appState));
        
        return true;
    } catch (error) {
        console.error("❌ Error guardando en la nube:", error);
        return false;
    }
}
// ==========================================================================
// INICIALIZACION
// ==========================================================================
document.addEventListener('DOMContentLoaded', function() {
  loadData();
  initClock();
  initNavigation();
  initEventListeners();
  initSecuritySystem();
  initProductButtons();
  initGroupButtons();
  initBarcode();
  setTimeout(initGestionUsuarios, 700);
  setTimeout(initConfiguracion, 500);
  setTimeout(function() {
    if (document.getElementById('barcode-input')) document.getElementById('barcode-input').focus();
  }, 500);
  setTimeout(verificarEstadoLicencia, 800);
});

// --- RELOJ ---
function initClock() {
  var clockEl = document.getElementById('live-clock');
  if (!clockEl) return;
  function update() {
    var now = new Date();
    clockEl.textContent = now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  update();
  setInterval(update, 1000);
}

// --- NAVEGACION ---
function initNavigation() {
  var navBtns = document.querySelectorAll('.nav-btn');
  navBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      if (btn.classList.contains('admin-only') && (!currentUser || currentUser.role !== 'admin')) {
        alert('Acceso Denegado');
        return;
      }
      navBtns.forEach(function(b) { b.classList.remove('active'); });
      document.querySelectorAll('.tab-pane').forEach(function(p) { p.classList.remove('active'); });
      btn.classList.add('active');
      var targetPane = document.getElementById('tab-' + btn.dataset.tab);
      if (targetPane) targetPane.classList.add('active');
      renderAllViews();
    });
  });
}

// ==========================================================================
// SEGURIDAD - LOGIN
// ==========================================================================
function initSecuritySystem() {
  var restaurado = restaurarSesion();
  renderLoginUserSelect();
  if (restaurado) {
    applyRolePermissions();
    closeModal('modal-login');
    console.log('Sesion restaurada:', currentUser.name);
  } else {
    openModal('modal-login');
  }

  var formLogin = document.getElementById('form-login');
  if (formLogin) {
    formLogin.addEventListener('submit', function(e) {
      e.preventDefault();
      var userId = document.getElementById('login-user-select').value;
      var pin = document.getElementById('login-pin').value.trim();
      var errorMsg = document.getElementById('login-error-msg');
      var user = null;
      for (var i = 0; i < appState.users.length; i++) {
        if (appState.users[i].id === userId) { user = appState.users[i]; break; }
      }
      if (!user || user.pin !== pin) {
        if (errorMsg) { errorMsg.textContent = 'Usuario o PIN incorrecto'; errorMsg.style.display = 'block'; }
        return;
      }
      if (errorMsg) errorMsg.style.display = 'none';
      currentUser = user;
      guardarSesion();
      applyRolePermissions();
      closeModal('modal-login');
      document.getElementById('login-pin').value = '';
      console.log('Login exitoso:', user.name);
    });
  }

  var btnSwitch = document.getElementById('btn-switch-user');
  if (btnSwitch) {
    btnSwitch.addEventListener('click', function() {
      currentUser = null;
      limpiarSesion();
      renderLoginUserSelect();
      document.getElementById('login-pin').value = '';
      var errEl = document.getElementById('login-error-msg');
      if (errEl) errEl.style.display = 'none';
      openModal('modal-login');
    });
  }
}

function renderLoginUserSelect() {
  var select = document.getElementById('login-user-select');
  var quickGrid = document.getElementById('login-users-quick-grid');
  if (!select) return;
  var optsHtml = '';
  appState.users.forEach(function(u) {
    // ✅ AHORA RECONOCE AL MESERO
    var icon = '[C]';
    if (u.role === 'admin') icon = '[A]';
    else if (u.role === 'mesero') icon = '[M]';
    
    optsHtml += '<option value="' + u.id + '">' + icon + ' ' + u.name + '</option>';
  });
  select.innerHTML = optsHtml;
  
  if (quickGrid) {
    var gridHtml = '';
    appState.users.forEach(function(u) {
      // ✅ AHORA RECONOCE AL MESERO
      var label = 'Caja';
      if (u.role === 'admin') label = 'Admin';
      else if (u.role === 'mesero') label = 'Mesero';
      
      gridHtml += '<button type="button" class="btn-quick-user" onclick="selectQuickUser(\'' + u.id + '\')">';
      gridHtml += '<strong>' + label + '</strong><br><small>' + u.name + '</small></button>';
    });
    quickGrid.innerHTML = gridHtml;
  }
  console.log('Login: ' + appState.users.length + ' usuarios cargados');
}
function selectQuickUser(userId) {
  document.getElementById('login-user-select').value = userId;
  document.getElementById('login-pin').focus();
}

function applyRolePermissions() {
  if (!currentUser) return;
  
  var displayName = document.getElementById('user-display-name');
  var displayRole = document.getElementById('user-display-role');
  if (displayName) displayName.textContent = currentUser.name;
  
  if (currentUser.role === 'admin') {
    // ============ ADMIN: Ve TODO ============
    if (displayRole) { displayRole.textContent = 'ADMIN'; displayRole.className = 'role-pill admin'; }
    document.querySelectorAll('.admin-only').forEach(function(el) { el.style.display = ''; });
    
    var navMesas = document.getElementById('nav-mesas');
    if (navMesas) navMesas.style.display = '';
    
    var navCaja = document.querySelector('.nav-btn[data-tab="caja"]');
    if (navCaja) navCaja.style.display = '';
    
  } else {
    // ============ CAJERO Y MESERO: Ocultar admin-only ============
    document.querySelectorAll('.admin-only').forEach(function(el) { el.style.display = 'none'; });
    
    if (currentUser.role === 'mesero') {
      // ✅ MESERO: Solo Mesas y POS (No Caja)
      if (displayRole) { displayRole.textContent = 'MESERO'; displayRole.className = 'role-pill mesero'; }
      
      var navPos = document.querySelector('.nav-btn[data-tab="pos"]');
      if (navPos) navPos.style.display = ''; // Ocultar o mostrar según tu lógica
      
      var navMesas = document.getElementById('nav-mesas');
      if (navMesas) navMesas.style.display = '';
      
      var navCaja = document.querySelector('.nav-btn[data-tab="caja"]');
      if (navCaja) navCaja.style.display = 'none'; // El mesero no toca caja
      
    } else {
      // ✅ CAJERO: POS, Mesas y Caja
      if (displayRole) { displayRole.textContent = 'CAJERO'; displayRole.className = 'role-pill cashier'; }
      
      var navPos = document.querySelector('.nav-btn[data-tab="pos"]');
      if (navPos) navPos.style.display = '';
      
      var navMesas = document.getElementById('nav-mesas');
      if (navMesas) navMesas.style.display = '';
      
      var navCaja = document.querySelector('.nav-btn[data-tab="caja"]');
      if (navCaja) navCaja.style.display = '';
    }
    
    // Ocultar Base de Datos, Inventario, Ventas y Ajustes para ambos
    var navDatabase = document.querySelector('.nav-btn[data-tab="database"]');
    if (navDatabase) navDatabase.style.display = 'none';
    
    var navInventory = document.querySelector('.nav-btn[data-tab="inventory"]');
    if (navInventory) navInventory.style.display = 'none';
    
    var navSales = document.querySelector('.nav-btn[data-tab="sales"]');
    if (navSales) navSales.style.display = 'none';
    
    var navSettings = document.querySelector('.nav-btn[data-tab="settings"]');
    if (navSettings) navSettings.style.display = 'none';
    
    // Ir directo al POS al iniciar sesión
    document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
    document.querySelectorAll('.tab-pane').forEach(function(p) { p.classList.remove('active'); });
    if (navPos) navPos.classList.add('active');
    var posPane = document.getElementById('tab-pos');
    if (posPane) posPane.classList.add('active');
  }
  
  if (typeof actualizarMenuMesas === 'function') { actualizarMenuMesas(); }
  if (typeof verificarEstadoCaja === 'function') { setTimeout(verificarEstadoCaja, 500); }
  
  renderAllViews();
}
// ==========================================================================
// RENDERIZADO GENERAL
// ==========================================================================
function renderAllViews() {
  // 1. Siempre renderizamos el POS (pero de forma más rápida)
  renderCategoryPills();
  renderPOSProducts();
  renderCart();

  // 2. Si es admin, renderizamos el resto (Base de Datos, Inventario, etc.)
  if (currentUser && currentUser.role === 'admin') {
    // Verificamos si la pestaña actual está activa antes de renderizar
    var tabPos = document.getElementById('tab-pos');
    var tabDb = document.getElementById('tab-database');
    var tabInv = document.getElementById('tab-inventory');
    var tabSales = document.getElementById('tab-sales');
    
    // Si estamos en Base de Datos, refrescamos la tabla
    if (tabDb && tabDb.classList.contains('active')) {
      renderDBGroupsGrid();
      renderDBProductsTable();
      updateDBGroupDropdowns();
    }
    // Si estamos en Inventario, refrescamos la tabla
    if (tabInv && tabInv.classList.contains('active')) {
      renderInventoryTable();
    }
    // Si estamos en Ventas, refrescamos el historial
    if (tabSales && tabSales.classList.contains('active')) {
      renderSalesHistory();
    }
    
    // Metricas (estas son rápidas, siempre las actualizamos)
    updateStatsAndMetrics();
  }
}

// ==========================================================================
// POS - CATEGORIAS
// ==========================================================================
function renderCategoryPills() {
  var container = document.getElementById('pos-category-filters');
  if (!container) return;
  var html = '<button class="cat-pill ' + (currentCategoryFilter === 'ALL' ? 'active' : '') + '" data-group="ALL"><i class="fa-solid fa-border-all"></i> Todos</button>';
  appState.groups.forEach(function(group) {
    var isActive = currentCategoryFilter === group.id ? 'active' : '';
    html += '<button class="cat-pill ' + isActive + '" data-group="' + group.id + '"><span>' + group.icon + '</span> ' + group.name + '</button>';
  });
  container.innerHTML = html;
  container.querySelectorAll('.cat-pill').forEach(function(btn) {
    btn.addEventListener('click', function() {
      currentCategoryFilter = btn.dataset.group;
      renderCategoryPills();
      renderPOSProducts();
    });
  });
}

// ==========================================================================
// POS - PRODUCTOS
// ==========================================================================
function renderPOSProducts() {
  var grid = document.getElementById('pos-products-grid');
  var searchEl = document.getElementById('pos-search');
  if (!grid) return;
  
  var search = searchEl ? searchEl.value.toLowerCase().trim() : '';
  var filtered = [];
  
  appState.products.forEach(function(p) {
    // 1. FILTRO: Si es ingrediente o está en el grupo Ingredientes, lo saltamos
    var esIng = p.esIngrediente === true;
    if (!esIng) {
      for (var g = 0; g < appState.groups.length; g++) {
        if (appState.groups[g].id === p.groupId) {
          var n = appState.groups[g].name.toLowerCase();
          if (n.indexOf('ingrediente') !== -1 || n.indexOf('insumo') !== -1) {
            esIng = true;
          }
          break;
        }
      }
    }
    if (esIng) return; // Lo salta, no lo dibuja en el POS

    // 2. FILTRO: Por categoría y búsqueda
    var matchesGroup = currentCategoryFilter === 'ALL' || p.groupId === currentCategoryFilter;
    var matchesSearch = p.name.toLowerCase().indexOf(search) !== -1 || p.code.toLowerCase().indexOf(search) !== -1;
    
    if (matchesGroup && matchesSearch && p.status !== 'Inactivo') {
      filtered.push(p);
    }
  });
  
  if (filtered.length === 0) {
    grid.innerHTML = '<div class="empty-cart" style="grid-column: 1/-1;"><i class="fa-solid fa-mug-saucer"></i><p>No hay articulos.</p></div>';
    return;
  }
  
  var infoTasa = getTasaCambio();
  var html = '';
  
  filtered.forEach(function(p) {
    var isOut = p.stock <= 0 || p.status === 'Agotado';
    var isLow = p.stock > 0 && p.stock <= 5;
    var badge = '';
    if (isOut) badge = '<span class="product-badge out-stock">Agotado</span>';
    else if (isLow) badge = '<span class="product-badge low-stock">Quedan ' + p.stock + '</span>';
    
    html += '<div class="product-card ' + (isOut ? 'disabled' : '') + '" data-id="' + p.id + '">';
    html += badge;
    html += '<div class="product-icon">' + (p.icon || 'C') + '</div>';
    html += '<div class="product-info"><h4>' + p.name + '</h4><p>' + (p.desc || '') + '</p></div>';
    html += '<div class="product-footer">';
    
    if (infoTasa.activo && infoTasa.tasa > 0) {
      var precioUSD = p.price / infoTasa.tasa;
      html += '<div style="display:flex; flex-direction:column;">';
      html += '<span class="product-price" style="color:#10b981;">$' + precioUSD.toFixed(2) + '</span>';
      html += '<span style="font-size:0.7rem; color:#9ca3af; margin-top:2px;">Bs. ' + parseFloat(p.price).toFixed(2) + '</span>';
      html += '</div>';
    } else {
      html += '<span class="product-price">$' + parseFloat(p.price).toFixed(2) + '</span>';
    }
    
    html += '<button class="product-add-btn" ' + (isOut ? 'disabled' : '') + '><i class="fa-solid fa-plus"></i></button>';
    html += '</div></div>';
  });
  
  grid.innerHTML = html;
}
// ==========================================================================
// CARRITO
// ==========================================================================
function addToCart(product, customOptions) {
    // ✅ CANDADO DEFINITIVO CONTRA DOBLE CLIC
  if (window._bloqueoAddToCart) return;
  window._bloqueoAddToCart = true;
  setTimeout(function() { window._bloqueoAddToCart = false; }, 300);
  customOptions = customOptions || {};
  var modificadores = customOptions.modificadores || [];
  var extraPrice = customOptions.extraPrice || 0;
  var finalPrice = parseFloat(product.price) + extraPrice;
  
  // Construir clave única basada en modificadores
  var modsKey = modificadores.map(function(m) {
    return m.modificadorId + ':' + m.opcion;
  }).join('|');
  
  var cartKey = product.id + '||' + modsKey + '||' + (customOptions.instructions || '');
  
  var existing = null;
  for (var i = 0; i < currentCart.length; i++) {
    if (currentCart[i].cartKey === cartKey) { existing = currentCart[i]; break; }
  }
  
  if (existing) {
    if (existing.qty + 1 > product.stock) { alert('Stock insuficiente: ' + product.stock); return; }
    existing.qty += 1;
  } else {
    currentCart.push({
      cartKey: cartKey,
      productId: product.id,
      name: product.name,
      icon: product.icon,
      basePrice: parseFloat(product.price),
      unitPrice: finalPrice,
      qty: 1,
      options: {
        modificadores: modificadores,
        extraPrice: extraPrice,
        instructions: customOptions.instructions || ''
      }
    });
  }
  renderCart();
}

function renderCart() {
  var container = document.getElementById('ticket-items-list');
  var btnCheckout = document.getElementById('btn-checkout');
  if (!container) return;
  if (currentCart.length === 0) {
    container.innerHTML = '<div class="empty-cart"><i class="fa-solid fa-basket-shopping"></i><p>El ticket esta vacio</p><small>Haz clic en un producto</small></div>';
    if (btnCheckout) btnCheckout.disabled = true;
    updateTicketTotals(0);
    return;
  }
  if (btnCheckout) btnCheckout.disabled = false;
  var subtotal = 0;
  var html = '';
  currentCart.forEach(function(item, index) {
    var itemSubtotal = item.unitPrice * item.qty;
    subtotal += itemSubtotal;
    var optParts = [];
    if (item.options.size && item.options.size !== 'Chico') optParts.push('Tam: ' + item.options.size);
    if (item.options.milk) optParts.push('Leche: ' + item.options.milk);
    if (item.options.sugar && item.options.sugar !== 'Azucar Normal') optParts.push(item.options.sugar);
    if (item.options.extras && item.options.extras.length > 0) optParts.push('Extras: ' + item.options.extras.join(', '));
    if (item.options.instructions) optParts.push('Nota: ' + item.options.instructions);
    var optionsStr = optParts.length > 0 ? optParts.join(' | ') : '';
    html += '<div class="cart-item">';
    html += '<div class="cart-item-header"><span>' + (item.icon || 'C') + ' ' + item.name + '</span><span class="cart-item-subtotal">$' + itemSubtotal.toFixed(2) + '</span></div>';
    if (optionsStr) html += '<div class="cart-item-mods">' + optionsStr + '</div>';
    html += '<div class="cart-item-controls">';
    html += '<div class="qty-btn-group">';
    html += '<button class="qty-btn" onclick="updateCartQty(' + index + ', -1)">-</button>';
    html += '<span class="qty-val">' + item.qty + '</span>';
    html += '<button class="qty-btn" onclick="updateCartQty(' + index + ', 1)">+</button>';
    html += '</div>';
    html += '<small class="text-muted">$' + item.unitPrice.toFixed(2) + ' c/u</small>';
    html += '</div></div>';
  });
  container.innerHTML = html;
  updateTicketTotals(subtotal);
}

function updateCartQty(index, change) {
  var item = currentCart[index];
  if (!item) return;
  var product = null;
  for (var i = 0; i < appState.products.length; i++) {
    if (appState.products[i].id === item.productId) { product = appState.products[i]; break; }
  }
  if (change > 0 && product && item.qty + 1 > product.stock) { alert('Stock: ' + product.stock); return; }
  item.qty += change;
  if (item.qty <= 0) currentCart.splice(index, 1);
  renderCart();
}

function updateTicketTotals(subtotal) {
  var applyTaxEl = document.getElementById('apply-tax');
  var discountEl = document.getElementById('summary-discount');
  var applyTax = applyTaxEl ? applyTaxEl.checked : false;
  var discountVal = discountEl ? parseFloat(discountEl.value || 0) : 0;
  var tax = applyTax ? subtotal * 0.16 : 0;
  var total = Math.max(0, subtotal + tax - discountVal);
  var el1 = document.getElementById('summary-subtotal');
  var el2 = document.getElementById('summary-tax');
  var el3 = document.getElementById('summary-total');
  if (el1) el1.textContent = 'BsF ' + subtotal.toFixed(2);
  if (el2) el2.textContent = 'BsF ' + tax.toFixed(2);
  if (el3) el3.textContent = 'BsF ' + total.toFixed(2);
}

// ==========================================================================
// PERSONALIZAR PRODUCTO
// ==========================================================================
function openCustomizeModal(product) {
  currentCustomizingProduct = product;
  document.getElementById('cust-prod-id').value = product.id;
  document.getElementById('cust-prod-title').innerHTML = '⚙️ Personalizar ' + product.name;
  document.getElementById('cust-instructions').value = '';

  // ✅ Modificadores dinámicos
  generarModificadoresDinamicos(product);

  calcularPrecioCustomize();
  openModal('modal-customize');
}

// --- Generar los modificadores dinámicamente según el producto ---
function generarModificadoresDinamicos(product) {
  var contenedor = document.getElementById('cust-modificadores-container');
  if (!contenedor) return;

  // Obtener modificadores que aplican a este producto
  var modsAplicables = [];
  (appState.modificadores || []).forEach(function(mod) {
    if (!mod.activo) return;
    
    var aplica = false;
    
    if (mod.aplicaA === 'todos') {
      aplica = true;
    } else if (mod.aplicaA === 'grupos') {
      if ((mod.grupos || []).indexOf(product.groupId) !== -1) aplica = true;
    } else if (mod.aplicaA === 'productos') {
      if ((mod.productos || []).indexOf(product.id) !== -1) aplica = true;
    }
    
    if (aplica) modsAplicables.push(mod);
  });

  if (modsAplicables.length === 0) {
    contenedor.innerHTML = '<p style="text-align:center; color:#9ca3af; padding:20px;">Este producto no tiene modificadores disponibles.</p>';
    return;
  }

  // Generar HTML
  var html = '';
  modsAplicables.forEach(function(mod) {
    html += '<div class="cust-section" data-mod-id="' + mod.id + '" data-mod-tipo="' + mod.tipo + '">';
    html += '<h4>' + (mod.icono || '🔧') + ' ' + mod.nombre + '</h4>';
    html += '<div class="options-group">';
    
    (mod.opciones || []).forEach(function(op) {
          var precioTxt = op.precio > 0 ? ' (+BsF ' + parseFloat(op.precio).toFixed(2) + ')' : '';
      html += '<button type="button" class="option-pill mod-pill" ' +
              'data-mod-id="' + mod.id + '" ' +
              'data-mod-nombre="' + mod.nombre + '" ' +
              'data-mod-tipo="' + (mod.tipo || 'unico') + '" ' + // <--- ESTO ES CLAVE
              'data-opcion="' + op.nombre + '" ' +
              'data-precio="' + (op.precio || 0) + '">' +
              op.nombre + precioTxt +
              '</button>';
    });
    
    html += '</div>';
    html += '</div>';
  });

  contenedor.innerHTML = html;

  // Wire: clicks en las opciones
  contenedor.querySelectorAll('.mod-pill').forEach(function(pill) {
    pill.addEventListener('click', function() {
      var tipo = this.dataset.modTipo;
      
      if (tipo === 'multiple') {
        this.classList.toggle('active');
      } else {
        var modId = this.dataset.modId;
        contenedor.querySelectorAll('.mod-pill[data-mod-id="' + modId + '"]').forEach(function(p) {
          p.classList.remove('active');
        });
        this.classList.add('active');
      }
      
      calcularPrecioCustomize();
    });
  });
}

// --- Calcular el precio del modal customize ---
function calcularPrecioCustomize() {
  if (!currentCustomizingProduct) return;
  
  var basePrice = parseFloat(currentCustomizingProduct.price) || 0;
  var extra = 0;
  
  document.querySelectorAll('#cust-modificadores-container .mod-pill.active').forEach(function(pill) {
    extra += parseFloat(pill.dataset.precio) || 0;
  });
  
  var total = basePrice + extra;
  var el = document.getElementById('cust-calculated-price');
  if (el) el.textContent = 'BsF ' + total.toFixed(2);
}
// --- Generar los modificadores dinámicamente según el producto ---
function generarModificadoresDinamicos(product) {
  var contenedor = document.getElementById('cust-modificadores-container');
  if (!contenedor) return;

  // Obtener modificadores que aplican a este producto
  var modsAplicables = [];
  (appState.modificadores || []).forEach(function(mod) {
    if (!mod.activo) return; // Ignorar desactivados
    
    var aplica = false;
    
    if (mod.aplicaA === 'todos') {
      aplica = true;
    } else if (mod.aplicaA === 'grupos') {
      if ((mod.grupos || []).indexOf(product.groupId) !== -1) aplica = true;
    } else if (mod.aplicaA === 'productos') {
      if ((mod.productos || []).indexOf(product.id) !== -1) aplica = true;
    }
    
    if (aplica) modsAplicables.push(mod);
  });

  if (modsAplicables.length === 0) {
    contenedor.innerHTML = '<p style="text-align:center; color:#9ca3af; padding:20px;">Este producto no tiene modificadores disponibles.</p>';
    return;
  }

  // Generar HTML
  var html = '';
  modsAplicables.forEach(function(mod) {
    html += '<div class="cust-section" data-mod-id="' + mod.id + '" data-mod-tipo="' + mod.tipo + '">';
    html += '<h4>' + (mod.icono || '🔧') + ' ' + mod.nombre + '</h4>';
    html += '<div class="options-group">';
    
    (mod.opciones || []).forEach(function(op) {
      var precioTxt = op.precio > 0 ? ' (+BsF ' + parseFloat(op.precio).toFixed(2) + ')' : '';
      html += '<button type="button" class="option-pill mod-pill" ' +
              'data-mod-id="' + mod.id + '" ' +
              'data-mod-nombre="' + mod.nombre + '" ' +
              'data-mod-tipo="' + mod.tipo + '" ' +
              'data-opcion="' + op.nombre + '" ' +
              'data-precio="' + (op.precio || 0) + '">' +
              op.nombre + precioTxt +
              '</button>';
    });
    
    html += '</div>';
    html += '</div>';
  });

  contenedor.innerHTML = html;

  // Wire: clicks en las opciones
  contenedor.querySelectorAll('.mod-pill').forEach(function(pill) {
    pill.addEventListener('click', function() {
      var tipo = this.dataset.modTipo;
      
      if (tipo === 'multiple') {
        // Toggle (marcar/desmarcar)
        this.classList.toggle('active');
      } else {
        // Único: desmarcar los demás del mismo modificador
        var modId = this.dataset.modId;
        contenedor.querySelectorAll('.mod-pill[data-mod-id="' + modId + '"]').forEach(function(p) {
          p.classList.remove('active');
        });
        this.classList.add('active');
      }
      
      calcularPrecioCustomize();
    });
  });
}

// --- Calcular el precio del modal customize ---
function calcularPrecioCustomize() {
  if (!currentCustomizingProduct) return;
  
  var basePrice = parseFloat(currentCustomizingProduct.price) || 0;
  var extra = 0;
  
  document.querySelectorAll('#cust-modificadores-container .mod-pill.active').forEach(function(pill) {
    extra += parseFloat(pill.dataset.precio) || 0;
  });
  
  var total = basePrice + extra;
  var el = document.getElementById('cust-calculated-price');
  if (el) el.textContent = 'BsF ' + total.toFixed(2);
}


function calculateCustomizePrice() {
  if (!currentCustomizingProduct) return;
  var basePrice = parseFloat(currentCustomizingProduct.price);
  var extraCost = 0;
  document.querySelectorAll('#modal-customize .option-pill.active').forEach(function(pill) {
    extraCost += parseFloat(pill.dataset.price || 0);
  });
  var el = document.getElementById('cust-calculated-price');
  if (el) el.textContent = 'BsF ' + (basePrice + extraCost).toFixed(2);
}

// ==========================================================================
// MODALES
// ==========================================================================
function openModal(id) { var el = document.getElementById(id); if (el) el.classList.add('active'); }
function closeModal(id) { var el = document.getElementById(id); if (el) el.classList.remove('active'); }

// ==========================================================================
// BASE DE DATOS - GRUPOS
// ==========================================================================
function renderDBGroupsGrid() {
  var container = document.getElementById('db-groups-grid');
  if (!container) return;
  var html = '';
  appState.groups.forEach(function(group) {
    var count = 0;
    appState.products.forEach(function(p) { if (p.groupId === group.id) count++; });
    
    // ✅ Tarjeta clickeable para filtrar productos
    html += '<div class="group-card" onclick="filtrarPorGrupo(\'' + group.id + '\')" style="border-left: 4px solid ' + (group.color || '#d97706') + '; cursor:pointer;">';
    html += '<div class="group-card-left">';
    html += '<div class="group-icon-badge" style="background: ' + (group.color || '#d97706') + '">' + (group.icon || 'G') + '</div>';
    html += '<div class="group-info"><h4>' + group.name + '</h4><span>' + count + ' articulos</span></div>';
    html += '</div>';
    html += '<div class="group-actions">';
    // ✅ stopPropagation para que los botones no activen el filtro
    html += '<button onclick="event.stopPropagation(); editGroup(\'' + group.id + '\')" title="Editar"><i class="fa-solid fa-pen"></i></button>';
    html += '<button onclick="event.stopPropagation(); deleteGroup(\'' + group.id + '\')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>';
    html += '</div></div>';
  });
  container.innerHTML = html;
}

// ✅ Nueva función para filtrar productos por grupo
function filtrarPorGrupo(groupId) {
  var filterSelect = document.getElementById('db-filter-group');
  if (filterSelect) {
    filterSelect.value = groupId;
    // Disparar el evento change
    var event = new Event('change', { bubbles: true });
    filterSelect.dispatchEvent(event);
  }
  
  // También renderizar la tabla
  if (typeof renderDBProductsTable === 'function') {
    renderDBProductsTable();
  }
  
  console.log('Filtrando por grupo:', groupId);
}
// ==========================================================================
// BASE DE DATOS - PRODUCTOS
// ==========================================================================
function renderDBProductsTable() {
  var table = document.getElementById('db-products-table');
  if (!table) return;
  var filterGroup = document.getElementById('db-filter-group');
  var searchInput = document.getElementById('db-search-input');
  var filter = filterGroup ? filterGroup.value : 'ALL';
  var search = searchInput ? searchInput.value.toLowerCase().trim() : '';
  var filtered = [];
  appState.products.forEach(function(p) {
    var mg = filter === 'ALL' || p.groupId === filter;
    var ms = p.name.toLowerCase().indexOf(search) !== -1 || p.code.toLowerCase().indexOf(search) !== -1;
    if (mg && ms) filtered.push(p);
  });
  if (filtered.length === 0) {
    table.innerHTML = '<tr><td colspan="9" style="text-align:center; padding: 20px; color: #9ca3af;">No hay articulos.</td></tr>';
    return;
  }
  var html = '';
  filtered.forEach(function(p) {
    var group = null;
    for (var i = 0; i < appState.groups.length; i++) {
      if (appState.groups[i].id === p.groupId) { group = appState.groups[i]; break; }
    }
    var groupName = group ? ((group.icon || '') + ' ' + group.name) : p.groupId;
    var statusClass = p.status.toLowerCase();
    var modsList = [];
    if (p.modifiers && p.modifiers.milk) modsList.push('Leche');
    if (p.modifiers && p.modifiers.size) modsList.push('Tamano');
    if (p.modifiers && p.modifiers.sugar) modsList.push('Azucar');
    if (p.modifiers && p.modifiers.extras) modsList.push('Extras');
    var barcodeLine = p.barcode ? '<div style="font-size:0.7rem; color:#f59e0b;">Cod: ' + p.barcode + '</div>' : '';
    html += '<tr>';
    html += '<td><strong>' + p.code + '</strong>' + barcodeLine + '</td>';
    html += '<td><div style="display:flex; align-items:center; gap:8px;"><span style="font-size:1.2rem;">' + (p.icon || 'C') + '</span><div><strong>' + p.name + '</strong><div style="font-size:0.75rem; color:#9ca3af;">' + (p.desc || '') + '</div></div></div></td>';
    html += '<td>' + groupName + '</td>';
    html += '<td><strong style="color:#f59e0b;">$' + parseFloat(p.price).toFixed(2) + '</strong></td>';
    html += '<td>$' + parseFloat(p.cost || 0).toFixed(2) + '</td>';
    html += '<td><strong>' + p.stock + '</strong></td>';
    html += '<td><span class="badge-status ' + statusClass + '">' + p.status + '</span></td>';
    html += '<td><small style="color:#9ca3af;">' + (modsList.join(', ') || 'Ninguno') + '</small></td>';
    html += '<td>';
    html += '<button class="btn btn-secondary btn-icon" style="width:30px; height:30px;" onclick="editProduct(\'' + p.id + '\')"><i class="fa-solid fa-pen"></i></button> ';
    html += '<button class="btn btn-danger btn-icon" style="width:30px; height:30px;" onclick="deleteProduct(\'' + p.id + '\')"><i class="fa-solid fa-trash"></i></button>';
    html += '</td></tr>';
  });
  table.innerHTML = html;
}

function updateDBGroupDropdowns() {
  var filterSelect = document.getElementById('db-filter-group');
  var formSelect = document.getElementById('prod-group');
  var optionsHtml = '';
  appState.groups.forEach(function(g) {
    optionsHtml += '<option value="' + g.id + '">' + (g.icon || '') + ' ' + g.name + '</option>';
  });
  if (filterSelect) filterSelect.innerHTML = '<option value="ALL">Todos los grupos</option>' + optionsHtml;
  if (formSelect) formSelect.innerHTML = optionsHtml;
}

// ==========================================================================
// CRUD PRODUCTOS
// ==========================================================================
/* ============================================================
   ✅ FIX BUG 1: editProduct ya NO borra el producto
   Ahora carga los datos en el modal y lo abre correctamente.
   ============================================================ */
  function editProduct(id) {
  var p = null;
  for (var i = 0; i < appState.products.length; i++) {
    if (appState.products[i].id === id) { p = appState.products[i]; break; }
  }
  if (!p) { alert('Producto no encontrado'); return; }
  document.getElementById('modal-product-title').innerHTML = '<i class="fa-solid fa-pen"></i> Editar: ' + p.name;
  document.getElementById('prod-id').value = p.id;
  document.getElementById('prod-code').value = p.code;
  var bc = document.getElementById('prod-barcode');
  if (bc) bc.value = p.barcode || '';
  document.getElementById('prod-name').value = p.name;
  document.getElementById('prod-group').value = p.groupId;
  document.getElementById('prod-price').value = p.price;
  document.getElementById('prod-cost').value = p.cost || 0;
  document.getElementById('prod-stock').value = p.stock;
  document.getElementById('prod-status').value = p.status;
  document.getElementById('prod-desc').value = p.desc || '';
  var iconEl = document.getElementById('prod-icon');
  if (iconEl) iconEl.value = p.icon || 'C';
  if (p.modifiers) {
    var mm = document.getElementById('mod-milk');   if (mm) mm.checked = !!p.modifiers.milk;
    var ms = document.getElementById('mod-size');   if (ms) ms.checked = !!p.modifiers.size;
    var msug = document.getElementById('mod-sugar'); if (msug) msug.checked = !!p.modifiers.sugar;
    var me = document.getElementById('mod-extras'); if (me) me.checked = !!p.modifiers.extras;
    // ✅ Configurar el checkbox de "Es Ingrediente" al abrir el modal
  setTimeout(function() {
    var chkIng = document.getElementById('prod-es-ingrediente');
    var inputPrecio = document.getElementById('prod-price');
    var inputCosto = document.getElementById('prod-cost');
    
    if (chkIng && !chkIng.dataset.init) {
      chkIng.dataset.init = '1';
           chkIng.addEventListener('change', function() {
        if (this.checked) {
          // ✅ Si es ingrediente: bloqueamos SOLO el Precio de Venta
          inputPrecio.style.opacity = '0.4';
          inputPrecio.style.pointerEvents = 'none';
          if (!inputPrecio.value || inputPrecio.value == 0) inputPrecio.value = 0;
          
          // ✅ El COSTO lo dejamos TOTALMENTE LIBRE para que puedas editarlo
          inputCosto.style.opacity = '1';
          inputCosto.style.pointerEvents = 'auto';
        } else {
          // Si NO es ingrediente: desbloqueamos todo
          inputPrecio.style.opacity = '1';
          inputPrecio.style.pointerEvents = 'auto';
          inputCosto.style.opacity = '1';
          inputCosto.style.pointerEvents = 'auto';
        }
      });
      
      // Disparar el evento si ya está marcado al abrir
      if (chkIng.checked) chkIng.dispatchEvent(new Event('change'));
    }
  }, 100);
  }

  // ✅ NUEVO: Cargar receta e ingrediente
  var esIngEl = document.getElementById('prod-es-ingrediente');
  if (esIngEl) esIngEl.checked = !!p.esIngrediente;
  
  recetaTemporal = JSON.parse(JSON.stringify(p.receta || []));
  renderRecetaTemporal();
  cargarSelectIngredientes(p.id);

  openModal('modal-product');
}
// ============================================================
// ✅ SISTEMA DE RECETAS / INGREDIENTES
// ============================================================
var recetaTemporal = [];

function renderRecetaTemporal() {
  var cont = document.getElementById('prod-receta-lista');
  if (!cont) return;
  
  if (recetaTemporal.length === 0) {
    cont.innerHTML = '<p style="color:#9ca3af; text-align:center; font-size:0.85rem; margin:0;">Sin ingredientes. Agregá uno abajo.</p>';
    return;
  }
  
  var html = '';
  recetaTemporal.forEach(function(r, i) {
    var ing = null;
    for (var j = 0; j < appState.products.length; j++) {
      if (appState.products[j].id === r.ingredienteId) { ing = appState.products[j]; break; }
    }
    var nombre = ing ? ing.name : '(Eliminado)';
    var stock = ing ? ing.stock : 0;
    
    html += '<div style="display:flex; justify-content:space-between; align-items:center; padding:8px 10px; background:rgba(245,158,11,0.08); border:1px solid rgba(245,158,11,0.25); border-radius:6px; margin-bottom:6px;">';
    html += '<div style="flex:1;"><strong style="color:#fff; font-size:0.85rem;">' + nombre + '</strong> <span style="color:#9ca3af; font-size:0.75rem;">(Stock: ' + stock + ')</span></div>';
    html += '<div style="display:flex; align-items:center; gap:8px;">';
    html += '<span style="color:#f59e0b; font-weight:700; font-size:0.9rem;">× ' + r.cantidad + '</span>';
    html += '<button type="button" onclick="eliminarIngredienteReceta(' + i + ')" style="background:#ef4444; border:none; border-radius:4px; color:#fff; width:26px; height:26px; cursor:pointer;"><i class="fa-solid fa-trash" style="font-size:0.75rem;"></i></button>';
    html += '</div></div>';
  });
  
  cont.innerHTML = html;
}

function cargarSelectIngredientes(excluirId) {
  var sel = document.getElementById('prod-receta-select');
  if (!sel) return;
  
  var html = '<option value="">Seleccionar ingrediente...</option>';
  appState.products.forEach(function(p) {
    if (p.id === excluirId) return;
    html += '<option value="' + p.id + '">' + (p.icon || '') + ' ' + p.name + ' (Stock: ' + p.stock + ')</option>';
  });
  sel.innerHTML = html;
}

function agregarIngredienteReceta() {
  var sel = document.getElementById('prod-receta-select');
  var cantEl = document.getElementById('prod-receta-cantidad');
  if (!sel || !cantEl) return;
  
  var ingId = sel.value;
  var cant = parseFloat(cantEl.value);
  
  if (!ingId) { alert('Seleccioná un ingrediente'); return; }
  if (!cant || cant <= 0) { alert('La cantidad debe ser mayor a 0'); return; }
  
  for (var i = 0; i < recetaTemporal.length; i++) {
    if (recetaTemporal[i].ingredienteId === ingId) {
      recetaTemporal[i].cantidad += cant;
      renderRecetaTemporal();
      sel.value = '';
      cantEl.value = 1;
      return;
    }
  }
  
  recetaTemporal.push({ ingredienteId: ingId, cantidad: cant });
  renderRecetaTemporal();
  sel.value = '';
  cantEl.value = 1;
}

function eliminarIngredienteReceta(index) {
  recetaTemporal.splice(index, 1);
  renderRecetaTemporal();
}

// Wire del botón (se conecta una sola vez)
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    var btnAdd = document.getElementById('btn-prod-receta-add');
    if (btnAdd && !btnAdd.dataset.init) {
      btnAdd.dataset.init = '1';
      btnAdd.addEventListener('click', agregarIngredienteReceta);
    }
  }, 1000);
});

// ==========================================================================
// CRUD GRUPOS
// ==========================================================================
function editGroup(id) {
  var g = null;
  for (var i = 0; i < appState.groups.length; i++) {
    if (appState.groups[i].id === id) { g = appState.groups[i]; break; }
  }
  if (!g) { alert('Grupo no encontrado'); return; }
  document.getElementById('modal-group-title').innerHTML = '<i class="fa-solid fa-pen"></i> Editar: ' + g.name;
  document.getElementById('group-id').value = g.id;
  document.getElementById('group-name').value = g.name;
  document.getElementById('group-icon').value = g.icon || 'G';
  document.getElementById('group-color').value = g.color || '#d97706';
  openModal('modal-group');
}

function deleteGroup(id) {
  var g = null;
  for (var i = 0; i < appState.groups.length; i++) {
    if (appState.groups[i].id === id) { g = appState.groups[i]; break; }
  }
  if (!g) return;
  var count = 0;
  appState.products.forEach(function(p) { if (p.groupId === id) count++; });
  if (count > 0) { alert('No puedes eliminar "' + g.name + '" porque tiene ' + count + ' articulos.'); return; }
  if (confirm('Eliminar el grupo "' + g.name + '"?')) {
    appState.groups = appState.groups.filter(function(group) { return group.id !== id; });
    saveData();
    renderAllViews();
    alert('Grupo eliminado');
  }
}
function deleteProduct(id) {
  var p = null;
  for (var i = 0; i < appState.products.length; i++) {
    if (appState.products[i].id === id) { p = appState.products[i]; break; }
  }
  if (!p) return;
  
  if (confirm('¿Eliminar el producto "' + p.name + '"?')) {
    appState.products = appState.products.filter(function(prod) { return prod.id !== id; });
    saveData();
    renderAllViews();
    alert('Producto eliminado');
  }
}

// ==========================================================================
// INVENTARIO - CON CANTIDAD MANUAL
// ==========================================================================
function renderInventoryTable() {
  var tbody = document.getElementById('inventory-table-body');
  if (!tbody) return;
  var html = '';
  appState.products.forEach(function(p) {
    var group = null;
    for (var i = 0; i < appState.groups.length; i++) {
      if (appState.groups[i].id === p.groupId) { group = appState.groups[i]; break; }
    }
    var statusBadge = '<span class="badge-status disponible">Normal</span>';
    if (p.stock === 0 || p.status === 'Agotado') statusBadge = '<span class="badge-status agotado">Agotado</span>';
    else if (p.stock <= 5) statusBadge = '<span class="badge-status inactivo" style="background:rgba(245,158,11,0.2); color:#f59e0b;">Stock Bajo</span>';
    
    html += '<tr>';
    html += '<td><strong>' + (p.icon || 'C') + ' ' + p.name + '</strong><div style="font-size:0.75rem; color:#9ca3af;">' + p.code + '</div></td>';
    html += '<td>' + (group ? group.name : '') + '</td>';
    html += '<td>$' + parseFloat(p.price).toFixed(2) + '</td>';
    html += '<td><strong style="font-size:1.2rem; color:#f59e0b;">' + p.stock + '</strong></td>';
    html += '<td>' + statusBadge + '</td>';
    html += '<td>';
    html += '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">';
    html += '<input type="number" id="stock-input-' + p.id + '" value="' + p.stock + '" min="0" step="1" style="width:90px; padding:8px 10px; background:rgba(0,0,0,0.4); border:2px solid rgba(245,158,11,0.4); border-radius:8px; color:#fff; text-align:center; font-weight:700; font-size:1rem;">';
    html += '<button class="btn btn-success" style="padding:8px 14px; font-size:0.85rem;" onclick="setStockManual(\'' + p.id + '\')"><i class="fa-solid fa-floppy-disk"></i> Guardar</button>';
    html += '</div>';
    html += '<div style="display:flex; gap:4px; margin-top:8px; flex-wrap:wrap;">';
    html += '<button class="btn btn-secondary" style="padding:4px 10px; font-size:0.75rem;" onclick="adjustStock(\'' + p.id + '\', 1)">+1</button>';
    html += '<button class="btn btn-secondary" style="padding:4px 10px; font-size:0.75rem;" onclick="adjustStock(\'' + p.id + '\', 5)">+5</button>';
    html += '<button class="btn btn-secondary" style="padding:4px 10px; font-size:0.75rem;" onclick="adjustStock(\'' + p.id + '\', 10)">+10</button>';
    html += '<button class="btn btn-secondary" style="padding:4px 10px; font-size:0.75rem;" onclick="adjustStock(\'' + p.id + '\', 25)">+25</button>';
    html += '<button class="btn btn-secondary" style="padding:4px 10px; font-size:0.75rem;" onclick="adjustStock(\'' + p.id + '\', 50)">+50</button>';
    html += '<button class="btn btn-secondary" style="padding:4px 10px; font-size:0.75rem;" onclick="adjustStock(\'' + p.id + '\', 100)">+100</button>';
    html += '<button class="btn btn-secondary" style="padding:4px 10px; font-size:0.75rem;" onclick="adjustStock(\'' + p.id + '\', -1)">-1</button>';
    html += '<button class="btn btn-danger" style="padding:4px 10px; font-size:0.75rem;" onclick="setStockZero(\'' + p.id + '\')">= 0</button>';
    html += '</div>';
    html += '</td></tr>';
  });
  tbody.innerHTML = html;
}

function setStockManual(prodId) {
  var inputEl = document.getElementById('stock-input-' + prodId);
  if (!inputEl) return;
  var nuevaCantidad = parseInt(inputEl.value);
  if (isNaN(nuevaCantidad) || nuevaCantidad < 0) {
    alert('Cantidad invalida. Debe ser un numero mayor o igual a 0.');
    return;
  }
  for (var i = 0; i < appState.products.length; i++) {
    if (appState.products[i].id === prodId) {
      appState.products[i].stock = nuevaCantidad;
      if (nuevaCantidad === 0) appState.products[i].status = 'Agotado';
      else if (appState.products[i].status === 'Agotado') appState.products[i].status = 'Disponible';
      break;
    }
  }
  saveData();
  renderAllViews();
  mostrarToastInventario('Stock actualizado a ' + nuevaCantidad + ' unidades', 'success');
}

function adjustStock(prodId, amount) {
  for (var i = 0; i < appState.products.length; i++) {
    if (appState.products[i].id === prodId) {
      var nuevoStock = appState.products[i].stock + amount;
      if (nuevoStock < 0) nuevoStock = 0;
      appState.products[i].stock = nuevoStock;
      if (nuevoStock === 0) appState.products[i].status = 'Agotado';
      else if (appState.products[i].status === 'Agotado') appState.products[i].status = 'Disponible';
      break;
    }
  }
  saveData();
  renderAllViews();
  mostrarToastInventario((amount > 0 ? '+' : '') + amount + ' aplicado', 'success');
}

function setStockZero(prodId) {
  var p = null;
  for (var i = 0; i < appState.products.length; i++) {
    if (appState.products[i].id === prodId) { p = appState.products[i]; break; }
  }
  if (!p) return;
  if (confirm('¿Poner el stock de "' + p.name + '" en 0?')) {
    p.stock = 0;
    p.status = 'Agotado';
    saveData();
    renderAllViews();
    mostrarToastInventario('Stock de ' + p.name + ' en 0', 'warning');
  }
}

function mostrarToastInventario(mensaje, tipo) {
  var colores = { 'success': '#10b981', 'error': '#ef4444', 'warning': '#f59e0b', 'info': '#3b82f6' };
  var existingToast = document.getElementById('inv-toast');
  if (existingToast) existingToast.remove();
  var toast = document.createElement('div');
  toast.id = 'inv-toast';
  toast.style.cssText = 'position:fixed;bottom:30px;right:30px;background:' + (colores[tipo] || colores.success) + ';color:white;padding:16px 24px;border-radius:12px;font-weight:600;box-shadow:0 10px 40px rgba(0,0,0,0.4);z-index:99999;font-size:0.95rem;max-width:400px;';
  toast.textContent = mensaje;
  document.body.appendChild(toast);
  setTimeout(function() {
    toast.style.transition = 'opacity 0.4s';
    toast.style.opacity = '0';
    setTimeout(function() { toast.remove(); }, 400);
  }, 2500);
}

function updateStatsAndMetrics() {
  var lowStockCount = 0;
  var totalStock = 0;
  appState.products.forEach(function(p) {
    if (p.stock <= 5) lowStockCount++;
    totalStock += p.stock;
  });
  var el1 = document.getElementById('stat-low-stock');
  var el2 = document.getElementById('stat-total-stock');
  if (el1) el1.textContent = lowStockCount + ' por agotarse';
  if (el2) el2.textContent = totalStock + ' articulos';
  var totalSalesAmt = 0;
  appState.salesHistory.forEach(function(s) { totalSalesAmt += s.total; });
  var ordersCount = appState.salesHistory.length;
  var avgTicket = ordersCount > 0 ? totalSalesAmt / ordersCount : 0;
  var el3 = document.getElementById('metric-total-sales');
  var el4 = document.getElementById('metric-orders-count');
  var el5 = document.getElementById('metric-avg-ticket');
  if (el3) el3.textContent = 'BsF ' + totalSalesAmt.toFixed(2);
  if (el4) el4.textContent = ordersCount;
  if (el5) el5.textContent = 'BsF ' + avgTicket.toFixed(2);
}

// ==========================================================================
// HISTORIAL DE VENTAS
// ==========================================================================
function renderSalesHistory() {
  var tbody = document.getElementById('sales-history-table');
  if (!tbody) return;
  if (appState.salesHistory.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding: 20px; color: #9ca3af;">Sin ventas registradas.</td></tr>';
    return;
  }
  var html = '';
  appState.salesHistory.forEach(function(sale) {
    html += '<tr>';
    html += '<td><strong>' + sale.ticketId + '</strong></td>';
    html += '<td>' + sale.date + '</td>';
    html += '<td><span class="role-pill cashier">' + (sale.cashierName || 'Cajero') + '</span></td>';
    html += '<td>' + sale.customer + ' (' + sale.orderType + ')</td>';
    html += '<td>' + sale.itemsCount + ' items</td>';
    html += '<td><span class="badge-status disponible">' + sale.method + '</span></td>';
    html += '<td><strong style="color:#f59e0b;">$' + parseFloat(sale.total).toFixed(2) + '</strong></td>';
    html += '<td><button class="btn btn-secondary btn-icon" style="width:28px; height:28px;" onclick="reimprimirTicket(\'' + sale.ticketId + '\')"><i class="fa-solid fa-print"></i></button></td>';
    html += '</tr>';
  });
  tbody.innerHTML = html;
}

// ==========================================================================
// EVENT LISTENERS
// ==========================================================================
function initEventListeners() {
    // ✅ Listener para botones [data-close] (Cancelar, Cerrar, X)
  document.querySelectorAll('[data-close]').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      var modalId = btn.dataset.close;
      if (modalId) {
        closeModal(modalId);
      }
    });
  });

     // ✅ Bloquear tecla ESC SOLO en el modal de login
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      var loginModal = document.getElementById('modal-login');
      if (loginModal && loginModal.classList.contains('active')) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    }
  });

   
 // ✅ Los modales SOLO se cierran con los botones (Cancelar/Cerrar/X/Guardar)
// ✅ NO se cierran al hacer clic fuera del modal
document.querySelectorAll('.modal-backdrop').forEach(function(backdrop) {
  backdrop.addEventListener('click', function(e) {
    // Solo bloquea si el clic fue DIRECTO en el backdrop (no en un hijo)
    if (e.target === backdrop) {
      e.stopPropagation();
      e.preventDefault();
    }
    // Si el clic fue en un hijo (botón, input, etc.), no hacemos nada
  });
});
  var posSearch = document.getElementById('pos-search');
  if (posSearch) posSearch.addEventListener('input', renderPOSProducts);
  var dbFilter = document.getElementById('db-filter-group');
  if (dbFilter) dbFilter.addEventListener('change', renderDBProductsTable);
  var dbSearch = document.getElementById('db-search-input');
  if (dbSearch) dbSearch.addEventListener('input', renderDBProductsTable);
  var applyTax = document.getElementById('apply-tax');
  if (applyTax) applyTax.addEventListener('change', function() { renderCart(); });
  var discount = document.getElementById('summary-discount');
  if (discount) discount.addEventListener('input', function() { renderCart(); });
  var btnClear = document.getElementById('btn-clear-ticket');
  if (btnClear) {
    btnClear.addEventListener('click', function() {
      if (currentCart.length === 0) return;
      if (confirm('Limpiar ticket?')) { currentCart = []; renderCart(); }
    });
  }
  var btnCheckout = document.getElementById('btn-checkout');
  if (btnCheckout) {
    btnCheckout.addEventListener('click', function() {
      if (currentCart.length === 0) return;
      var applyTax = document.getElementById('apply-tax').checked;
      var discount = parseFloat(document.getElementById('summary-discount').value || 0);
      var subtotal = 0;
      currentCart.forEach(function(i) { subtotal += i.unitPrice * i.qty; });
      var tax = applyTax ? subtotal * 0.16 : 0;
      var total = Math.max(0, subtotal + tax - discount);
      document.getElementById('checkout-total-amount').textContent = 'BsF ' + total.toFixed(2);
      document.getElementById('cash-given').value = '';
      document.getElementById('checkout-change-amount').textContent = '$0.00';
      renderReceiptPreview(subtotal, tax, discount, total);
      openModal('modal-checkout');
    });
  }
  document.querySelectorAll('.pay-method-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.pay-method-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      var cashGroup = document.getElementById('cash-tendered-group');
      if (cashGroup) cashGroup.style.display = btn.dataset.method === 'Efectivo' ? 'block' : 'none';
    });
  });
  document.querySelectorAll('.btn-cash-quick').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var total = parseFloat(document.getElementById('checkout-total-amount').textContent.replace('BsF ', '')) || 0;
      if (btn.id === 'btn-exact-cash') document.getElementById('cash-given').value = total.toFixed(2);
      else document.getElementById('cash-given').value = btn.dataset.amount;
      calcularCambio();
    });
  });
    var cashGiven = document.getElementById('cash-given');
  if (cashGiven) {
    cashGiven.addEventListener('input', calcularCambio);
  }

    var btnPrint = document.getElementById('btn-print-receipt');
  if (btnPrint) btnPrint.addEventListener('click', function() { imprimirTicketTermico(); });
  document.addEventListener('click', function(e) {
    var pill = e.target.closest('.option-pill');
    if (pill && pill.closest('#modal-customize')) {
      var type = pill.dataset.type;
      if (type === 'extra') pill.classList.toggle('active');
      else {
        var parent = pill.closest('.options-group');
        if (parent) parent.querySelectorAll('.option-pill').forEach(function(p) { p.classList.remove('active'); });
        pill.classList.add('active');
      }
      calculateCustomizePrice();
    }
  });
  // ✅ NUEVO: Listener del botón "Agregar" del modal customize (dinámico)

var btnAddCustom = document.getElementById('btn-add-customized-to-cart');
  if (btnAddCustom) {
    btnAddCustom.addEventListener('click', function() {
      if (!currentCustomizingProduct) return;
      var product = currentCustomizingProduct;
      
      // Recopilar modificadores seleccionados
      var modsSeleccionados = [];
      var extraPrice = 0;
      
      document.querySelectorAll('#cust-modificadores-container .mod-pill.active').forEach(function(pill) {
        var precio = parseFloat(pill.dataset.precio) || 0;
        modsSeleccionados.push({
          modificadorId: pill.dataset.modId,
          modificadorNombre: pill.dataset.modNombre,
          opcion: pill.dataset.opcion,
          precio: precio
        });
        extraPrice += precio;
      });
      
      var instructions = document.getElementById('cust-instructions').value.trim();
      
      addToCart(product, {
        modificadores: modsSeleccionados,
        extraPrice: extraPrice,
        instructions: instructions
      });
      
      closeModal('modal-customize');
    });
  }
}

// ==========================================================================
// REGISTRAR BOTONES
// ==========================================================================
// ==========================================================================
// REGISTRAR BOTONES
// ==========================================================================
function initProductButtons() {
  var btnAdd = document.getElementById('btn-add-product');
  if (btnAdd) {
    btnAdd.addEventListener('click', function() {
      var titleEl = document.getElementById('modal-product-title');
      if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-plus"></i> Nuevo Articulo';
      
      var form = document.getElementById('form-product');
      if (form) form.reset();
      
      document.getElementById('prod-id').value = '';
      document.getElementById('prod-code').value = 'PROD-' + Math.floor(100 + Math.random() * 900);
      
      var bc = document.getElementById('prod-barcode');
      if (bc) bc.value = '';

      // Reiniciar la receta temporal
      if (typeof recetaTemporal !== 'undefined') {
        recetaTemporal = [];
        if (typeof renderRecetaTemporal === 'function') renderRecetaTemporal();
        if (typeof cargarSelectIngredientes === 'function') cargarSelectIngredientes(null);
      }

      openModal('modal-product');
    });
  }

  var formProduct = document.getElementById('form-product');
  if (formProduct) {
    // Clonamos el formulario para eliminar cualquier evento viejo que esté interfiriendo
    var newForm = formProduct.cloneNode(true);
    formProduct.parentNode.replaceChild(newForm, formProduct);
    
    newForm.addEventListener('submit', function(e) {
      e.preventDefault();
      
      function getVal(id, fallback) {
        var el = document.getElementById(id);
        return el ? el.value : fallback;
      }
      function getChecked(id) {
        var el = document.getElementById(id);
        return el ? el.checked : false;
      }

      var id = getVal('prod-id', '');
      var grupoId = getVal('prod-group', '');
      
      // Detectar si es ingrediente por el nombre del grupo
      var grupoNombre = "";
      for (var g = 0; g < appState.groups.length; g++) {
        if (appState.groups[g].id === grupoId) { grupoNombre = appState.groups[g].name.toLowerCase(); break; }
      }
      var esIngrediente = (grupoNombre.indexOf('ingrediente') !== -1 || grupoNombre.indexOf('insumo') !== -1);

      // Limpiar los números (por si escribiste con coma)
      var precioLimpio = String(getVal('prod-price', '0')).replace(',', '.');
      var costoLimpio = String(getVal('prod-cost', '0')).replace(',', '.');
      
      var data = {
        code: getVal('prod-code', '').trim(),
        barcode: getVal('prod-barcode', '').trim(),
        name: getVal('prod-name', '').trim(),
        groupId: grupoId,
        price: parseFloat(precioLimpio) || 0,
        cost: parseFloat(costoLimpio) || 0,
        stock: parseInt(getVal('prod-stock', '0')) || 0,
        status: getVal('prod-status', 'Disponible'),
        icon: getVal('prod-icon', 'C').trim() || 'C',
        desc: getVal('prod-desc', '').trim(),
        modifiers: {
          milk: getChecked('mod-milk'),
          size: getChecked('mod-size'),
          sugar: getChecked('mod-sugar'),
          extras: getChecked('mod-extras')
        },
        esIngrediente: esIngrediente,
        receta: (typeof recetaTemporal !== 'undefined') ? JSON.parse(JSON.stringify(recetaTemporal)) : []
      };

      if (!data.name) { alert('El nombre es obligatorio'); return; }

      if (id) {
        for (var i = 0; i < appState.products.length; i++) {
          if (appState.products[i].id === id) { data.id = id; appState.products[i] = data; break; }
        }
      } else {
        data.id = 'p_' + Date.now();
        appState.products.push(data);
      }
      
      saveData();
      closeModal('modal-product');
      renderAllViews();
      alert('✅ Artículo guardado correctamente');
    });
  }
}

function initGroupButtons() {
  var btnAddG = document.getElementById('btn-add-group');
  if (btnAddG) {
    btnAddG.addEventListener('click', function() {
      var titleEl = document.getElementById('modal-group-title');
      if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-folder-plus"></i> Nuevo Grupo';
      document.getElementById('form-group').reset();
      document.getElementById('group-id').value = '';
      openModal('modal-group');
    });
  }
  var formGroup = document.getElementById('form-group');
  if (formGroup) {
    formGroup.addEventListener('submit', function(e) {
      e.preventDefault();
      var id = document.getElementById('group-id').value;
      var name = document.getElementById('group-name').value.trim();
      var icon = document.getElementById('group-icon').value.trim() || 'G';
      var color = document.getElementById('group-color').value;
      if (id) {
        for (var i = 0; i < appState.groups.length; i++) {
          if (appState.groups[i].id === id) {
            appState.groups[i].name = name;
            appState.groups[i].icon = icon;
            appState.groups[i].color = color;
            break;
          }
        }
      } else {
        appState.groups.push({ id: 'g_' + Date.now(), name: name, icon: icon, color: color });
      }
      saveData();
      closeModal('modal-group');
      renderAllViews();
      alert('Grupo guardado');
    });
  }
}

// ==========================================================================
// VENTAS - CHECKOUT
// ==========================================================================
function calcularCambio() {
  var total = parseFloat(document.getElementById('checkout-total-amount').textContent.replace('BsF ', '')) || 0;
  var given = parseFloat(document.getElementById('cash-given').value || 0);
  var change = Math.max(0, given - total);
  document.getElementById('checkout-change-amount').textContent = 'BsF ' + change.toFixed(2);
  var recTendered = document.getElementById('rec-tendered');
  var recChange = document.getElementById('rec-change');
  if (recTendered) recTendered.textContent = 'BsF ' + given.toFixed(2);
  if (recChange) recChange.textContent = 'BsF ' + change.toFixed(2);
}

function renderReceiptPreview(subtotal, tax, discount, total) {
  var now = new Date();
  var ticketId = '#ORD-' + Math.floor(1000 + Math.random() * 9000);
  var el1 = document.getElementById('rec-datetime');
  var el2 = document.getElementById('rec-ticket-id');
  var el3 = document.getElementById('rec-cashier-name');
  if (el1) el1.textContent = now.toLocaleString('es-MX');
  if (el2) el2.textContent = 'Folio: ' + ticketId;
  if (el3) el3.textContent = 'Atendio: ' + (currentUser ? currentUser.name : 'Cajero');
  var itemsHtml = '';
  currentCart.forEach(function(item) {
    var opts = [];
    if (item.options.size && item.options.size !== 'Chico') opts.push(item.options.size);
    if (item.options.milk) opts.push(item.options.milk);
    var optText = opts.length > 0 ? ' (' + opts.join(', ') + ')' : '';
    itemsHtml += '<div class="rec-row"><span>' + item.qty + 'x ' + item.name + optText + '</span><span>$' + (item.unitPrice * item.qty).toFixed(2) + '</span></div>';
  });
  var recItems = document.getElementById('rec-items-list');
  if (recItems) recItems.innerHTML = itemsHtml;
  if (document.getElementById('rec-subtotal')) document.getElementById('rec-subtotal').textContent = 'BsF ' + subtotal.toFixed(2);
  if (document.getElementById('rec-tax')) document.getElementById('rec-tax').textContent = 'BsF ' + tax.toFixed(2);
  if (document.getElementById('rec-discount')) document.getElementById('rec-discount').textContent = '-$' + discount.toFixed(2);
  if (document.getElementById('rec-total')) document.getElementById('rec-total').textContent = 'BsF ' + total.toFixed(2);
  var activeMethod = document.querySelector('.pay-method-btn.active');
  if (document.getElementById('rec-method')) document.getElementById('rec-method').textContent = activeMethod ? activeMethod.dataset.method : 'Efectivo';
}

/* ==========================================================================
   IMPRESION DE TICKET CON ITEMS GUARDADOS (V2)
   ========================================================================== */

function imprimirTicketTermicoV2(items, datos) {
  // Obtener datos de la empresa
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Cafe Control';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var logoEmpresa = empresa.logo || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';

  // Abrir ventana
  var ventana = window.open('', 'ImprimirTicket', 'width=400,height=650');
  if (!ventana) { alert('Permite ventanas emergentes'); return; }

  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket ' + datos.ticketId + '</title>';
  h += '<style>';
  h += '@page{size:80mm auto;margin:0;}';
  h += 'body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}';
  h += '.ticket{width:76mm;padding:2mm;margin:0 auto;}';
  h += '.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}';
  h += '.header h1{font-size:15px;margin:2px 0;}';
  h += '.header p{font-size:10px;margin:1px 0;}';
  h += '.header img{max-height:45px;max-width:100px;margin-bottom:4px;}';
  h += '.info{font-size:10px;margin:4px 0;}';
  h += '.info div{margin:1px 0;}';
  h += '.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}';
  h += '.items{font-size:11px;margin:4px 0;}';
  h += '.row{display:flex;justify-content:space-between;margin:1px 0;}';
  h += '.row-item{margin:3px 0;}';
  h += '.row-item .name{font-weight:bold;}';
  h += '.row-item .opts{font-size:9px;padding-left:8px;color:#333;}';
  h += '.totals{font-size:11px;margin-top:4px;}';
  h += '.totals .row{margin:2px 0;}';
  h += '.total-final{font-size:14px;font-weight:bold;border-top:1px solid #000;border-bottom:1px solid #000;padding:4px 0;margin:4px 0;}';
  h += '.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}';
  h += '.footer .big{font-size:12px;font-weight:bold;}';
  h += '</style></head><body>';
  h += '<div class="ticket">';

  // Encabezado
  h += '<div class="header">';
  if (logoEmpresa) h += '<img src="' + logoEmpresa + '">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';

  // Info del ticket
  h += '<div class="info">';
  h += '<div>Folio: ' + datos.ticketId + '</div>';
  h += '<div>' + new Date().toLocaleString('es-MX') + '</div>';
  h += '<div>Atendio: ' + datos.cashier + '</div>';
  h += '<div>Cliente: ' + datos.customer + '</div>';
  h += '<div>Tipo: ' + datos.orderType + '</div>';
  h += '</div>';

  h += '<div class="divider">--------------------------------</div>';

  // ========== PRODUCTOS ==========
  h += '<div class="items">';
  
  if (items && items.length > 0) {
    items.forEach(function(item) {
      var itemTotal = (item.unitPrice * item.qty).toFixed(2);
      h += '<div class="row-item">';
      h += '<div class="row"><span class="name">' + item.qty + 'x ' + item.name + '</span><span>$' + itemTotal + '</span></div>';
      
      // Opciones del producto
      var optParts = [];
      var mods = (item.options && item.options.modificadores) || []; mods.forEach(function(m) { optParts.push(m.opcion); }); if (item.options && item.options.size && item.options.size !== 'Chico') optParts.push('Tam: ' + item.options.size);
      if (item.options && item.options.milk) optParts.push('Leche: ' + item.options.milk);
      if (item.options && item.options.sugar && item.options.sugar !== 'Azucar Normal') optParts.push(item.options.sugar);
      if (item.options && item.options.extras && item.options.extras.length > 0) optParts.push('Extras: ' + item.options.extras.join(', '));
      if (item.options && item.options.instructions) optParts.push('Nota: ' + item.options.instructions);
      
      if (optParts.length > 0) {
        h += '<div class="opts">' + optParts.join(' | ') + '</div>';
      }
      
      h += '</div>';
    });
  } else {
    h += '<div style="text-align:center;">Sin productos</div>';
  }
  
  h += '</div>';

  h += '<div class="divider">--------------------------------</div>';

  // ========== TOTALES ==========
  h += '<div class="totals">';
  h += '<div class="row"><span>Subtotal:</span><span>$' + datos.subtotal.toFixed(2) + '</span></div>';
  if (datos.tax > 0) h += '<div class="row"><span>IVA (16%):</span><span>$' + datos.tax.toFixed(2) + '</span></div>';
  if (datos.discount > 0) h += '<div class="row"><span>Descuento:</span><span>-$' + datos.discount.toFixed(2) + '</span></div>';
  h += '<div class="row total-final"><span>TOTAL:</span><span>$' + datos.total.toFixed(2) + '</span></div>';
  h += '<div class="row"><span>Metodo:</span><span>' + datos.method + '</span></div>';
  
  if (datos.method === 'Efectivo') {
    h += '<div class="row"><span>Recibido:</span><span>$' + datos.given.toFixed(2) + '</span></div>';
    h += '<div class="row"><span>Cambio:</span><span>$' + datos.change.toFixed(2) + '</span></div>';
  }
  h += '</div>';

  h += '<div class="divider">--------------------------------</div>';

  // Footer
  h += '<div class="footer">';
  h += '<p class="big">' + mensajeEmpresa + '</p>';
  h += '<p>*** Conserve su ticket ***</p>';
  h += '</div>';

  h += '</div>';

  // Auto imprimir
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';

  ventana.document.write(h);
  ventana.document.close();
}
// ==========================================================================
// IMPRESION TICKET 80MM
// ==========================================================================
function imprimirTicketTermico() {
  var folio = document.getElementById('rec-ticket-id') ? document.getElementById('rec-ticket-id').textContent : '';
  var datetime = document.getElementById('rec-datetime') ? document.getElementById('rec-datetime').textContent : '';
  var cashier = document.getElementById('rec-cashier-name') ? document.getElementById('rec-cashier-name').textContent : '';
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Cafe Control';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var logoEmpresa = empresa.logo || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';
  var subtotal = 0;
  currentCart.forEach(function(i) { subtotal += i.unitPrice * i.qty; });
  var applyTaxEl = document.getElementById('apply-tax');
  var applyTax = applyTaxEl ? applyTaxEl.checked : false;
  var discountEl = document.getElementById('summary-discount');
  var discount = discountEl ? (parseFloat(discountEl.value) || 0) : 0;
  var tax = applyTax ? subtotal * 0.16 : 0;
  var total = Math.max(0, subtotal + tax - discount);
  var activeMethod = document.querySelector('.pay-method-btn.active');
  var method = activeMethod ? activeMethod.dataset.method : 'Efectivo';
  var given = 0, change = 0;
  if (method === 'Efectivo') {
    var givenEl = document.getElementById('cash-given');
    given = givenEl ? (parseFloat(givenEl.value) || 0) : 0;
    change = Math.max(0, given - total);
  }
  var ventana = window.open('', 'ImprimirTicket', 'width=400,height=650');
  if (!ventana) { alert('Permite ventanas emergentes'); return; }
  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket ' + folio + '</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}.ticket{width:76mm;padding:2mm;margin:0 auto;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:15px;margin:2px 0;}.header p{font-size:10px;margin:1px 0;}.header img{max-height:45px;max-width:100px;margin-bottom:4px;}.info{font-size:10px;margin:4px 0;}.info div{margin:1px 0;}.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}.items{font-size:11px;margin:4px 0;}.row{display:flex;justify-content:space-between;margin:1px 0;}.row-item{margin:3px 0;}.row-item .name{font-weight:bold;}.row-item .opts{font-size:9px;padding-left:8px;color:#333;}.totals{font-size:11px;margin-top:4px;}.totals .row{margin:2px 0;}.total-final{font-size:14px;font-weight:bold;border-top:1px solid #000;border-bottom:1px solid #000;padding:4px 0;margin:4px 0;}.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}.footer .big{font-size:12px;font-weight:bold;}</style>';
  h += '</head><body><div class="ticket">';
  h += '<div class="header">';
  if (logoEmpresa) h += '<img src="' + logoEmpresa + '">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';
  h += '<div class="info"><div>' + folio + '</div><div>' + datetime + '</div><div>' + cashier + '</div></div>';
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="items">';
  currentCart.forEach(function(item) {
    h += '<div class="row-item">';
    h += '<div class="row"><span class="name">' + item.qty + 'x ' + item.name + '</span><span>$' + (item.unitPrice * item.qty).toFixed(2) + '</span></div>';
    var optParts = [];
    if (item.options.size && item.options.size !== 'Chico') optParts.push('Tam: ' + item.options.size);
    if (item.options.milk) optParts.push('Leche: ' + item.options.milk);
    if (optParts.length > 0) h += '<div class="opts">' + optParts.join(' | ') + '</div>';
    h += '</div>';
  });
  h += '</div>';
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="totals">';
  h += '<div class="row"><span>Subtotal:</span><span>$' + subtotal.toFixed(2) + '</span></div>';
  if (applyTax) h += '<div class="row"><span>IVA (16%):</span><span>$' + tax.toFixed(2) + '</span></div>';
  if (discount > 0) h += '<div class="row"><span>Descuento:</span><span>-$' + discount.toFixed(2) + '</span></div>';
  h += '<div class="row total-final"><span>TOTAL:</span><span>$' + total.toFixed(2) + '</span></div>';
  h += '<div class="row"><span>Metodo:</span><span>' + method + '</span></div>';
  if (method === 'Efectivo') {
    h += '<div class="row"><span>Recibido:</span><span>$' + given.toFixed(2) + '</span></div>';
    h += '<div class="row"><span>Cambio:</span><span>$' + change.toFixed(2) + '</span></div>';
  }
  h += '</div>';
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="footer"><p class="big">' + mensajeEmpresa + '</p><p>*** Conserve su ticket ***</p></div>';
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  ventana.document.write(h);
  ventana.document.close();
}

function reimprimirTicket(ticketId) {
  var sale = null;
  for (var i = 0; i < appState.salesHistory.length; i++) {
    if (appState.salesHistory[i].ticketId === ticketId) { sale = appState.salesHistory[i]; break; }
  }
  if (!sale) { alert('Venta no encontrada'); return; }
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Cafe Control';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var logoEmpresa = empresa.logo || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';
  var ventana = window.open('', 'ReimprimirTicket', 'width=400,height=650');
  if (!ventana) { alert('Permite ventanas emergentes'); return; }
  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket ' + sale.ticketId + '</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}.ticket{width:76mm;padding:2mm;margin:0 auto;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:15px;margin:2px 0;}.header p{font-size:10px;margin:1px 0;}.header img{max-height:45px;max-width:100px;margin-bottom:4px;}.reprint-label{text-align:center;font-size:9px;color:#666;margin-bottom:4px;}.info{font-size:10px;margin:4px 0;}.info div{margin:1px 0;}.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}.items{font-size:11px;margin:4px 0;}.row{display:flex;justify-content:space-between;margin:1px 0;}.row-item{margin:3px 0;}.row-item .name{font-weight:bold;}.row-item .opts{font-size:9px;padding-left:8px;color:#333;}.totals{font-size:11px;margin-top:4px;}.totals .row{margin:2px 0;}.total-final{font-size:14px;font-weight:bold;border-top:1px solid #000;border-bottom:1px solid #000;padding:4px 0;margin:4px 0;}.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}.footer .big{font-size:12px;font-weight:bold;}</style>';
  h += '</head><body><div class="ticket">';
  h += '<div class="reprint-label">*** REIMPRESION ***</div>';
  h += '<div class="header">';
  if (logoEmpresa) h += '<img src="' + logoEmpresa + '">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';
  h += '<div class="info"><div>Folio: ' + sale.ticketId + '</div><div>' + sale.date + '</div><div>Atendio: ' + sale.cashierName + '</div><div>Cliente: ' + sale.customer + '</div></div>';
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="items">';
  if (sale.items && sale.items.length > 0) {
    sale.items.forEach(function(item) {
      h += '<div class="row-item">';
      h += '<div class="row"><span class="name">' + item.qty + 'x ' + item.name + '</span><span>$' + (item.unitPrice * item.qty).toFixed(2) + '</span></div>';
      h += '</div>';
    });
  }
  h += '</div>';
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="totals">';
  h += '<div class="row"><span>Subtotal:</span><span>$' + parseFloat(sale.subtotal || sale.total).toFixed(2) + '</span></div>';
  if (sale.tax && sale.tax > 0) h += '<div class="row"><span>IVA:</span><span>$' + parseFloat(sale.tax).toFixed(2) + '</span></div>';
  h += '<div class="row total-final"><span>TOTAL:</span><span>$' + parseFloat(sale.total).toFixed(2) + '</span></div>';
  h += '<div class="row"><span>Metodo:</span><span>' + sale.method + '</span></div>';
  h += '</div>';
  h += '<div class="footer"><p class="big">' + mensajeEmpresa + '</p><p>*** Conserve su ticket ***</p></div>';
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  ventana.document.write(h);
  ventana.document.close();
}

// ==========================================================================
// CODIGO DE BARRAS
// ==========================================================================
function reproducirBeep(tipo) {
  try {
    var audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    var oscillator = audioCtx.createOscillator();
    var gainNode = audioCtx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    if (tipo === 'success') {
      oscillator.frequency.value = 1200;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.15);
    } else {
      oscillator.frequency.value = 200;
      oscillator.type = 'sawtooth';
      gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.3);
    }
  } catch (e) {}
}

function mostrarToastBarcode(mensaje, tipo) {
  var toast = document.createElement('div');
  toast.style.cssText = 'position:fixed;top:100px;right:30px;background:' + (tipo === 'error' ? '#ef4444' : '#10b981') + ';color:white;padding:16px 24px;border-radius:12px;font-weight:600;box-shadow:0 10px 40px rgba(0,0,0,0.4);z-index:9999;font-size:1rem;max-width:350px;';
  toast.textContent = mensaje;
  document.body.appendChild(toast);
  setTimeout(function() {
    toast.style.transition = 'opacity 0.4s';
    toast.style.opacity = '0';
    setTimeout(function() { toast.remove(); }, 400);
  }, 2500);
}

function procesarCodigoBarras(codigo) {
  if (!codigo) return;
  codigo = codigo.trim();
  var producto = null;
  for (var i = 0; i < appState.products.length; i++) {
    var p = appState.products[i];
    if ((p.barcode && p.barcode === codigo) || (p.code && p.code.toUpperCase() === codigo.toUpperCase())) {
      producto = p; break;
    }
  }
  var input = document.getElementById('barcode-input');
  if (!producto) {
    reproducirBeep('error');
    mostrarToastBarcode('No encontrado: ' + codigo, 'error');
    if (input) input.value = '';
    return;
  }
  if (producto.stock <= 0 || producto.status === 'Agotado') {
    reproducirBeep('error');
    mostrarToastBarcode('Agotado: ' + producto.name, 'error');
    if (input) input.value = '';
    return;
  }
  var hasMods = producto.modifiers && (producto.modifiers.milk || producto.modifiers.size || producto.modifiers.sugar || producto.modifiers.extras);
  if (hasMods) {
    reproducirBeep('success');
    mostrarToastBarcode('Personaliza: ' + producto.name, 'success');
    if (input) input.value = '';
    openCustomizeModal(producto);
  } else {
    addToCart(producto, { size: 'Chico', milk: '', sugar: '', extras: [], extraPrice: 0, instructions: '' });
    reproducirBeep('success');
    mostrarToastBarcode(producto.name + ' - $' + parseFloat(producto.price).toFixed(2), 'success');
    if (input) input.value = '';
  }
  if (input) input.focus();
}

function initBarcode() {
  var input = document.getElementById('barcode-input');
  var btnClear = document.getElementById('btn-scan-clear');
  if (!input) return;
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      var codigo = input.value.trim();
      if (codigo) procesarCodigoBarras(codigo);
    }
  });
  if (btnClear) {
    btnClear.addEventListener('click', function() {
      input.value = '';
      input.focus();
    });
  }
}

// ==========================================================================
// CONFIGURACION
// ==========================================================================
function initConfiguracion() {
  document.querySelectorAll('.settings-tab-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.settings-tab-btn').forEach(function(b) { b.classList.remove('active'); });
      document.querySelectorAll('.settings-pane').forEach(function(p) { p.classList.remove('active'); });
      btn.classList.add('active');
      var panel = document.getElementById('settings-' + btn.dataset.settings);
      if (panel) panel.classList.add('active');
      if (btn.dataset.settings === 'empresa') cargarEmpresa();
      if (btn.dataset.settings === 'programa') cargarPrograma();
      if (btn.dataset.settings === 'licencia') cargarLicencia();
    });
  });

  var btnLogo = document.getElementById('empresa-logo-input');
  if (btnLogo) {
    btnLogo.addEventListener('change', function(e) {
      var file = e.target.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { alert('Max 2MB'); return; }
      var reader = new FileReader();
      reader.onload = function(ev) {
        var config = {};
        try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
        if (!config.empresa) config.empresa = {};
        config.empresa.logo = ev.target.result;
        localStorage.setItem('CAFE_CONTROL_CONFIG', JSON.stringify(config));
        var preview = document.getElementById('empresa-logo-preview');
        var placeholder = document.getElementById('logo-placeholder');
        if (preview) { preview.src = ev.target.result; preview.style.display = 'block'; }
        if (placeholder) placeholder.style.display = 'none';
        alert('Logo cargado');
      };
      reader.readAsDataURL(file);
    });
  }

  var formEmpresa = document.getElementById('form-empresa');
  if (formEmpresa) {
   formEmpresa.addEventListener('submit', function(e) {
  e.preventDefault();
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  if (!config.empresa) config.empresa = {};
  config.empresa.nombre = document.getElementById('empresa-nombre').value.trim();
  config.empresa.nit = document.getElementById('empresa-nit').value.trim();
  config.empresa.telefono = document.getElementById('empresa-telefono').value.trim();
  config.empresa.direccion = document.getElementById('empresa-direccion').value.trim();
  var msgEl = document.getElementById('empresa-mensaje');
  config.empresa.mensaje = msgEl ? msgEl.value.trim() : '';
  
  // ✅ NUEVO: Guardar tasa de cambio
  var tasaEl = document.getElementById('tasa-cambio-dia');
  config.empresa.tasaCambio = tasaEl ? parseFloat(tasaEl.value) || 0 : 0;
  
  // ✅ NUEVO: Guardar modo divisa
  var checkEl = document.getElementById('modo-divisa-activo');
  config.empresa.modoDivisaActivo = checkEl ? checkEl.checked : false;
  
  localStorage.setItem('CAFE_CONTROL_CONFIG', JSON.stringify(config));
  alert('Datos guardados');
});
  }

  var formPrograma = document.getElementById('form-programa');
  if (formPrograma) {
    formPrograma.addEventListener('submit', function(e) {
      e.preventDefault();
      var config = {};
      try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
      if (!config.programa) config.programa = {};
      config.programa.nombre = document.getElementById('programa-nombre').value.trim();
      config.programa.subtitulo = document.getElementById('programa-subtitulo').value.trim();
      config.programa.version = document.getElementById('programa-version').value.trim();
      config.programa.icono = document.getElementById('programa-icono').value.trim();
      localStorage.setItem('CAFE_CONTROL_CONFIG', JSON.stringify(config));
      alert('Nombre del programa actualizado');
    });
  }

       var formLicencia = document.getElementById('form-activar-licencia');
  if (formLicencia) {
    formLicencia.addEventListener('submit', function(e) {
      e.preventDefault();
      var codigoEl = document.getElementById('activacion-codigo');
      var codigo = codigoEl ? codigoEl.value.trim().toUpperCase() : '';
      
      if (!codigo) { alert('Ingresa un código'); return; }
      
      var codigoLimpio = codigo.replace(/-/g, '');
      if (codigoLimpio.length < 16) { alert('Código inválido'); return; }
      
      // ✅ FIX: Detectar si es prueba (15 días) o completa (30 días) por el sufijo
      var esPrueba = codigoLimpio.endsWith('P');
      var diasASumar = esPrueba ? 15 : 30;
      
      var lic = {};
      try { lic = JSON.parse(localStorage.getItem('CAFE_CONTROL_LICENSE') || '{}'); } catch (e) {}
      
         var ahora = new Date();
         var esPrueba = codigoLimpio.endsWith('P');
         var diasASumar = esPrueba ? 15 : 30;

         // 🔥 EL FIX: Forzamos a que la nueva fecha sea HOY + los días que toquen
         var nueva = new Date();
         nueva.setDate(nueva.getDate() + diasASumar); 
         lic.fechaExpiracion = nueva.toISOString();
         lic.fechaActivacion = ahora.toISOString(); // Actualizamos a HOY
      if (!lic.fechaActivacion) lic.fechaActivacion = ahora.toISOString();
      if (!lic.equipmentID) lic.equipmentID = generarEquipmentID();
      
      localStorage.setItem('CAFE_CONTROL_LICENSE', JSON.stringify(lic));
      
      var msgDiv = document.getElementById('activacion-mensaje');
      if (msgDiv) {
          msgDiv.innerHTML = '<div style="background:rgba(16,185,129,0.15); color:#10b981; padding:12px; border-radius:8px; text-align:center; font-weight:bold;">✅ Licencia activada por ' + diasASumar + ' días</div>';
      }
      
      setTimeout(cargarLicencia, 500);
      
      setTimeout(function() {
          var bloqueo = document.getElementById('bloqueo-licencia');
          if (bloqueo) bloqueo.remove();
          var appContainer = document.querySelector('.app-container');
          if (appContainer) appContainer.style.display = 'flex';
          if (typeof verificarEstadoLicencia === 'function') verificarEstadoLicencia();
      }, 600);
    });
  }

  cargarEmpresa();
  cargarPrograma();
  cargarLicencia();
}

function cargarEmpresa() {
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var e = config.empresa || {};
  var setVal = function(id, v) { var el = document.getElementById(id); if (el) el.value = v || ''; };
  setVal('empresa-nombre', e.nombre);
  setVal('empresa-nit', e.nit);
  setVal('empresa-telefono', e.telefono);
  setVal('empresa-direccion', e.direccion);
  setVal('empresa-mensaje', e.mensaje);
  var preview = document.getElementById('empresa-logo-preview');
  var placeholder = document.getElementById('logo-placeholder');
  if (e.logo) {
    if (preview) { preview.src = e.logo; preview.style.display = 'block'; }
    if (placeholder) placeholder.style.display = 'none';
  } else {
    if (preview) preview.style.display = 'none';
    if (placeholder) placeholder.style.display = 'flex';
  }
}

function cargarPrograma() {
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var p = config.programa || {};
  var setVal = function(id, v) { var el = document.getElementById(id); if (el) el.value = v || ''; };
  setVal('programa-nombre', p.nombre || 'Cafe Control');
  setVal('programa-subtitulo', p.subtitulo || 'Sistema POS & Control de Accesos');
  setVal('programa-version', p.version || 'v2.5');
  setVal('programa-icono', p.icono || 'C');
}

function generarEquipmentID() {
  var info = [navigator.userAgent, navigator.language, screen.width + 'x' + screen.height, screen.colorDepth, new Date().getTimezoneOffset(), navigator.platform].join('|');
  var hash = 0;
  for (var i = 0; i < info.length; i++) {
    var c = info.charCodeAt(i);
    hash = ((hash << 5) - hash) + c;
    hash = hash & hash;
  }
  var s = Math.abs(hash).toString(16).toUpperCase().padStart(8, '0');
  return 'EQ-' + s.substring(0, 4) + '-' + s.substring(4, 8);
}

function cargarLicencia() {
  var lic = {};
  try { lic = JSON.parse(localStorage.getItem('CAFE_CONTROL_LICENSE') || '{}'); } catch (e) {}
  
  // Si no hay licencia, generamos una vencida
  if (!lic.fechaExpiracion) {
    var ahora = new Date();
    var ayer = new Date(ahora.getTime() - 24 * 60 * 60 * 1000); 
    lic = { equipmentID: generarEquipmentID(), fechaActivacion: ahora.toISOString(), fechaExpiracion: ayer.toISOString() };
    localStorage.setItem('CAFE_CONTROL_LICENSE', JSON.stringify(lic));
  }
  
  var ahora = new Date();
  var exp = new Date(lic.fechaExpiracion);
  var act = new Date(lic.fechaActivacion || ahora);
  
  // Cálculo de días exacto (ignorando horas para evitar falsos negativos)
  var diffMs = exp.getTime() - ahora.getTime();
  var dias = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (dias < 0) dias = 0; 
  
  var pct = Math.min(100, (dias / 30) * 100);
  
  var setTxt = function(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('license-equipment-id', lic.equipmentID || '--');
  setTxt('license-fecha-activacion', act.toLocaleDateString('es-MX'));
  setTxt('license-fecha-expiracion', exp.toLocaleDateString('es-MX'));
  setTxt('license-dias-restantes', dias + ' dias');
  
  // 🛡️ FIX VISUAL: Título, color y borde según los días reales
  var statusTitle = document.getElementById('license-status-title');
  var statusMsg = document.getElementById('license-status-message');
  var statusCard = document.getElementById('license-status-card');
  
  if (dias > 5) {
      if (statusTitle) { statusTitle.textContent = 'Licencia Activa'; statusTitle.style.color = '#10b981'; }
      if (statusMsg) { statusMsg.textContent = 'Tu licencia está vigente. Te quedan ' + dias + ' días.'; statusMsg.style.color = '#9ca3af'; }
      if (statusCard) statusCard.style.borderColor = '#10b981';
  } else if (dias > 0) {
      if (statusTitle) { statusTitle.textContent = 'Licencia por Vencer'; statusTitle.style.color = '#f59e0b'; }
      if (statusMsg) { statusMsg.textContent = '⚠️ Atención: Te quedan ' + dias + ' días de licencia. ¡Renueva pronto!'; statusMsg.style.color = '#f59e0b'; }
      if (statusCard) statusCard.style.borderColor = '#f59e0b';
  } else {
      if (statusTitle) { statusTitle.textContent = 'Licencia Vencida'; statusTitle.style.color = '#ef4444'; }
      if (statusMsg) { statusMsg.textContent = 'Licencia vencida. Ingresa un código para activar.'; statusMsg.style.color = '#ef4444'; }
      if (statusCard) statusCard.style.borderColor = '#ef4444';
  }

  var bar = document.getElementById('license-progress-fill');
  if (bar) {
      bar.style.width = pct + '%';
      bar.style.backgroundColor = dias > 5 ? '#10b981' : (dias > 0 ? '#f59e0b' : '#ef4444');
  }
}
// ==========================================================================
// ALERTAS DE LICENCIA
// ==========================================================================
// ==========================================================================
// CONTROL ESTRICTO DE LICENCIA (BLOQUEO TOTAL)
// ==========================================================================
function verificarEstadoLicencia() {
  // 1. Revisamos si este equipo está conectado a una sucursal principal
  var currentWorkspace = localStorage.getItem('CAFE_CONTROL_EQUIPMENT');
  
  // Si el workspace NO es el default y no está vacío, ES UNA SUCURSAL.
  // Le damos acceso total, sin importar la fecha de su licencia local.
  if (currentWorkspace && currentWorkspace !== 'default_workspace' && currentWorkspace.trim() !== '') {
      console.log('🔗 Sucursal conectada a: ' + currentWorkspace + '. Acceso concedido por herencia.');
      return; // Dejamos pasar al usuario
  }

  // 2. Si es la PC principal, verificamos su licencia normal
  var lic = {};
  try { lic = JSON.parse(localStorage.getItem('CAFE_CONTROL_LICENSE') || '{}'); } catch (e) { return; }
  
  if (!lic.fechaExpiracion) return;
  
  var ahora = new Date();
  var expiracion = new Date(lic.fechaExpiracion);
  var diasRestantes = Math.ceil((expiracion - ahora) / (1000 * 60 * 60 * 24));
  
  console.log('Licencia PC Principal: ' + diasRestantes + ' días restantes.');

  if (diasRestantes <= 0) {
    bloquearSistemaPorLicencia();
    return;
  }

  if (diasRestantes <= 5 && diasRestantes > 0) {
    if (typeof mostrarAlertaVencimiento === 'function') {
      mostrarAlertaVencimiento(diasRestantes);
    }
  }
}

function bloquearSistemaPorLicencia() {
  if (document.getElementById('bloqueo-licencia')) return;

  var bloqueo = document.createElement('div');
  bloqueo.id = 'bloqueo-licencia';
  
  bloqueo.style.cssText = 'position:fixed !important; top:0 !important; left:0 !important; width:100vw !important; height:100vh !important; background:#111827 !important; z-index:9999999 !important; display:flex !important; align-items:center !important; justify-content:center !important; flex-direction:column !important; text-align:center !important; padding:20px !important; color:#fff !important; font-family:sans-serif !important; margin:0 !important; overflow-y:auto !important;';

  var lic = {};
  try { lic = JSON.parse(localStorage.getItem('CAFE_CONTROL_LICENSE') || '{}'); } catch (e) {}
  var eqId = lic.equipmentID || 'EQ-DESCONOCIDO';

  bloqueo.innerHTML = `
    <div style="font-size:60px; margin-bottom:10px;">🔒</div>
    <h1 style="color:#ef4444; font-size:2rem; margin-bottom:10px; margin-top:0;">Licencia Vencida</h1>
    
    <div style="background:rgba(255,255,255,0.05); padding:15px; border-radius:12px; border:1px solid rgba(255,255,255,0.1); margin-bottom:20px; width:100%; max-width:450px;">
      <p style="color:#9ca3af; margin:0 0 5px 0; font-size:0.9rem;">ID de tu Equipo (para compartir):</p>
      <strong style="font-size:1.2rem; letter-spacing:2px; color:#f59e0b; user-select:all;">${eqId}</strong>
    </div>

    <!-- CAJA PARA CONECTAR A SUCURSAL -->
    <div style="background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.3); border-radius:12px; padding:20px; width:100%; max-width:450px; margin-bottom:15px;">
      <p style="color:#f59e0b; margin:0 0 10px 0; font-weight:bold; font-size: 1.1rem;">🔗 Conectar a Sucursal Principal</p>
      <p style="color:#9ca3af; font-size:0.85rem; margin-bottom:10px;">¿Eres cajero o mesero? Pídele el ID de equipo al administrador y pégalo aquí:</p>
      <input type="text" id="input-conectar-bloqueo" placeholder="Ej: EQ-780B-BB34" style="width:100%; padding:12px; border-radius:8px; border:2px solid #f59e0b; background:#000; color:#fff; text-align:center; font-size:1.1rem; letter-spacing:1px; text-transform:uppercase; margin-bottom:10px;">
      <button onclick="conectarDesdeBloqueo()" style="background:#f59e0b; color:#000; border:none; padding:12px; border-radius:8px; font-weight:bold; font-size:1rem; cursor:pointer; width:100%;">
        <i class="fa-solid fa-link"></i> Conectar Sucursal
      </button>
      <p id="error-conectar" style="color:#ef4444; margin:10px 0 0 0; font-size:0.85rem; display:none;"></p>
    </div>

    <!-- CAJA PARA ACTIVAR LICENCIA -->
    <div style="background:rgba(59,130,246,0.1); border:1px solid rgba(59,130,246,0.3); border-radius:12px; padding:20px; width:100%; max-width:450px; margin-bottom:20px;">
      <p style="color:#93c5fd; margin:0 0 10px 0; font-weight:bold; font-size: 1.1rem;">🔑 Activar Licencia Nueva</p>
      <input type="text" id="input-activacion-bloqueo" placeholder="XXXX-XXXX-XXXX-XXXX" style="width:100%; padding:12px; border-radius:8px; border:2px solid #3b82f6; background:#000; color:#fff; text-align:center; font-size:1.1rem; letter-spacing:2px; text-transform:uppercase; margin-bottom:10px;">
      <button onclick="activarDesdeBloqueo()" style="background:#10b981; color:#fff; border:none; padding:12px; border-radius:8px; font-weight:bold; font-size:1rem; cursor:pointer; width:100%;">
        <i class="fa-solid fa-key"></i> Activar Licencia
      </button>
      <p id="error-activacion" style="color:#ef4444; margin:10px 0 0 0; font-size:0.85rem; display:none;"></p>
    </div>
  `;

  document.body.appendChild(bloqueo);
}

// ✅ Función para conectar a la sucursal desde la pantalla de bloqueo
function conectarDesdeBloqueo() {
  var input = document.getElementById('input-conectar-bloqueo');
  var errorMsg = document.getElementById('error-conectar');
  if (!input || !errorMsg) return;

  var codigo = input.value.trim().toUpperCase();
  
  if (!codigo) {
    errorMsg.textContent = 'Por favor, ingresa el código del equipo principal.';
    errorMsg.style.display = 'block';
    return;
  }

  // Guardamos el ID del dueño
  localStorage.setItem('CAFE_CONTROL_EQUIPMENT', codigo);
  
  // Recargamos para que el sistema cargue con el nuevo ID
  alert('✅ Conectado a la sucursal: ' + codigo + '.\n\nEl sistema se reiniciará para cargar los datos compartidos.');
  location.reload();
}

// ✅ Función para activar desde la pantalla de bloqueo
function activarDesdeBloqueo() {
  var input = document.getElementById('input-activacion-bloqueo');
  var errorMsg = document.getElementById('error-activacion');
  if (!input || !errorMsg) return;

  var codigo = input.value.trim().toUpperCase();
  
  if (!codigo) {
    errorMsg.textContent = 'Por favor, ingresa un código válido.';
    errorMsg.style.display = 'block';
    return;
  }

  var codigoLimpio = codigo.replace(/-/g, '');
  if (codigoLimpio.length < 16) {
    errorMsg.textContent = 'El código es inválido. Debe tener 16 caracteres.';
    errorMsg.style.display = 'block';
    return;
  }

  var lic = {};
  try { lic = JSON.parse(localStorage.getItem('CAFE_CONTROL_LICENSE') || '{}'); } catch (e) {}
  
    var ahora = new Date();
  var esPrueba = codigoLimpio.endsWith('P');
  var diasASumar = esPrueba ? 15 : 30;

  // 🔥 EL FIX: Forzamos a que la nueva fecha sea HOY + los días que toquen
  var nueva = new Date();
  nueva.setDate(nueva.getDate() + diasASumar); 
  
  lic.fechaExpiracion = nueva.toISOString();
  lic.fechaActivacion = ahora.toISOString(); // Actualizamos a HOY
  if (!lic.fechaActivacion) lic.fechaActivacion = ahora.toISOString();
  if (!lic.equipmentID) lic.equipmentID = generarEquipmentID();
  
  localStorage.setItem('CAFE_CONTROL_LICENSE', JSON.stringify(lic));
  
  alert('✅ Licencia activada exitosamente por ' + diasASumar + ' días más.');

  location.reload();
} // <--- ¡AQUÍ ESTABA LA LLAVE QUE FALTABA!

// ==========================================================================
// GESTION DE USUARIOS
// ==========================================================================
function renderUsersManagementTable() {
  var tbody = document.getElementById('users-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  appState.users.forEach(function(u) {
    var tr = document.createElement('tr');
    
    // 1. Username
    var td1 = document.createElement('td');
    td1.innerHTML = '<strong>' + u.username + '</strong>';
    tr.appendChild(td1);
    
    // 2. Nombre
    var td2 = document.createElement('td');
    td2.textContent = u.name;
    tr.appendChild(td2);
    
    // 3. Rol
    var td3 = document.createElement('td');
    var roleLabel = 'Cajero';
    if (u.role === 'admin') roleLabel = 'Admin';
    else if (u.role === 'mesero') roleLabel = 'Mesero';
    td3.innerHTML = '<span class="role-pill">' + roleLabel + '</span>';
    tr.appendChild(td3);
    
    // 4. PIN
    var td4 = document.createElement('td');
    var pinInput = document.createElement('input');
    pinInput.type = 'text';
    pinInput.value = u.pin;
    pinInput.style.cssText = 'width:80px; text-align:center; padding:6px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#fff;';
    pinInput.addEventListener('change', function() { updateUserPin(u.id, this.value); });
    td4.appendChild(pinInput);
    tr.appendChild(td4);
    
    // 5. Botones
    var td5 = document.createElement('td');
    td5.style.cssText = 'display:flex; gap:6px;';
    
    // Editar
    var btnEdit = document.createElement('button');
    btnEdit.className = 'btn btn-secondary btn-icon';
    btnEdit.style.cssText = 'width:30px; height:30px;';
    btnEdit.innerHTML = '<i class="fa-solid fa-pen"></i>';
    btnEdit.addEventListener('click', function() { editUserName(u.id); });
    td5.appendChild(btnEdit);
    
    // PIN
    var btnPin = document.createElement('button');
    btnPin.className = 'btn btn-warning btn-icon';
    btnPin.style.cssText = 'width:30px; height:30px;';
    btnPin.innerHTML = '<i class="fa-solid fa-key"></i>';
    btnPin.addEventListener('click', function() { changeUserPin(u.id); });
    td5.appendChild(btnPin);
    
    // 🔥 BOTÓN ELIMINAR (DIRECTO - SIN FUNCIONES EXTERNAS)
    if (u.id !== 'u_admin') {
      var btnDel = document.createElement('button');
      btnDel.className = 'btn btn-danger btn-icon';
      btnDel.style.cssText = 'width:30px; height:30px;';
      btnDel.innerHTML = '<i class="fa-solid fa-trash"></i>';
      
      btnDel.setAttribute('onclick', 'window.borrarUsuario("' + u.id + '", "' + u.name + '")');
      
      td5.appendChild(btnDel);
    }
    
    tr.appendChild(td5);
    tbody.appendChild(tr);
  });
}

// 🎯 FUNCIÓN DE BORRADO GLOBAL (A PRUEBA DE PARQUES)
window.borrarUsuario = function(id, nombre) {
    if (!confirm('¿Estás seguro de eliminar a "' + nombre + '"?')) return;
    
    // Borrar del array
    appState.users = appState.users.filter(function(user) { 
        return user.id !== id; 
    });
    
    // Guardar en la nube y refrescar
    saveData().then(function() {
        renderUsersManagementTable();
        alert('✅ ' + nombre + ' eliminado.');
    }).catch(function(e) {
        alert('❌ Error al guardar en la nube.');
        renderUsersManagementTable();
    });
};
      
// NOTA: La función deleteUser() ha sido eliminada porque estaba siendo
// bloqueada por los parches. El borrado ahora es directo desde el botón.



/* ==========================================================================
   BORRAR HISTORIAL DE VENTAS
   ========================================================================== */

window.initBorrarHistorial = function() {
  var btn = document.getElementById('btn-clear-sales-history');
  if (!btn) {
    console.log('No se encontro btn-clear-sales-history');
    return;
  }
  if (btn.dataset.clearInit) return;
  btn.dataset.clearInit = '1';

  btn.addEventListener('click', function() {
    console.log('Borrar historial clickeado');

    // Verificar admin
    if (!currentUser || currentUser.role !== 'admin') {
      alert('Solo el administrador puede borrar el historial');
      return;
    }

    // Verificar que hay ventas
    if (!appState.salesHistory || appState.salesHistory.length === 0) {
      alert('El historial ya esta vacio');
      return;
    }

    var cantidad = appState.salesHistory.length;

    // Doble confirmación
    var respuesta = confirm(
      '⚠️ ¿BORRAR TODO EL HISTORIAL DE VENTAS?\n\n' +
      'Se eliminaran ' + cantidad + ' ventas registradas.\n\n' +
      'Esta accion NO se puede deshacer.\n\n' +
      'Presiona ACEPTAR para confirmar.'
    );

    if (!respuesta) return;

    // Segunda confirmación
    var confirmar = prompt('Escribe "BORRAR" para confirmar:');
    if (confirmar !== 'BORRAR') {
      alert('Cancelado. No se borro nada.');
      return;
    }

    // Borrar historial
    appState.salesHistory = [];
    saveData();
    renderAllViews();
    
    alert('✅ Historial de ventas borrado (' + cantidad + ' ventas eliminadas)');
    console.log('Historial borrado:', cantidad, 'ventas');
  });

  console.log('OK - Boton Borrar Historial registrado');
};

// Inicializar
setTimeout(function() {
  initBorrarHistorial();
}, 1200);



/* ==========================================================================
   IMPRESION DE TICKET CON ITEMS GUARDADOS (V2)
   ========================================================================== */

function imprimirTicketTermicoV2(items, datos) {
  // Obtener datos de la empresa
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Cafe Control';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var logoEmpresa = empresa.logo || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';

  // Abrir ventana
  var ventana = window.open('', 'ImprimirTicket', 'width=400,height=650');
  if (!ventana) { alert('Permite ventanas emergentes'); return; }

  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket ' + datos.ticketId + '</title>';
  h += '<style>';
  h += '@page{size:80mm auto;margin:0;}';
  h += 'body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}';
  h += '.ticket{width:76mm;padding:2mm;margin:0 auto;}';
  h += '.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}';
  h += '.header h1{font-size:15px;margin:2px 0;}';
  h += '.header p{font-size:10px;margin:1px 0;}';
  h += '.header img{max-height:45px;max-width:100px;margin-bottom:4px;}';
  h += '.info{font-size:10px;margin:4px 0;}';
  h += '.info div{margin:1px 0;}';
  h += '.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}';
  h += '.items{font-size:11px;margin:4px 0;}';
  h += '.row{display:flex;justify-content:space-between;margin:1px 0;}';
  h += '.row-item{margin:3px 0;}';
  h += '.row-item .name{font-weight:bold;}';
  h += '.row-item .opts{font-size:9px;padding-left:8px;color:#333;}';
  h += '.totals{font-size:11px;margin-top:4px;}';
  h += '.totals .row{margin:2px 0;}';
  h += '.total-final{font-size:14px;font-weight:bold;border-top:1px solid #000;border-bottom:1px solid #000;padding:4px 0;margin:4px 0;}';
  h += '.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}';
  h += '.footer .big{font-size:12px;font-weight:bold;}';
  h += '</style></head><body>';
  h += '<div class="ticket">';

  // Encabezado
  h += '<div class="header">';
  if (logoEmpresa) h += '<img src="' + logoEmpresa + '">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';

  // Info del ticket
  h += '<div class="info">';
  h += '<div>Folio: ' + datos.ticketId + '</div>';
  h += '<div>' + new Date().toLocaleString('es-MX') + '</div>';
  h += '<div>Atendio: ' + datos.cashier + '</div>';
  h += '<div>Cliente: ' + datos.customer + '</div>';
  h += '<div>Tipo: ' + datos.orderType + '</div>';
  h += '</div>';

  h += '<div class="divider">--------------------------------</div>';

  // ========== PRODUCTOS ==========
  h += '<div class="items">';
  
  if (items && items.length > 0) {
    items.forEach(function(item) {
      var itemTotal = (item.unitPrice * item.qty).toFixed(2);
      h += '<div class="row-item">';
      h += '<div class="row"><span class="name">' + item.qty + 'x ' + item.name + '</span><span>$' + itemTotal + '</span></div>';
      
      // Opciones del producto
      var optParts = [];
      var mods = (item.options && item.options.modificadores) || []; mods.forEach(function(m) { optParts.push(m.opcion); }); if (item.options && item.options.size && item.options.size !== 'Chico') optParts.push('Tam: ' + item.options.size);
      if (item.options && item.options.milk) optParts.push('Leche: ' + item.options.milk);
      if (item.options && item.options.sugar && item.options.sugar !== 'Azucar Normal') optParts.push(item.options.sugar);
      if (item.options && item.options.extras && item.options.extras.length > 0) optParts.push('Extras: ' + item.options.extras.join(', '));
      if (item.options && item.options.instructions) optParts.push('Nota: ' + item.options.instructions);
      
      if (optParts.length > 0) {
        h += '<div class="opts">' + optParts.join(' | ') + '</div>';
      }
      
      h += '</div>';
    });
  } else {
    h += '<div style="text-align:center;">Sin productos</div>';
  }
  
  h += '</div>';

  h += '<div class="divider">--------------------------------</div>';

  // ========== TOTALES ==========
  h += '<div class="totals">';
  h += '<div class="row"><span>Subtotal:</span><span>$' + datos.subtotal.toFixed(2) + '</span></div>';
  if (datos.tax > 0) h += '<div class="row"><span>IVA (16%):</span><span>$' + datos.tax.toFixed(2) + '</span></div>';
  if (datos.discount > 0) h += '<div class="row"><span>Descuento:</span><span>-$' + datos.discount.toFixed(2) + '</span></div>';
  h += '<div class="row total-final"><span>TOTAL:</span><span>$' + datos.total.toFixed(2) + '</span></div>';
  h += '<div class="row"><span>Metodo:</span><span>' + datos.method + '</span></div>';
  
  if (datos.method === 'Efectivo') {
    h += '<div class="row"><span>Recibido:</span><span>$' + datos.given.toFixed(2) + '</span></div>';
    h += '<div class="row"><span>Cambio:</span><span>$' + datos.change.toFixed(2) + '</span></div>';
  }
  h += '</div>';

  h += '<div class="divider">--------------------------------</div>';

  // Footer
  h += '<div class="footer">';
  h += '<p class="big">' + mensajeEmpresa + '</p>';
  h += '<p>*** Conserve su ticket ***</p>';
  h += '</div>';

  h += '</div>';

  // Auto imprimir
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';

  ventana.document.write(h);
  ventana.document.close();
}




/* ==========================================================================
   FUNCION FINALIZAR VENTA - VERSION CORREGIDA
   ========================================================================== */

 /* ==========================================================================
   ✅ FIX BUG 2: finalizarVenta UNIFICADA
   Esta es la ÚNICA función finalizarVenta que debe existir.
   Incluye: servicio 10%, domicilio, comandas, mesero/mesa, utilidad, stock.
   ========================================================================== */
function finalizarVenta() {
  // ═══════════════════════════════════════════════════════════════
  // 1. CAPTURAR DATOS ANTES DE LIMPIAR (mesero, mesa, items)
  // ═══════════════════════════════════════════════════════════════
  var mesaAntes = window.mesaActual;
  var mesaIdAntes = mesaAntes ? mesaAntes.id : null;
  var itemsGuardados = JSON.parse(JSON.stringify(currentCart));
  var _meseroLocal = window._ultimoMesero || (mesaAntes ? mesaAntes.meseroNombre : null);
  var _mesaLocal = window._ultimaMesa || (mesaAntes ? mesaAntes.nombre : null);
  
  if (itemsGuardados.length === 0) {
    alert('El carrito está vacío');
    return;
  }
  
  // ═══════════════════════════════════════════════════════════════
  // 2. CALCULAR TOTALES
  // ═══════════════════════════════════════════════════════════════
  var totalEl = document.getElementById('checkout-total-amount');
  var total = totalEl ? (parseFloat(totalEl.textContent.replace('BsF ', '').replace('BsF', '').trim()) || 0) : 0;
  
  var activeMethod = document.querySelector('.pay-method-btn.active');
  var method = activeMethod ? activeMethod.dataset.method : 'Efectivo';
  
  // Validar efectivo suficiente
  if (method === 'Efectivo') {
    var givenElCheck = document.getElementById('cash-given');
    var givenCheck = givenElCheck ? (parseFloat(givenElCheck.value) || 0) : 0;
    if (givenCheck < total) {
      alert('Efectivo insuficiente. Recibido: $' + givenCheck.toFixed(2) + ' | Total: $' + total.toFixed(2));
      return;
    }
  }
  
  // Datos del cliente
  var customerEl = document.getElementById('customer-name');
  var customer = customerEl ? (customerEl.value.trim() || 'Cliente General') : 'Cliente General';
  var orderTypeEl = document.querySelector('input[name="order-type"]:checked');
  var orderType = orderTypeEl ? orderTypeEl.value : 'Mesa';
  var ticketEl = document.getElementById('rec-ticket-id');
  var ticketId = ticketEl ? ticketEl.textContent.replace('Folio: ', '') : ('#ORD-' + Math.floor(1000 + Math.random() * 9000));
  
  // Items count
  var itemsCount = 0;
  itemsGuardados.forEach(function(i) { itemsCount += i.qty; });
  
  // Impuestos, servicio, descuento, domicilio
  var applyTaxEl = document.getElementById('apply-tax');
  var applyTax = applyTaxEl ? applyTaxEl.checked : false;
  var applyServiceEl = document.getElementById('apply-service');
  var applyService = applyServiceEl ? applyServiceEl.checked : false;
  var discountEl = document.getElementById('summary-discount');
  var discount = discountEl ? (parseFloat(discountEl.value) || 0) : 0;
  
  var subtotal = 0;
  itemsGuardados.forEach(function(i) { subtotal += i.unitPrice * i.qty; });
  var tax = applyTax ? subtotal * 0.16 : 0;
  var servicio = applyService ? subtotal * 0.10 : 0;
  
  // Domicilio
  var cobrarDom = document.getElementById('cobrar-domicilio');
  var precioDomInput = document.getElementById('precio-domicilio');
  var domicilioPrecio = 0;
  if (orderType === 'Domicilio' && cobrarDom && cobrarDom.checked && precioDomInput) {
    domicilioPrecio = parseFloat(precioDomInput.value) || 0;
  }
  
  // Recalcular total por si acaso
  total = Math.max(0, subtotal + tax + servicio + domicilioPrecio - discount);
  
  var given = 0;
  var change = 0;
  if (method === 'Efectivo') {
    var gEl = document.getElementById('cash-given');
    given = gEl ? (parseFloat(gEl.value) || 0) : 0;
    change = Math.max(0, given - total);
  }
  
  // Repartidor (si es domicilio)
  var repartidorNombre = null;
  if (orderType === 'Domicilio') {
    var sel = document.getElementById('repartidor-select');
    if (sel && sel.value && sel.selectedOptions[0]) {
      repartidorNombre = sel.selectedOptions[0].text;
    }
  }
  
  // ═══════════════════════════════════════════════════════════════
  // 3. CALCULAR COSTO, UTILIDAD Y TASA HISTÓRICA
  // ═══════════════════════════════════════════════════════════════
  var infoTasa = (typeof getTasaCambio === 'function') ? getTasaCambio() : { tasa: 0, activo: false };
  var tasaDia = infoTasa.tasa || 0;
  
        var costoTotal = 0;
    var itemsConCosto = itemsGuardados.map(function(item) {
      var producto = null;
      for (var i = 0; i < appState.products.length; i++) {
        if (appState.products[i].id === item.productId) { producto = appState.products[i]; break; }
      }
      
      var unitCost = 0;
      if (producto) {
        unitCost = parseFloat(producto.cost) || 0;
        
        // ✅ FIX: Si el producto tiene receta, calculamos su costo real
        if (producto.receta && producto.receta.length > 0) {
          var costoIngredientes = 0;
          producto.receta.forEach(function(ing) {
            var prodIng = null;
            for (var j = 0; j < appState.products.length; j++) {
              if (appState.products[j].id === ing.ingredienteId) { prodIng = appState.products[j]; break; }
            }
            if (prodIng) {
              var costoUnitIng = parseFloat(prodIng.cost) || 0;
              costoIngredientes += (costoUnitIng * ing.cantidad);
            }
          });
          if (costoIngredientes > 0) unitCost = costoIngredientes;
        }

        // ✅ FIX EXTRA: Si el costo es 0, asumimos un 40% de margen para que la ganancia no sea del 100%
        if (unitCost === 0 && item.unitPrice > 0) {
            unitCost = item.unitPrice * 0.6; // Costo estimado = 60% del precio de venta
            console.warn('⚠️ Producto sin costo real. Usando costo estimado del 60% para:', producto.name);
        }
      }
      
      var costoItem = unitCost * item.qty;
      var subtotalItem = item.unitPrice * item.qty;
      var utilidadItem = subtotalItem - costoItem;
      costoTotal += costoItem;
      
      return Object.assign({}, item, {
        unitCost: unitCost,
        costoSubtotal: costoItem,
        utilidadItem: utilidadItem,
        margenItem: subtotalItem > 0 ? ((utilidadItem / subtotalItem) * 100) : 0
      });
    });

  
  var utilidad = total - costoTotal;
  var totalUSD = tasaDia > 0 ? (total / tasaDia) : 0;
  var costoTotalUSD = tasaDia > 0 ? (costoTotal / tasaDia) : 0;
  var utilidadUSD = tasaDia > 0 ? (utilidad / tasaDia) : 0;
  var margenTotal = total > 0 ? ((utilidad / total) * 100) : 0;
  var fechaISO = new Date().toISOString();
   
  // ✅ DESCONTAR STOCK AL VENDER
  itemsGuardados.forEach(function(cartItem) {
    for (var i = 0; i < appState.products.length; i++) {
      if (appState.products[i].id === cartItem.productId) {
        // Restar la cantidad vendida
        appState.products[i].stock = Math.max(0, appState.products[i].stock - cartItem.qty);
        // Si llega a 0, ponerlo Agotado
        if (appState.products[i].stock === 0) {
          appState.products[i].status = 'Agotado';
        }
        break;
      }
    }
  });
  
  // 4. DESCONTAR STOCK (Producto + Ingredientes de su receta)
itemsGuardados.forEach(function(cartItem) {
  var productoVendido = null;
  for (var i = 0; i < appState.products.length; i++) {
    if (appState.products[i].id === cartItem.productId) {
      productoVendido = appState.products[i];
      break;
    }
  }
  
  if (!productoVendido) return;
  
  // 1. Descontar el plato final (si no es ingrediente)
  if (!productoVendido.esIngrediente) {
    productoVendido.stock = Math.max(0, productoVendido.stock - cartItem.qty);
    if (productoVendido.stock === 0) productoVendido.status = 'Agotado';
  }
  
  // 2. Descontar los ingredientes de la receta
  if (productoVendido.receta && productoVendido.receta.length > 0) {
    productoVendido.receta.forEach(function(itemReceta) {
      for (var j = 0; j < appState.products.length; j++) {
        if (appState.products[j].id === itemReceta.ingredienteId) {
          var cantADescontar = itemReceta.cantidad * cartItem.qty;
          appState.products[j].stock = Math.max(0, appState.products[j].stock - cantADescontar);
          if (appState.products[j].stock === 0) {
            appState.products[j].status = 'Agotado';
          }
          break;
        }
      }
    });
  }
});

   
  // ═══════════════════════════════════════════════════════════════
  // 5. GUARDAR VENTA COMPLETA
  // ═══════════════════════════════════════════════════════════════
  var ventaCompleta = {
    ticketId: ticketId,
    date: new Date().toLocaleString('es-MX'),
    fechaISO: fechaISO,
    cashierName: currentUser ? currentUser.name : 'Cajero',
    
    meseroId: mesaAntes ? mesaAntes.meseroId : null,
    meseroNombre: _meseroLocal,
    mesaNombre: _mesaLocal,
    servicioMonto: servicio,
    servicioPorcentaje: applyService ? 10 : 0,
    domicilioPrecio: domicilioPrecio,
    repartidorNombre: repartidorNombre,
    
    customer: customer,
    orderType: orderType,
    itemsCount: itemsCount,
    method: method,
    subtotal: subtotal,
    tax: tax,
    discount: discount,
    total: total,
    given: given,
    change: change,
    tasaDia: tasaDia,
    totalUSD: totalUSD,
    costoTotal: costoTotal,
    costoTotalUSD: costoTotalUSD,
    utilidad: utilidad,
    utilidadUSD: utilidadUSD,
    margen: margenTotal,
    items: itemsConCosto
  };
  
      var nombreCliente = document.getElementById('customer-name') ? document.getElementById('customer-name').value.trim() : '';
    var telCliente = document.getElementById('customer-phone') ? document.getElementById('customer-phone').value.trim() : '';
    var dirCliente = document.getElementById('customer-address') ? document.getElementById('customer-address').value.trim() : '';
    
    if (nombreCliente) {
        guardarCliente(nombreCliente, telCliente, dirCliente);
    }
  appState.salesHistory.unshift(ventaCompleta);
  saveData();
    // ✅ FORZAR LIMPIEZA Y EVITAR DUPLICADOS EN LA SIGUIENTE VENTA
  currentCart = [];
  renderCart();
  
  setTimeout(function() {
    var grid = document.getElementById('pos-products-grid');
    if (grid) {
      // Clonamos la grilla para quitarle todos los eventos viejos de encima
      var clon = grid.cloneNode(true);
      grid.parentNode.replaceChild(clon, grid);
      // Volvemos a dibujar los productos
      if (typeof renderPOSProducts === 'function') renderPOSProducts();
    }
  }, 150);
      // ✅ FORZAR LIMPIEZA DEL CARRITO Y EVITAR DUPLICADOS
    currentCart = [];
    renderCart();
    setTimeout(function() {
        var grid = document.getElementById('pos-products-grid');
        if (grid) {
            // Quitar cualquier rastro de eventos viejos
            var clon = grid.cloneNode(true);
            grid.parentNode.replaceChild(clon, grid);
            // Volver a dibujar los productos de forma limpia
            if (typeof renderPOSProducts === 'function') renderPOSProducts();
        }
    }, 100);
  
  // ═══════════════════════════════════════════════════════════════
  // 6. LIMPIAR COMANIDAS PENDIENTES DE ESTA MESA
  // ═══════════════════════════════════════════════════════════════
  if (mesaIdAntes && appState.comandasPendientes) {
    var antes = appState.comandasPendientes.length;
    appState.comandasPendientes = appState.comandasPendientes.filter(function(c) {
      return c.mesaId !== mesaIdAntes;
    });
    var despues = appState.comandasPendientes.length;
    if (antes !== despues) {
      saveData();
      if (typeof actualizarContadorComandas === 'function') {
        actualizarContadorComandas();
      }
      console.log('🧹 Comandas limpiadas: ' + (antes - despues));
    }
  }
  
  // ═══════════════════════════════════════════════════════════════
  // 7. LIBERAR LA MESA
  // ═══════════════════════════════════════════════════════════════
  if (mesaAntes && mesaIdAntes) {
    for (var mi = 0; mi < appState.mesas.length; mi++) {
      if (appState.mesas[mi].id === mesaIdAntes) {
        appState.mesas[mi].estado = 'libre';
        appState.mesas[mi].orden = [];
        appState.mesas[mi].total = 0;
        appState.mesas[mi].cliente = '';
        appState.mesas[mi].fechaApertura = null;
        appState.mesas[mi].meseroId = null;
        appState.mesas[mi].meseroNombre = null;
        break;
      }
    }
    saveData();
    
    // Quitar banner
    var bannerMesa = document.getElementById('mesa-banner');
    if (bannerMesa) bannerMesa.remove();
    
    // Actualizar vista de mesas
    if (typeof actualizarVistaMesas === 'function') {
      setTimeout(actualizarVistaMesas, 200);
    }
  }
  
  // Limpiar variables persistentes
  window._ultimoMesero = null;
  window._ultimaMesa = null;
  window.mesaActual = null;
  
  // ═══════════════════════════════════════════════════════════════
  // 8. NOTIFICAR AL USUARIO
  // ═══════════════════════════════════════════════════════════════
  alert('✅ Venta realizada!\n\n' +
        'Total: BsF ' + total.toFixed(2) +
        (tasaDia > 0 ? ' ($' + totalUSD.toFixed(2) + ')' : '') +
        '\nUtilidad: BsF ' + utilidad.toFixed(2) +
        (tasaDia > 0 ? ' ($' + utilidadUSD.toFixed(2) + ')' : '') +
        (mesaAntes ? '\nMesa liberada: ' + _mesaLocal : ''));
  
  // ═══════════════════════════════════════════════════════════════
  // 9. IMPRIMIR TICKET
  // ═══════════════════════════════════════════════════════════════
  var itemsParaImprimir = JSON.parse(JSON.stringify(itemsGuardados));
  var datosParaImprimir = {
    ticketId: ticketId,
    customer: customer,
    orderType: orderType,
    method: method,
    subtotal: subtotal,
    tax: tax,
    service: servicio,
    discount: discount,
    total: total,
    given: given,
    change: change,
    cashier: currentUser ? currentUser.name : 'Cajero',
    mesero: _meseroLocal,
    mesa: _mesaLocal,
    repartidorNombre: repartidorNombre,
    domicilioPrecio: domicilioPrecio
  };
  
  setTimeout(function() {
    if (confirm('¿Imprimir ticket?')) {
      if (typeof imprimirTicketTermicoV2 === 'function') {
        imprimirTicketTermicoV2(itemsParaImprimir, datosParaImprimir);
      } else if (typeof imprimirTicketTermico === 'function') {
        imprimirTicketTermico();
      }
    }
  }, 300);
  
  // ═══════════════════════════════════════════════════════════════
  // 10. LIMPIAR CARRITO Y CERRAR MODAL
  // ═══════════════════════════════════════════════════════════════
  currentCart = [];
  
  if (typeof closeModal === 'function') {
    closeModal('modal-checkout');
  }
  if (typeof cerrarModal === 'function') {
    cerrarModal('modal-checkout');
  }
  
  if (typeof renderAllViews === 'function') {
    renderAllViews();
  }
  
  console.log('✅ Venta finalizada:', ticketId);
}
  
  
  
/* ==========================================================================
   IMPRESION DE TICKET CON ITEMS GUARDADOS (V2)
   ========================================================================== */

function imprimirTicketTermicoV2(items, datos) {
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Cafe Control';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var logoEmpresa = empresa.logo || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';

  var ventana = window.open('', 'ImprimirTicket', 'width=400,height=650');
  if (!ventana) { alert('Permite ventanas emergentes'); return; }

  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket ' + datos.ticketId + '</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}.ticket{width:76mm;padding:2mm;margin:0 auto;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:15px;margin:2px 0;}.header p{font-size:10px;margin:1px 0;}.header img{max-height:45px;max-width:100px;margin-bottom:4px;}.info{font-size:10px;margin:4px 0;}.info div{margin:1px 0;}.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}.items{font-size:11px;margin:4px 0;}.row{display:flex;justify-content:space-between;margin:1px 0;}.row-item{margin:3px 0;}.row-item .name{font-weight:bold;}.row-item .opts{font-size:9px;padding-left:8px;color:#333;}.totals{font-size:11px;margin-top:4px;}.totals .row{margin:2px 0;}.total-final{font-size:14px;font-weight:bold;border-top:1px solid #000;border-bottom:1px solid #000;padding:4px 0;margin:4px 0;}.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}.footer .big{font-size:12px;font-weight:bold;}</style>';
  h += '</head><body><div class="ticket">';

  h += '<div class="header">';
  if (logoEmpresa) h += '<img src="' + logoEmpresa + '">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';

  h += '<div class="info">';
  h += '<div>Folio: ' + datos.ticketId + '</div>';
  h += '<div>' + new Date().toLocaleString('es-MX') + '</div>';
  h += '<div>Atendio: ' + datos.cashier + '</div>';
  h += '<div>Cliente: ' + datos.customer + '</div>';
  h += '<div>Tipo: ' + datos.orderType + '</div>';
  h += '</div>';

  h += '<div class="divider">--------------------------------</div>';

  h += '<div class="items">';
  if (items && items.length > 0) {
    items.forEach(function(item) {
      var itemTotal = (item.unitPrice * item.qty).toFixed(2);
      h += '<div class="row-item">';
      h += '<div class="row"><span class="name">' + item.qty + 'x ' + item.name + '</span><span>$' + itemTotal + '</span></div>';
      var optParts = [];
      var mods = (item.options && item.options.modificadores) || []; mods.forEach(function(m) { optParts.push(m.opcion); }); if (item.options && item.options.size && item.options.size !== 'Chico') optParts.push('Tam: ' + item.options.size);
      if (item.options && item.options.milk) optParts.push('Leche: ' + item.options.milk);
      if (item.options && item.options.sugar && item.options.sugar !== 'Azucar Normal') optParts.push(item.options.sugar);
      if (item.options && item.options.extras && item.options.extras.length > 0) optParts.push('Extras: ' + item.options.extras.join(', '));
      if (item.options && item.options.instructions) optParts.push('Nota: ' + item.options.instructions);
      if (optParts.length > 0) h += '<div class="opts">' + optParts.join(' | ') + '</div>';
      h += '</div>';
    });
  } else {
    h += '<div style="text-align:center;">Sin productos</div>';
  }
  h += '</div>';

  h += '<div class="divider">--------------------------------</div>';

  h += '<div class="totals">';
  h += '<div class="row"><span>Subtotal:</span><span>$' + datos.subtotal.toFixed(2) + '</span></div>';
  if (datos.tax > 0) h += '<div class="row"><span>IVA (16%):</span><span>$' + datos.tax.toFixed(2) + '</span></div>';
  if (datos.discount > 0) h += '<div class="row"><span>Descuento:</span><span>-$' + datos.discount.toFixed(2) + '</span></div>';
  h += '<div class="row total-final"><span>TOTAL:</span><span>$' + datos.total.toFixed(2) + '</span></div>';
  h += '<div class="row"><span>Metodo:</span><span>' + datos.method + '</span></div>';
  if (datos.method === 'Efectivo') {
    h += '<div class="row"><span>Recibido:</span><span>$' + datos.given.toFixed(2) + '</span></div>';
    h += '<div class="row"><span>Cambio:</span><span>$' + datos.change.toFixed(2) + '</span></div>';
  }
  h += '</div>';

  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="footer"><p class="big">' + mensajeEmpresa + '</p><p>*** Conserve su ticket ***</p></div>';
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';

  ventana.document.write(h);
  ventana.document.close();
}

console.log('OK - Funciones de venta corregidas');



/* ==========================================================================
   PLANTILLAS POR TIPO DE NEGOCIO - PARTE 1: DATOS
   ========================================================================== */

var PLANTILLAS_NEGOCIO = {

  restaurante: {
    nombre: 'Restaurante',
    icono: '🍽️',
    categorias: [
      { id: 'entradas', name: 'Entradas', icon: 'E', color: '#f59e0b' },
      { id: 'platos', name: 'Platos Fuertes', icon: 'P', color: '#dc2626' },
      { id: 'postres', name: 'Postres', icon: 'D', color: '#ec4899' },
      { id: 'bebidas', name: 'Bebidas', icon: 'B', color: '#3b82f6' },
      { id: 'ensaladas', name: 'Ensaladas', icon: 'N', color: '#10b981' }
    ],
    productos: [
      { code: 'ENT-001', name: 'Sopa del Dia', groupId: 'entradas', price: 45, cost: 12, stock: 30, icon: 'S', desc: 'Sopa casera', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'ENT-002', name: 'Ensalada Cesar', groupId: 'entradas', price: 65, cost: 20, stock: 20, icon: 'E', desc: 'Lechuga, crutones, parmesano', modifiers: { milk: false, size: false, sugar: false, extras: true } },
      { code: 'PLA-001', name: 'Pechuga a la Plancha', groupId: 'platos', price: 120, cost: 40, stock: 15, icon: 'P', desc: 'Con guarnicion', modifiers: { milk: false, size: false, sugar: false, extras: true } },
      { code: 'PLA-002', name: 'Carne Asada', groupId: 'platos', price: 150, cost: 55, stock: 10, icon: 'C', desc: 'Con papas y ensalada', modifiers: { milk: false, size: false, sugar: false, extras: true } },
      { code: 'PLA-003', name: 'Pasta Alfredo', groupId: 'platos', price: 95, cost: 28, stock: 18, icon: 'P', desc: 'Salsa cremosa', modifiers: { milk: false, size: false, sugar: false, extras: true } },
      { code: 'POS-001', name: 'Flan Casero', groupId: 'postres', price: 40, cost: 12, stock: 12, icon: 'F', desc: 'Flan de caramelo', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'BEB-001', name: 'Jugo Natural', groupId: 'bebidas', price: 30, cost: 8, stock: 40, icon: 'J', desc: 'Jugo de fruta', modifiers: { milk: false, size: true, sugar: true, extras: false } },
      { code: 'BEB-002', name: 'Gaseosa', groupId: 'bebidas', price: 25, cost: 8, stock: 50, icon: 'G', desc: 'Bebida 400ml', modifiers: { milk: false, size: false, sugar: false, extras: false } }
    ]
  },

  cafeteria: {
    nombre: 'Cafeteria',
    icono: '☕',
    categorias: [
      { id: 'cafes', name: 'Cafes Calientes', icon: 'C', color: '#d97706' },
      { id: 'frias', name: 'Bebidas Frias', icon: 'F', color: '#3b82f6' },
      { id: 'panes', name: 'Panes', icon: 'P', color: '#b45309' },
      { id: 'dulces', name: 'Dulces y Postres', icon: 'D', color: '#ec4899' },
      { id: 'sandwiches', name: 'Sandwiches', icon: 'S', color: '#10b981' }
    ],
    productos: [
      { code: 'CAF-001', name: 'Espresso', groupId: 'cafes', price: 35, cost: 8, stock: 50, icon: 'C', desc: 'Cafe intenso', modifiers: { milk: false, size: true, sugar: true, extras: true } },
      { code: 'CAF-002', name: 'Cappuccino', groupId: 'cafes', price: 52, cost: 14, stock: 40, icon: 'C', desc: 'Espresso con leche', modifiers: { milk: true, size: true, sugar: true, extras: true } },
      { code: 'CAF-003', name: 'Latte Macchiato', groupId: 'cafes', price: 55, cost: 15, stock: 35, icon: 'L', desc: 'Leche texturizada', modifiers: { milk: true, size: true, sugar: true, extras: true } },
      { code: 'FRI-001', name: 'Frappe Caramelo', groupId: 'frias', price: 68, cost: 20, stock: 30, icon: 'F', desc: 'Bebida helada', modifiers: { milk: true, size: true, sugar: true, extras: true } },
      { code: 'PAN-001', name: 'Croissant', groupId: 'panes', price: 38, cost: 12, stock: 20, icon: 'C', desc: 'De mantequilla', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'DUL-001', name: 'Cheesecake', groupId: 'dulces', price: 65, cost: 22, stock: 12, icon: 'Q', desc: 'Frutos rojos', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'SND-001', name: 'Sandwich Club', groupId: 'sandwiches', price: 85, cost: 30, stock: 8, icon: 'S', desc: 'Pavo y queso', modifiers: { milk: false, size: false, sugar: false, extras: true } }
    ]
  },

  ferreteria: {
    nombre: 'Ferreteria',
    icono: '🔧',
    categorias: [
      { id: 'herramientas', name: 'Herramientas', icon: 'H', color: '#dc2626' },
      { id: 'electricidad', name: 'Electricidad', icon: 'E', color: '#f59e0b' },
      { id: 'plomeria', name: 'Plomeria', icon: 'P', color: '#3b82f6' },
      { id: 'pintura', name: 'Pintura', icon: 'P', color: '#10b981' },
      { id: 'construccion', name: 'Construccion', icon: 'C', color: '#6b7280' }
    ],
    productos: [
      { code: 'HER-001', name: 'Martillo de Acero', groupId: 'herramientas', price: 45000, cost: 28000, stock: 10, icon: 'M', desc: 'Profesional', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'HER-002', name: 'Destornillador Set x6', groupId: 'herramientas', price: 35000, cost: 20000, stock: 15, icon: 'D', desc: 'Set completo', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'ELE-001', name: 'Cable 12 AWG x Metro', groupId: 'electricidad', price: 3500, cost: 1800, stock: 200, icon: 'C', desc: 'Calibre 12', modifiers: { milk: false, size: true, sugar: false, extras: false } },
      { code: 'PLO-001', name: 'Tuberia PVC 1/2', groupId: 'plomeria', price: 8500, cost: 5000, stock: 50, icon: 'T', desc: 'Media pulgada', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'PIN-001', name: 'Pintura Blanca Galon', groupId: 'pintura', price: 65000, cost: 40000, stock: 20, icon: 'P', desc: 'Tipo 1', modifiers: { milk: false, size: true, sugar: false, extras: false } }
    ]
  },

  tienda: {
    nombre: 'Tienda / Minimarket',
    icono: '🏪',
    categorias: [
      { id: 'abarrotes', name: 'Abarrotes', icon: 'A', color: '#f59e0b' },
      { id: 'bebidas', name: 'Bebidas', icon: 'B', color: '#3b82f6' },
      { id: 'snacks', name: 'Snacks', icon: 'S', color: '#dc2626' },
      { id: 'aseo', name: 'Aseo', icon: 'L', color: '#10b981' },
      { id: 'lacteos', name: 'Lacteos', icon: 'L', color: '#8b5cf6' }
    ],
    productos: [
      { code: 'ABA-001', name: 'Arroz 1kg', groupId: 'abarrotes', price: 4500, cost: 3200, stock: 50, icon: 'A', desc: 'Blanco premium', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'ABA-002', name: 'Aceite 1L', groupId: 'abarrotes', price: 12000, cost: 9000, stock: 30, icon: 'A', desc: 'Vegetal', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'BEB-001', name: 'Gaseosa 2L', groupId: 'bebidas', price: 6500, cost: 4500, stock: 40, icon: 'G', desc: 'Refrescante', modifiers: { milk: false, size: true, sugar: false, extras: false } },
      { code: 'SNA-001', name: 'Papas Fritas', groupId: 'snacks', price: 3500, cost: 2200, stock: 60, icon: 'P', desc: 'Paquete 100g', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'ASE-001', name: 'Jabon Rey', groupId: 'aseo', price: 5500, cost: 3500, stock: 25, icon: 'J', desc: 'Barra', modifiers: { milk: false, size: false, sugar: false, extras: false } }
    ]
  },

  farmacia: {
    nombre: 'Farmacia',
    icono: '💊',
    categorias: [
      { id: 'analgesicos', name: 'Analgesicos', icon: 'A', color: '#dc2626' },
      { id: 'antibioticos', name: 'Antibioticos', icon: 'A', color: '#f59e0b' },
      { id: 'vitaminas', name: 'Vitaminas', icon: 'V', color: '#10b981' },
      { id: 'cuidado', name: 'Cuidado Personal', icon: 'C', color: '#ec4899' },
      { id: 'auxilios', name: 'Primeros Auxilios', icon: 'P', color: '#3b82f6' }
    ],
    productos: [
      { code: 'ANA-001', name: 'Paracetamol 500mg x20', groupId: 'analgesicos', price: 8500, cost: 5000, stock: 100, icon: 'P', desc: '20 tabletas', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'ANT-001', name: 'Amoxicilina 500mg', groupId: 'antibioticos', price: 25000, cost: 15000, stock: 30, icon: 'A', desc: '12 capsulas', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'VIT-001', name: 'Vitamina C 1g', groupId: 'vitaminas', price: 18000, cost: 10000, stock: 50, icon: 'V', desc: '10 tabletas', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'CUI-001', name: 'Crema Facial', groupId: 'cuidado', price: 32000, cost: 20000, stock: 15, icon: 'C', desc: 'Hidratante 100ml', modifiers: { milk: false, size: false, sugar: false, extras: false } }
    ]
  },

  panaderia: {
    nombre: 'Panaderia',
    icono: '🥖',
    categorias: [
      { id: 'panes', name: 'Panes', icon: 'P', color: '#b45309' },
      { id: 'pasteles', name: 'Pasteles', icon: 'P', color: '#ec4899' },
      { id: 'galletas', name: 'Galletas', icon: 'G', color: '#f59e0b' },
      { id: 'cafes', name: 'Cafes', icon: 'C', color: '#d97706' },
      { id: 'bebidas', name: 'Bebidas', icon: 'B', color: '#3b82f6' }
    ],
    productos: [
      { code: 'PAN-001', name: 'Pan Frances', groupId: 'panes', price: 1500, cost: 800, stock: 100, icon: 'P', desc: 'Tradicional', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'PAN-002', name: 'Baguette', groupId: 'panes', price: 4500, cost: 2500, stock: 30, icon: 'B', desc: 'Artesanal', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'PAS-001', name: 'Pastel Chocolate', groupId: 'pasteles', price: 45000, cost: 25000, stock: 8, icon: 'P', desc: 'Para 10 porciones', modifiers: { milk: false, size: true, sugar: false, extras: true } },
      { code: 'GAL-001', name: 'Galletas Avena x6', groupId: 'galletas', price: 8500, cost: 5000, stock: 20, icon: 'G', desc: 'Paquete 6 unidades', modifiers: { milk: false, size: false, sugar: false, extras: false } }
    ]
  },

  libreria: {
    nombre: 'Libreria',
    icono: '📚',
    categorias: [
      { id: 'libros', name: 'Libros', icon: 'L', color: '#3b82f6' },
      { id: 'cuadernos', name: 'Cuadernos', icon: 'C', color: '#f59e0b' },
      { id: 'lapices', name: 'Lapices y Boligrafos', icon: 'L', color: '#10b981' },
      { id: 'papeleria', name: 'Papeleria', icon: 'P', color: '#ec4899' },
      { id: 'mochilas', name: 'Mochilas', icon: 'M', color: '#8b5cf6' }
    ],
    productos: [
      { code: 'CUA-001', name: 'Cuaderno Universitario', groupId: 'cuadernos', price: 8500, cost: 5000, stock: 50, icon: 'C', desc: '100 hojas', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'LAP-001', name: 'Boligrafo Azul', groupId: 'lapices', price: 1500, cost: 700, stock: 200, icon: 'B', desc: 'Punta fina', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'PAP-001', name: 'Resma Papel Bond', groupId: 'papeleria', price: 25000, cost: 16000, stock: 20, icon: 'P', desc: '500 hojas', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'MOC-001', name: 'Mochila Escolar', groupId: 'mochilas', price: 85000, cost: 55000, stock: 10, icon: 'M', desc: 'Resistente', modifiers: { milk: false, size: false, sugar: false, extras: false } }
    ]
  },

  ropa: {
    nombre: 'Tienda de Ropa',
    icono: '👕',
    categorias: [
      { id: 'camisas', name: 'Camisas', icon: 'C', color: '#3b82f6' },
      { id: 'pantalones', name: 'Pantalones', icon: 'P', color: '#1f2937' },
      { id: 'vestidos', name: 'Vestidos', icon: 'V', color: '#ec4899' },
      { id: 'calzado', name: 'Calzado', icon: 'C', color: '#b45309' },
      { id: 'accesorios', name: 'Accesorios', icon: 'A', color: '#f59e0b' }
    ],
    productos: [
      { code: 'CAM-001', name: 'Camisa Formal', groupId: 'camisas', price: 85000, cost: 50000, stock: 15, icon: 'C', desc: 'Manga larga', modifiers: { milk: false, size: true, sugar: false, extras: false } },
      { code: 'PAN-001', name: 'Jean Clasico', groupId: 'pantalones', price: 120000, cost: 75000, stock: 20, icon: 'J', desc: 'Azul', modifiers: { milk: false, size: true, sugar: false, extras: false } },
      { code: 'VES-001', name: 'Vestido Casual', groupId: 'vestidos', price: 150000, cost: 90000, stock: 10, icon: 'V', desc: 'Verano', modifiers: { milk: false, size: true, sugar: false, extras: false } },
      { code: 'CAL-001', name: 'Zapatos Deportivos', groupId: 'calzado', price: 180000, cost: 110000, stock: 12, icon: 'Z', desc: 'Running', modifiers: { milk: false, size: true, sugar: false, extras: false } }
    ]
  },

  pizzeria: {
    nombre: 'Pizzeria',
    icono: '🍕',
    categorias: [
      { id: 'pizzas', name: 'Pizzas', icon: 'P', color: '#dc2626' },
      { id: 'pastas', name: 'Pastas', icon: 'P', color: '#f59e0b' },
      { id: 'entradas', name: 'Entradas', icon: 'E', color: '#10b981' },
      { id: 'bebidas', name: 'Bebidas', icon: 'B', color: '#3b82f6' },
      { id: 'postres', name: 'Postres', icon: 'D', color: '#ec4899' }
    ],
    productos: [
      { code: 'PIZ-001', name: 'Pizza Margarita', groupId: 'pizzas', price: 85000, cost: 35000, stock: 20, icon: 'P', desc: 'Personal', modifiers: { milk: false, size: true, sugar: false, extras: true } },
      { code: 'PIZ-002', name: 'Pizza Pepperoni', groupId: 'pizzas', price: 95000, cost: 40000, stock: 15, icon: 'P', desc: 'Personal', modifiers: { milk: false, size: true, sugar: false, extras: true } },
      { code: 'PAS-001', name: 'Pasta Carbonara', groupId: 'pastas', price: 65000, cost: 25000, stock: 12, icon: 'P', desc: 'Cremosa', modifiers: { milk: false, size: false, sugar: false, extras: true } },
      { code: 'ENT-001', name: 'Pan de Ajo', groupId: 'entradas', price: 25000, cost: 8000, stock: 30, icon: 'P', desc: 'Con queso', modifiers: { milk: false, size: false, sugar: false, extras: false } }
    ]
  },

  petshop: {
    nombre: 'Pet Shop',
    icono: '🐕',
    categorias: [
      { id: 'alimentos', name: 'Alimentos', icon: 'A', color: '#f59e0b' },
      { id: 'accesorios', name: 'Accesorios', icon: 'A', color: '#3b82f6' },
      { id: 'juguetes', name: 'Juguetes', icon: 'J', color: '#ec4899' },
      { id: 'higiene', name: 'Higiene', icon: 'H', color: '#10b981' },
      { id: 'medicina', name: 'Medicina', icon: 'M', color: '#dc2626' }
    ],
    productos: [
      { code: 'ALI-001', name: 'Concentrado Perro 2kg', groupId: 'alimentos', price: 45000, cost: 30000, stock: 20, icon: 'C', desc: 'Adulto', modifiers: { milk: false, size: true, sugar: false, extras: false } },
      { code: 'ACC-001', name: 'Collar Ajustable', groupId: 'accesorios', price: 25000, cost: 12000, stock: 15, icon: 'C', desc: 'Para perro mediano', modifiers: { milk: false, size: false, sugar: false, extras: false } },
      { code: 'JUG-001', name: 'Pelota de Goma', groupId: 'juguetes', price: 15000, cost: 6000, stock: 30, icon: 'P', desc: 'Resistente', modifiers: { milk: false, size: false, sugar: false, extras: false } }
    ]
  },

  heladeria: {
    nombre: 'Heladeria',
    icono: '🍦',
    categorias: [
      { id: 'helados', name: 'Helados', icon: 'H', color: '#ec4899' },
      { id: 'malteadas', name: 'Malteadas', icon: 'M', color: '#8b5cf6' },
      { id: 'postres', name: 'Postres', icon: 'P', color: '#f59e0b' },
      { id: 'bebidas', name: 'Bebidas', icon: 'B', color: '#3b82f6' }
    ],
    productos: [
      { code: 'HEL-001', name: 'Helado de Vainilla', groupId: 'helados', price: 35000, cost: 15000, stock: 20, icon: 'H', desc: 'Copa personal', modifiers: { milk: false, size: true, sugar: false, extras: true } },
      { code: 'HEL-002', name: 'Helado de Chocolate', groupId: 'helados', price: 35000, cost: 15000, stock: 20, icon: 'H', desc: 'Copa personal', modifiers: { milk: false, size: true, sugar: false, extras: true } },
      { code: 'MAL-001', name: 'Malteada de Fresa', groupId: 'malteadas', price: 45000, cost: 18000, stock: 15, icon: 'M', desc: 'Con crema', modifiers: { milk: true, size: true, sugar: true, extras: true } }
    ]
  }

};

console.log('OK - Plantillas de negocio cargadas:', Object.keys(PLANTILLAS_NEGOCIO).length, 'tipos');




/* ==========================================================================
   PLANTILLAS POR TIPO DE NEGOCIO - PARTE 2: LOGICA
   ========================================================================== */

// --- Verificar si es primera vez ---
function esPrimeraVez() {
  try {
    var tipo = localStorage.getItem('CAFE_CONTROL_TIPO_NEGOCIO');
    return !tipo;
  } catch (e) {
    return true;
  }
}

// --- Mostrar selector de tipo de negocio ---
function mostrarSelectorNegocio() {
  var modal = document.getElementById('modal-tipo-negocio');
  if (!modal) {
    console.log('No se encontro modal-tipo-negocio');
    return;
  }
  modal.style.display = 'flex';
  modal.classList.add('active');
  console.log('Selector de negocio abierto');
}

// --- Ocultar selector ---
function ocultarSelectorNegocio() {
  var modal = document.getElementById('modal-tipo-negocio');
  if (modal) {
    modal.style.display = 'none';
    modal.classList.remove('active');
  }
}

// --- Seleccionar tipo de negocio ---
function seleccionarTipoNegocio(tipo) {
  console.log('Tipo de negocio seleccionado:', tipo);

  // Mostrar pantalla de carga
  mostrarLoadingNegocio(tipo);

  // Esperar 1.5 segundos para que se vea la animación
  setTimeout(function() {
    // Guardar elección
    try {
      localStorage.setItem('CAFE_CONTROL_TIPO_NEGOCIO', tipo);
    } catch (e) {}

    // Si es personalizado, no cargar plantilla
    if (tipo === 'personalizado') {
      // Mantener datos actuales pero marcar como personalizado
      finalizarSeleccionNegocio(tipo, 'Personalizado');
      return;
    }

    // Buscar la plantilla
    var plantilla = PLANTILLAS_NEGOCIO[tipo];
    if (!plantilla) {
      alert('Plantilla no encontrada: ' + tipo);
      ocultarSelectorNegocio();
      return;
    }

    // Aplicar la plantilla
    aplicarPlantilla(tipo, plantilla);
    finalizarSeleccionNegocio(tipo, plantilla.nombre);

  }, 1500);
}

// --- Mostrar pantalla de carga ---
function mostrarLoadingNegocio(tipo) {
  var plantilla = PLANTILLAS_NEGOCIO[tipo];
  var nombre = plantilla ? plantilla.nombre : 'Personalizado';
  var icono = plantilla ? plantilla.icono : '⭐';

  var loading = document.createElement('div');
  loading.id = 'loading-negocio';
  loading.className = 'loading-negocio';
  loading.innerHTML = 
    '<div class="spinner"></div>' +
    '<div style="font-size:3rem; margin-bottom:15px;">' + icono + '</div>' +
    '<h3>Cargando ' + nombre + '...</h3>' +
    '<p>Configurando tu sistema</p>';

  document.body.appendChild(loading);
}

// --- Aplicar plantilla ---
function aplicarPlantilla(tipo, plantilla) {
  return;
 // Reemplazar grupos (categorías)
  appState.groups = JSON.parse(JSON.stringify(plantilla.categorias));

  // Reemplazar productos
  appState.products = [];
  var baseId = Date.now();

  plantilla.productos.forEach(function(prod, index) {
    var nuevoProd = {
      id: 'p_' + (baseId + index),
      code: prod.code,
      barcode: generarBarcodeAleatorio(),
      name: prod.name,
      groupId: prod.groupId,
      price: prod.price,
      cost: prod.cost,
      stock: prod.stock,
      status: 'Disponible',
      icon: prod.icon,
      desc: prod.desc,
      modifiers: prod.modifiers
    };
    appState.products.push(nuevoProd);
  });

  // Limpiar historial de ventas
  appState.salesHistory = [];

  // Guardar
  saveData();

  console.log('Plantilla aplicada:');
  console.log(' - Categorías:', appState.groups.length);
  console.log(' - Productos:', appState.products.length);
}

// --- Generar código de barras aleatorio ---
function generarBarcodeAleatorio() {
  var barcode = '750';
  for (var i = 0; i < 10; i++) {
    barcode += Math.floor(Math.random() * 10);
  }
  return barcode;
}

// --- Finalizar selección ---
function finalizarSeleccionNegocio(tipo, nombre) {
  // Quitar pantalla de carga
  var loading = document.getElementById('loading-negocio');
  if (loading) loading.remove();

  // Ocultar selector
  ocultarSelectorNegocio();

  // Actualizar nombre del negocio en configuración
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  if (!config.empresa) config.empresa = {};
  if (!config.empresa.nombre || config.empresa.nombre === 'Cafe Control' || config.empresa.nombre === '') {
    config.empresa.nombre = nombre;
  }
  if (!config.programa) config.programa = {};
  config.programa.tipoNegocio = tipo;
  localStorage.setItem('CAFE_CONTROL_CONFIG', JSON.stringify(config));

  // Actualizar título del programa
  var brandInfo = document.querySelector('.brand-info h1');
  if (brandInfo) {
    var icono = PLANTILLAS_NEGOCIO[tipo] ? PLANTILLAS_NEGOCIO[tipo].icono : '⭐';
    brandInfo.innerHTML = icono + ' ' + nombre + ' <span>v2.5</span>';
  }

  // Recargar la vista
  renderAllViews();

  // Mostrar mensaje de bienvenida
  setTimeout(function() {
    alert('✅ ¡Sistema configurado para ' + nombre + '!\n\n' +
          '• Categorías: ' + appState.groups.length + '\n' +
          '• Productos: ' + appState.products.length + '\n\n' +
          'Puedes modificar todo desde "Base de Datos" y "Configuración".');
  }, 500);

  console.log('Selección finalizada:', tipo, '-', nombre);
}

// --- Resetear tipo de negocio (útil para pruebas) ---
function resetearTipoNegocio() {
  if (confirm('¿Resetear el tipo de negocio?\n\nSe te preguntará de nuevo qué tipo de negocio tienes.')) {
    try {
      localStorage.removeItem('CAFE_CONTROL_TIPO_NEGOCIO');
    } catch (e) {}
    location.reload();
  }
}

// --- Verificar al cargar ---
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    if (esPrimeraVez()) {
      console.log('Primera vez detectada - Mostrando selector');
      mostrarSelectorNegocio();
    } else {
      var tipo = localStorage.getItem('CAFE_CONTROL_TIPO_NEGOCIO');
      var nombre = PLANTILLAS_NEGOCIO[tipo] ? PLANTILLAS_NEGOCIO[tipo].nombre : 'Personalizado';
      var icono = PLANTILLAS_NEGOCIO[tipo] ? PLANTILLAS_NEGOCIO[tipo].icono : '⭐';
      console.log('Tipo de negocio guardado:', tipo, '-', nombre);

      // Actualizar el título
      var brandInfo = document.querySelector('.brand-info h1');
      if (brandInfo) {
        brandInfo.innerHTML = icono + ' ' + nombre + ' <span>v2.5</span>';
      }
    }
  }, 2000);
});

console.log('OK - Logica de plantillas cargada');




/* ==========================================================================
   ADAPTACION DE BOTONES SEGUN TIPO DE NEGOCIO
   ========================================================================== */

// Tipos de negocio que SÍ usan "En Mesa / Para Llevar"
var NEGOCIOS_CON_MESAS = ['restaurante', 'cafeteria', 'pizzeria', 'heladeria'];

// Tipos de negocio que usan otros botones
var NEGOCIOS_CON_DELIVERY = ['pizzeria'];

function adaptarInterfazPorNegocio() {
  var tipo = localStorage.getItem('CAFE_CONTROL_TIPO_NEGOCIO');
  console.log('Adaptando interfaz para:', tipo);

  // Detectar si el negocio usa mesas
  var usaMesas = NEGOCIOS_CON_MESAS.indexOf(tipo) !== -1;

  // Buscar el selector de tipo de orden
  var orderTypeSelector = document.querySelector('.order-type-selector');
  if (!orderTypeSelector) {
    console.log('No se encontro order-type-selector');
    return;
  }

  // ✅ NO reescribir el innerHTML (ya tenemos "En Mesa / Domicilio" en el HTML)
  // Solo nos aseguramos de que sea visible u oculto según el tipo de negocio
  if (usaMesas) {
    orderTypeSelector.style.display = 'grid';
    console.log('Botones de mesa visibles');
  } else {
    orderTypeSelector.style.display = 'none';
    console.log('Botones de mesa ocultos (negocio sin mesas)');
  }

  // Adaptar etiqueta "Nombre del cliente"
  var customerInput = document.querySelector('.customer-input input');
  if (customerInput) {
    customerInput.placeholder = 'Nombre del cliente (opcional)';
  }
}

// Detectar cuando el usuario cambia de tipo de negocio
// Sobrescribir la función finalizarSeleccionNegocio
var _finalizarSeleccionNegocioOriginal = window.finalizarSeleccionNegocio;
window.finalizarSeleccionNegocio = function(tipo, nombre) {
  if (_finalizarSeleccionNegocioOriginal) {
    _finalizarSeleccionNegocioOriginal(tipo, nombre);
  }
  setTimeout(adaptarInterfazPorNegocio, 500);
};

// Detectar cuando el usuario resetea el tipo
var _resetearTipoNegocioOriginal = window.resetearTipoNegocio;
window.resetearTipoNegocio = function() {
  if (_resetearTipoNegocioOriginal) {
    _resetearTipoNegocioOriginal();
  }
};

// Ejecutar al cargar la página
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(adaptarInterfazPorNegocio, 2500);
});

// También adaptar cuando se cambia de pestaña
document.addEventListener('click', function(e) {
  if (e.target.closest('.nav-btn[data-tab="pos"]')) {
    setTimeout(adaptarInterfazPorNegocio, 300);
  }
});

console.log('OK - Adaptacion por tipo de negocio cargada');




/* ==========================================================================
   AGREGAR USUARIOS ILIMITADOS
   ========================================================================== */

// --- Agregar botón "Nuevo Usuario" al modal ---
function agregarBotonNuevoUsuario() {
  var modal = document.getElementById('modal-users-mgmt');
  if (!modal) return;

  var modalHeader = modal.querySelector('.modal-header');
  if (!modalHeader) return;

  // Verificar si ya existe el botón
  if (modalHeader.querySelector('.btn-nuevo-usuario')) return;

  var btn = document.createElement('button');
  btn.className = 'btn btn-primary btn-nuevo-usuario';
  btn.innerHTML = '<i class="fa-solid fa-user-plus"></i> Nuevo Usuario';
  btn.style.cssText = 'margin-left:auto; margin-right:15px; padding:8px 16px; font-size:0.85rem;';
  btn.onclick = mostrarFormNuevoUsuario;
  
  var closeBtn = modalHeader.querySelector('.modal-close');
  if (closeBtn) {
    modalHeader.insertBefore(btn, closeBtn);
  } else {
    modalHeader.appendChild(btn);
  }
}

// --- Mostrar formulario para nuevo usuario ---
function mostrarFormNuevoUsuario() {
  var modal = document.getElementById('modal-users-mgmt');
  if (!modal) return;

  // Verificar si ya existe el form
  var formExistente = document.getElementById('form-nuevo-usuario');
  if (formExistente) {
    formExistente.style.display = 'block';
    document.getElementById('nuevo-user-username').focus();
    return;
  }

  var modalBody = modal.querySelector('.modal-body');
  if (!modalBody) return;

  // Crear formulario
  var form = document.createElement('div');
  form.id = 'form-nuevo-usuario';
  form.style.cssText = 'background:rgba(245,158,11,0.08); border:2px solid rgba(245,158,11,0.3); border-radius:12px; padding:20px; margin-bottom:20px;';

  form.innerHTML = 
    '<h4 style="color:#f59e0b; margin-bottom:15px; font-size:0.95rem;">' +
      '<i class="fa-solid fa-user-plus"></i> Nuevo Usuario' +
    '</h4>' +
    '<div class="form-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">' +
      '<div class="form-group">' +
        '<label style="font-size:0.8rem; color:#9ca3af; margin-bottom:5px; display:block;">Usuario (sin espacios)</label>' +
        '<input type="text" id="nuevo-user-username" placeholder="Ej: maria" maxlength="20" style="width:100%; padding:10px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:8px; color:#fff;">' +
      '</div>' +
      '<div class="form-group">' +
        '<label style="font-size:0.8rem; color:#9ca3af; margin-bottom:5px; display:block;">Nombre completo</label>' +
        '<input type="text" id="nuevo-user-nombre" placeholder="Ej: Maria Gonzalez" maxlength="50" style="width:100%; padding:10px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:8px; color:#fff;">' +
      '</div>' +
      '<div class="form-group">' +
        '<label style="font-size:0.8rem; color:#9ca3af; margin-bottom:5px; display:block;">PIN de acceso (min 3 caracteres)</label>' +
        '<input type="text" id="nuevo-user-pin" placeholder="Ej: 5555" maxlength="8" style="width:100%; padding:10px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:8px; color:#fff;">' +
      '</div>' +
      '<div class="form-group">' +
        '<label style="font-size:0.8rem; color:#9ca3af; margin-bottom:5px; display:block;">Rol</label>' +
        '<select id="nuevo-user-rol" style="width:100%; padding:10px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:8px; color:#fff;">' +
  '<option value="cashier">Cajero</option>' +
  '<option value="mesero">Mesero</option>' +
  '<option value="admin">Administrador</option>' +
 '</select>' +
      '</div>' +
      '<div style="grid-column:1/-1; display:flex; gap:10px; margin-top:5px;">' +
        '<button type="button" class="btn btn-success" onclick="guardarNuevoUsuario()" style="flex:1;">' +
          '<i class="fa-solid fa-floppy-disk"></i> Guardar Usuario' +
        '</button>' +
        '<button type="button" class="btn btn-secondary" onclick="ocultarFormNuevoUsuario()" style="flex:1;">' +
          '<i class="fa-solid fa-times"></i> Cancelar' +
        '</button>' +
      '</div>' +
    '</div>' +
    '<div id="nuevo-user-error" style="color:#ef4444; font-size:0.85rem; margin-top:10px; display:none;"></div>';

  // Insertar al inicio del modal-body
  modalBody.insertBefore(form, modalBody.firstChild);

  // Focus al primer campo
  setTimeout(function() {
    var input = document.getElementById('nuevo-user-username');
    if (input) input.focus();
  }, 100);
}

// --- Ocultar formulario ---
function ocultarFormNuevoUsuario() {
  var form = document.getElementById('form-nuevo-usuario');
  if (form) form.style.display = 'none';
  
  // Limpiar campos
  var username = document.getElementById('nuevo-user-username');
  var nombre = document.getElementById('nuevo-user-nombre');
  var pin = document.getElementById('nuevo-user-pin');
  var rol = document.getElementById('nuevo-user-rol');
  var error = document.getElementById('nuevo-user-error');
  
  if (username) username.value = '';
  if (nombre) nombre.value = '';
  if (pin) pin.value = '';
  if (rol) rol.value = 'cashier';
  if (error) error.style.display = 'none';
}

// --- Guardar nuevo usuario ---
function guardarNuevoUsuario() {
  var usernameInput = document.getElementById('nuevo-user-username');
  var nombreInput = document.getElementById('nuevo-user-nombre');
  var pinInput = document.getElementById('nuevo-user-pin');
  var rolInput = document.getElementById('nuevo-user-rol');
  var errorDiv = document.getElementById('nuevo-user-error');

  var username = (usernameInput ? usernameInput.value.trim().toLowerCase() : '').replace(/\s+/g, '');
  var nombre = nombreInput ? nombreInput.value.trim() : '';
  var pin = pinInput ? pinInput.value.trim() : '';
  var rol = rolInput ? rolInput.value : 'cashier';

  // Validaciones
  function mostrarError(msg) {
    if (errorDiv) {
      errorDiv.textContent = '⚠️ ' + msg;
      errorDiv.style.display = 'block';
    }
  }

  if (!username) { mostrarError('El usuario es obligatorio'); return; }
  if (username.length < 3) { mostrarError('El usuario debe tener al menos 3 caracteres'); return; }
  if (!nombre) { mostrarError('El nombre es obligatorio'); return; }
  if (!pin) { mostrarError('El PIN es obligatorio'); return; }
  if (pin.length < 3) { mostrarError('El PIN debe tener al menos 3 caracteres'); return; }

  // Verificar que no exista el username
  for (var i = 0; i < appState.users.length; i++) {
    if (appState.users[i].username === username) {
      mostrarError('Ya existe un usuario con el nombre "' + username + '"');
      return;
    }
  }

  // Verificar que no exista el PIN (evitar duplicados)
  for (var j = 0; j < appState.users.length; j++) {
    if (appState.users[j].pin === pin) {
      if (!confirm('⚠️ Ya existe un usuario con el PIN ' + pin + '\n\n¿Continuar de todas formas?')) {
        return;
      }
      break;
    }
  }

  // Crear usuario
  var nuevoUser = {
    id: 'u_' + Date.now(),
    username: username,
    name: nombre,
    pin: pin,
    role: rol
  };

  appState.users.push(nuevoUser);
  saveData();

  // Actualizar vistas
  renderUsersManagementTable();
  renderLoginUserSelect();

  // Ocultar form
  ocultarFormNuevoUsuario();

  // Mensaje de éxito
  alert('✅ Usuario "' + nombre + '" creado exitosamente\n\n' +
        'Usuario: ' + username + '\n' +
        'PIN: ' + pin + '\n' +
        'Rol: ' + rol.toUpperCase()); // <-- Aquí mostramos el rol real
  console.log('Nuevo usuario creado:', username);
}
// --- Actualizar renderUsersManagementTable para mostrar contador ---
var _renderUsersManagementTableOriginal = window.renderUsersManagementTable;
window.renderUsersManagementTable = function() {
  if (_renderUsersManagementTableOriginal) {
    _renderUsersManagementTableOriginal();
  }
  
  // Agregar contador de usuarios
  var modal = document.getElementById('modal-users-mgmt');
  if (modal) {
    var modalBody = modal.querySelector('.modal-body');
    if (modalBody) { // Añadimos esta verificación por si acaso
        var info = modalBody.querySelector('.info-usuarios');
        
        if (!info) {
          info = document.createElement('div');
          info.className = 'info-usuarios';
          info.style.cssText = 'background:rgba(59,130,246,0.1); border:1px solid rgba(59,130,246,0.3); border-radius:8px; padding:12px; margin-bottom:15px; font-size:0.85rem; color:#93c5fd;';
          modalBody.insertBefore(info, modalBody.firstChild);
        }
        
        var admins = appState.users.filter(function(u) { return u.role === 'admin'; }).length;
        var cajeros = appState.users.filter(function(u) { return u.role === 'cashier'; }).length;
        
        info.innerHTML = '<i class="fa-solid fa-users"></i> <strong>' + appState.users.length + ' usuarios</strong> ' +
                         '(' + admins + ' admin, ' + cajeros + ' cajero' + (cajeros !== 1 ? 's' : '') + ')';
    }
  }
};

// --- Ejecutar cuando se abre el modal ---
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    var modalBtn = document.getElementById('btn-manage-users');
    if (modalBtn) {
      modalBtn.addEventListener('click', function() {
        setTimeout(agregarBotonNuevoUsuario, 100);
      });
    }
  }, 1500);
});

console.log('OK - Modulo de usuarios ilimitados cargado');

/* ==========================================================================
   IMPORTADOR DE INVENTARIO DESDE EXCEL/CSV
   ========================================================================== */

var importData = {
  headers: [],
  rows: [],
  mapping: {},
  fileName: ''
};

// --- Abrir modal de importación ---
function abrirImportador() {
  // Resetear todo
  importData = { headers: [], rows: [], mapping: {}, fileName: '' };
  
  // Resetear vista
  var step1 = document.getElementById('import-step-1');
  var step2 = document.getElementById('import-step-2');
  var step3 = document.getElementById('import-step-3');
  if (step1) step1.style.display = 'block';
  if (step2) step2.style.display = 'none';
  if (step3) step3.style.display = 'none';
  
  // Resetear botones
  var btnCancel = document.getElementById('import-btn-cancel');
  var btnBack = document.getElementById('import-btn-back');
  var btnNext = document.getElementById('import-btn-next');
  var btnFinish = document.getElementById('import-btn-finish');
  if (btnCancel) btnCancel.style.display = 'inline-flex';
  if (btnBack) btnBack.style.display = 'none';
  if (btnNext) btnNext.style.display = 'none';
  if (btnFinish) btnFinish.style.display = 'none';
  
  // Resetear input file
  var fileInput = document.getElementById('import-file-input');
  if (fileInput) fileInput.value = '';
  
  // Abrir modal
  var modal = document.getElementById('modal-import-inventory');
  if (modal) modal.classList.add('active');
}

// --- Configurar eventos del importador ---
function initImportador() {
  var btn = document.getElementById('btn-import-inventory');
  if (btn && !btn.dataset.importInit) {
    btn.dataset.importInit = '1';
    btn.addEventListener('click', abrirImportador);
    console.log('OK - Boton importar registrado');
  }
  
  var fileInput = document.getElementById('import-file-input');
  if (fileInput && !fileInput.dataset.importInit) {
    fileInput.dataset.importInit = '1';
    fileInput.addEventListener('change', manejarArchivo);
  }
  
  // Drag and drop
  var dropZone = document.getElementById('import-drop-zone');
  if (dropZone && !dropZone.dataset.importInit) {
    dropZone.dataset.importInit = '1';
    
    dropZone.addEventListener('dragover', function(e) {
      e.preventDefault();
      dropZone.style.borderColor = '#f59e0b';
      dropZone.style.background = 'rgba(245,158,11,0.1)';
    });
    
    dropZone.addEventListener('dragleave', function(e) {
      e.preventDefault();
      dropZone.style.borderColor = 'rgba(245,158,11,0.4)';
      dropZone.style.background = 'rgba(0,0,0,0.2)';
    });
    
    dropZone.addEventListener('drop', function(e) {
      e.preventDefault();
      dropZone.style.borderColor = 'rgba(245,158,11,0.4)';
      dropZone.style.background = 'rgba(0,0,0,0.2)';
      
      var files = e.dataTransfer.files;
      if (files.length > 0) {
        procesarArchivo(files[0]);
      }
    });
    
    dropZone.addEventListener('click', function(e) {
      if (e.target.closest('button')) return;
      document.getElementById('import-file-input').click();
    });
  }
}

// --- Manejar archivo seleccionado ---
function manejarArchivo(e) {
  var file = e.target.files[0];
  if (!file) return;
  procesarArchivo(file);
}

// --- Procesar archivo (Excel o CSV) ---
function procesarArchivo(file) {
  // Verificar tamaño (10 MB)
  if (file.size > 10 * 1024 * 1024) {
    alert('El archivo es muy grande. Maximo 10 MB.');
    return;
  }
  
  var extension = file.name.split('.').pop().toLowerCase();
  
  if (extension === 'csv') {
    leerCSV(file);
  } else if (extension === 'xlsx' || extension === 'xls') {
    leerExcel(file);
  } else {
    alert('Formato no soportado. Usa .xlsx, .xls o .csv');
  }
}

// --- Leer Excel ---
function leerExcel(file) {
  var reader = new FileReader();
  
  reader.onload = function(e) {
    try {
      var data = new Uint8Array(e.target.result);
      var workbook = XLSX.read(data, { type: 'array' });
      var firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      var jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });
      
      procesarDatos(jsonData, file.name);
    } catch (err) {
      alert('Error al leer el archivo Excel: ' + err.message);
      console.error(err);
    }
  };
  
  reader.readAsArrayBuffer(file);
}

// --- Leer CSV ---
function leerCSV(file) {
  var reader = new FileReader();
  
  reader.onload = function(e) {
    try {
      var text = e.target.result;
      var lineas = text.split(/\r?\n/);
      var jsonData = [];
      
      lineas.forEach(function(linea) {
        if (!linea.trim()) return;
        // Detectar separador (coma o punto y coma)
        var separador = linea.indexOf(';') > -1 ? ';' : ',';
        // Parsear respetando comillas
        var campos = parsearCSVLinea(linea, separador);
        jsonData.push(campos);
      });
      
      procesarDatos(jsonData, file.name);
    } catch (err) {
      alert('Error al leer el archivo CSV: ' + err.message);
    }
  };
  
  reader.readAsText(file, 'UTF-8');
}

// --- Parsear línea CSV ---
function parsearCSVLinea(linea, separador) {
  var campos = [];
  var actual = '';
  var dentroComillas = false;
  
  for (var i = 0; i < linea.length; i++) {
    var char = linea[i];
    
    if (char === '"') {
      dentroComillas = !dentroComillas;
    } else if (char === separador && !dentroComillas) {
      campos.push(actual.trim());
      actual = '';
    } else {
      actual += char;
    }
  }
  campos.push(actual.trim());
  
  return campos;
}

// --- Procesar datos leídos ---
function procesarDatos(jsonData, fileName) {
  if (!jsonData || jsonData.length < 2) {
    alert('El archivo esta vacio o no tiene datos suficientes.');
    return;
  }
  
  // Primera fila = headers
  var headers = jsonData[0].map(function(h) { return String(h).trim(); });
  var rows = [];
  
  // Resto = datos
  for (var i = 1; i < jsonData.length; i++) {
    if (jsonData[i].length === 0 || (jsonData[i].length === 1 && !jsonData[i][0])) continue;
    rows.push(jsonData[i]);
  }
  
  importData.headers = headers;
  importData.rows = rows;
  importData.fileName = fileName;
  
  console.log('Archivo procesado:');
  console.log(' - Headers:', headers);
  console.log(' - Filas:', rows.length);
  
  // Mostrar paso 2
  mostrarPaso2();
}

// --- Mostrar paso 2 (mapeo) ---
function mostrarPaso2() {
  document.getElementById('import-step-1').style.display = 'none';
  document.getElementById('import-step-2').style.display = 'block';
  document.getElementById('import-step-3').style.display = 'none';
  
  document.getElementById('import-btn-cancel').style.display = 'inline-flex';
  document.getElementById('import-btn-back').style.display = 'inline-flex';
  document.getElementById('import-btn-next').style.display = 'inline-flex';
  document.getElementById('import-btn-finish').style.display = 'none';
  
  document.getElementById('import-file-name').textContent = importData.fileName;
  document.getElementById('import-row-count').textContent = importData.rows.length;
  
  // Crear mapeo de columnas
  renderizarMapeo();
  
  // Crear vista previa
  renderizarVistaPrevia();
}

// --- Renderizar mapeo de columnas ---
function renderizarMapeo() {
  var container = document.getElementById('import-mapping');
  if (!container) return;
  
  var campos = [
    { key: 'code', label: 'Codigo *', required: true },
    { key: 'name', label: 'Nombre *', required: true },
    { key: 'barcode', label: 'Codigo de Barras', required: false },
    { key: 'groupId', label: 'Categoria/Grupo', required: false },
    { key: 'price', label: 'Precio Venta *', required: true },
    { key: 'cost', label: 'Costo', required: false },
    { key: 'stock', label: 'Stock *', required: true },
    { key: 'desc', label: 'Descripcion', required: false },
    { key: 'icon', label: 'Icono', required: false }
  ];
  
  var html = '';
  campos.forEach(function(campo) {
    var selectHtml = '<option value="">-- No asignar --</option>';
    importData.headers.forEach(function(h, idx) {
      var selected = detectarColumna(campo.key, h) ? ' selected' : '';
      selectHtml += '<option value="' + idx + '"' + selected + '>' + h + '</option>';
    });
    
    html += '<div class="form-group">';
    html += '<label style="font-size:0.8rem; color:#9ca3af; margin-bottom:5px; display:block;">';
    html += campo.label;
    if (campo.required) html += ' <span style="color:#ef4444;">*</span>';
    html += '</label>';
    html += '<select id="map-' + campo.key + '" style="width:100%; padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#fff; font-size:0.85rem;">';
    html += selectHtml;
    html += '</select>';
    html += '</div>';
  });
  
  container.innerHTML = html;
}

// --- Detección automática de columnas ---
function detectarColumna(campo, header) {
  var h = header.toLowerCase().trim();
  
  var variantes = {
    code: ['codigo', 'code', 'cod', 'sku', 'referencia', 'ref', 'clave'],
    name: ['nombre', 'name', 'producto', 'articulo', 'descripcion', 'item', 'detalle'],
    barcode: ['barcode', 'codigo de barras', 'cod barras', 'ean', 'upc', 'barra'],
    groupId: ['categoria', 'grupo', 'category', 'group', 'familia', 'tipo', 'linea'],
    price: ['precio', 'price', 'pvp', 'precio venta', 'venta', 'valor'],
    cost: ['costo', 'cost', 'compra', 'costo unitario', 'precio compra'],
    stock: ['stock', 'cantidad', 'existencia', 'qty', 'quantity', 'inventario', 'unidades'],
    desc: ['descripcion', 'description', 'detalle', 'notas', 'observaciones'],
    icon: ['icono', 'icon', 'imagen', 'imagen url']
  };
  
  var lista = variantes[campo] || [];
  for (var i = 0; i < lista.length; i++) {
    if (h.indexOf(lista[i]) !== -1) return true;
  }
  return false;
}

// --- Renderizar vista previa ---
function renderizarVistaPrevia() {
  var table = document.getElementById('import-preview-table');
  if (!table) return;
  
  var html = '<thead><tr style="background:rgba(245,158,11,0.2);">';
  importData.headers.forEach(function(h) {
    html += '<th style="padding:8px; text-align:left; font-size:0.75rem; text-transform:uppercase;">' + h + '</th>';
  });
  html += '</tr></thead><tbody>';
  
  var maxFilas = Math.min(5, importData.rows.length);
  for (var i = 0; i < maxFilas; i++) {
    html += '<tr style="border-bottom:1px solid rgba(255,255,255,0.05);">';
    importData.headers.forEach(function(h, idx) {
      html += '<td style="padding:6px 8px; font-size:0.8rem;">' + (importData.rows[i][idx] || '') + '</td>';
    });
    html += '</tr>';
  }
  html += '</tbody>';
  
  table.innerHTML = html;
}

// --- Volver a un paso ---
function volverPasoImport(paso) {
  if (paso === 1) {
    document.getElementById('import-step-1').style.display = 'block';
    document.getElementById('import-step-2').style.display = 'none';
    document.getElementById('import-step-3').style.display = 'none';
    
    document.getElementById('import-btn-cancel').style.display = 'inline-flex';
    document.getElementById('import-btn-back').style.display = 'none';
    document.getElementById('import-btn-next').style.display = 'none';
    document.getElementById('import-btn-finish').style.display = 'none';
  }
}

// --- Procesar importación ---
function procesarImportacion() {
  // Obtener mapeo
  var mapping = {};
  var campos = ['code', 'name', 'barcode', 'groupId', 'price', 'cost', 'stock', 'desc', 'icon'];
  
  campos.forEach(function(campo) {
    var select = document.getElementById('map-' + campo);
    if (select && select.value !== '') {
      mapping[campo] = parseInt(select.value);
    }
  });
  
  // Validar campos obligatorios
  if (mapping.code === undefined) { alert('Debes asignar la columna CODIGO'); return; }
  if (mapping.name === undefined) { alert('Debes asignar la columna NOMBRE'); return; }
  if (mapping.price === undefined) { alert('Debes asignar la columna PRECIO'); return; }
  if (mapping.stock === undefined) { alert('Debes asignar la columna STOCK'); return; }
  
  importData.mapping = mapping;
  
  // Obtener opciones
  var optUpdate = document.getElementById('import-opt-update').checked;
  var optCrearGrupos = document.getElementById('import-opt-crear-grupos').checked;
  var optBorrarTodo = document.getElementById('import-opt-borrar-todo').checked;
  
  // Confirmar si borra todo
  if (optBorrarTodo) {
    if (!confirm('⚠️ Se BORRARAN todos los productos actuales.\n\n¿Estas seguro?')) {
      return;
    }
  }
  
  // Realizar importación
  var resultado = realizarImportacion(mapping, optUpdate, optCrearGrupos, optBorrarTodo);
  
  // Mostrar resultado
  mostrarResultadoImportacion(resultado);
}

// --- Realizar importación ---
function realizarImportacion(mapping, optUpdate, optCrearGrupos, optBorrarTodo) {
  var resultado = {
    importados: 0,
    actualizados: 0,
    errores: 0,
    categoriasCreadas: 0,
    detallesErrores: []
  };
  
  // Borrar todo si se solicitó
  if (optBorrarTodo) {
    appState.products = [];
  }
  
  var baseId = Date.now();
  
  importData.rows.forEach(function(row, index) {
    try {
      // Extraer datos
      var code = String(row[mapping.code] || '').trim();
      var name = String(row[mapping.name] || '').trim();
      var price = parseFloat(String(row[mapping.price] || '0').replace(/[$,]/g, '')) || 0;
      var stock = parseInt(String(row[mapping.stock] || '0').replace(/[^0-9-]/g, '')) || 0;
      var cost = mapping.cost !== undefined ? (parseFloat(String(row[mapping.cost] || '0').replace(/[$,]/g, '')) || 0) : 0;
      var barcode = mapping.barcode !== undefined ? String(row[mapping.barcode] || '').trim() : '';
      var desc = mapping.desc !== undefined ? String(row[mapping.desc] || '').trim() : '';
      var icon = mapping.icon !== undefined ? String(row[mapping.icon] || '').trim() : 'P';
      var grupoNombre = mapping.groupId !== undefined ? String(row[mapping.groupId] || '').trim() : 'General';
      
      // Validar mínimos
      if (!code) {
        resultado.errores++;
        resultado.detallesErrores.push('Fila ' + (index + 2) + ': Sin codigo');
        return;
      }
      if (!name) {
        resultado.errores++;
        resultado.detallesErrores.push('Fila ' + (index + 2) + ': Sin nombre');
        return;
      }
      
      // Manejar grupo/categoría
      var groupId = 'general';
      if (grupoNombre) {
        // Buscar grupo existente
        var grupoExistente = null;
        for (var g = 0; g < appState.groups.length; g++) {
          if (appState.groups[g].name.toLowerCase() === grupoNombre.toLowerCase()) {
            grupoExistente = appState.groups[g];
            break;
          }
        }
        
        if (grupoExistente) {
          groupId = grupoExistente.id;
        } else if (optCrearGrupos) {
          var nuevoGrupoId = 'g_' + (baseId + index);
          appState.groups.push({
            id: nuevoGrupoId,
            name: grupoNombre,
            icon: grupoNombre.substring(0, 1).toUpperCase(),
            color: '#f59e0b'
          });
          groupId = nuevoGrupoId;
          resultado.categoriasCreadas++;
        }
      }
      
      // Buscar producto existente por código
      var productoExistente = null;
      for (var p = 0; p < appState.products.length; p++) {
        if (appState.products[p].code === code) {
          productoExistente = appState.products[p];
          break;
        }
      }
      
      if (productoExistente && optUpdate) {
        // Actualizar
        productoExistente.name = name;
        productoExistente.groupId = groupId;
        productoExistente.price = price;
        productoExistente.cost = cost;
        productoExistente.stock = stock;
        if (barcode) productoExistente.barcode = barcode;
        if (desc) productoExistente.desc = desc;
        if (icon) productoExistente.icon = icon;
        if (stock > 0 && productoExistente.status === 'Agotado') productoExistente.status = 'Disponible';
        resultado.actualizados++;
        
      } else if (!productoExistente) {
        // Crear nuevo
        appState.products.push({
          id: 'p_' + (baseId + index),
          code: code,
          barcode: barcode || ('750' + Math.floor(1000000000 + Math.random() * 9000000000)),
          name: name,
          groupId: groupId,
          price: price,
          cost: cost,
          stock: stock,
          status: stock > 0 ? 'Disponible' : 'Agotado',
          icon: icon || 'P',
          desc: desc || '',
          modifiers: { milk: false, size: false, sugar: false, extras: false }
        });
        resultado.importados++;
      }
      
    } catch (e) {
      resultado.errores++;
      resultado.detallesErrores.push('Fila ' + (index + 2) + ': ' + e.message);
    }
  });
  
  // Guardar
  saveData();
  
  return resultado;
}

// --- Mostrar resultado ---
function mostrarResultadoImportacion(resultado) {
  document.getElementById('import-step-1').style.display = 'none';
  document.getElementById('import-step-2').style.display = 'none';
  document.getElementById('import-step-3').style.display = 'block';
  
  document.getElementById('import-btn-cancel').style.display = 'none';
  document.getElementById('import-btn-back').style.display = 'none';
  document.getElementById('import-btn-next').style.display = 'none';
  document.getElementById('import-btn-finish').style.display = 'inline-flex';
  
  var total = resultado.importados + resultado.actualizados;
  var icon = resultado.errores > 0 ? '⚠️' : '✅';
  var color = resultado.errores > 0 ? '#f59e0b' : '#10b981';
  
  document.getElementById('import-result-icon').textContent = icon;
  document.getElementById('import-result-icon').style.color = color;
  document.getElementById('import-result-title').textContent = 'Importacion Completada';
  document.getElementById('import-result-title').style.color = color;
  
  var html = '<div style="display:grid; grid-template-columns:1fr 1fr; gap:15px; margin-bottom:15px;">';
  html += '<div style="background:rgba(16,185,129,0.15); border-radius:8px; padding:15px;"><div style="color:#9ca3af; font-size:0.8rem;">Nuevos productos</div><div style="color:#10b981; font-size:1.8rem; font-weight:bold;">' + resultado.importados + '</div></div>';
  html += '<div style="background:rgba(59,130,246,0.15); border-radius:8px; padding:15px;"><div style="color:#9ca3af; font-size:0.8rem;">Actualizados</div><div style="color:#3b82f6; font-size:1.8rem; font-weight:bold;">' + resultado.actualizados + '</div></div>';
  html += '<div style="background:rgba(245,158,11,0.15); border-radius:8px; padding:15px;"><div style="color:#9ca3af; font-size:0.8rem;">Categorias creadas</div><div style="color:#f59e0b; font-size:1.8rem; font-weight:bold;">' + resultado.categoriasCreadas + '</div></div>';
  html += '<div style="background:rgba(239,68,68,0.15); border-radius:8px; padding:15px;"><div style="color:#9ca3af; font-size:0.8rem;">Errores</div><div style="color:#ef4444; font-size:1.8rem; font-weight:bold;">' + resultado.errores + '</div></div>';
  html += '</div>';
  
  if (resultado.detallesErrores.length > 0) {
    html += '<div style="background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.3); border-radius:8px; padding:15px; max-height:150px; overflow:auto;">';
    html += '<strong style="color:#ef4444; font-size:0.85rem;">Detalles de errores:</strong><ul style="margin:10px 0 0 20px; font-size:0.8rem; color:#9ca3af;">';
    resultado.detallesErrores.slice(0, 20).forEach(function(err) {
      html += '<li>' + err + '</li>';
    });
    if (resultado.detallesErrores.length > 20) {
      html += '<li>... y ' + (resultado.detallesErrores.length - 20) + ' mas</li>';
    }
    html += '</ul></div>';
  }
  
  document.getElementById('import-result-details').innerHTML = html;
  
  // Recargar vistas
  setTimeout(function() {
    renderAllViews();
  }, 500);
}

// --- Finalizar importación ---
function finalizarImportacion() {
  cerrarModal('modal-import-inventory');
  renderAllViews();
  renderInventoryTable();
  renderDBProductsTable();
  renderDBGroupsGrid();
}

// --- Descargar plantilla de ejemplo ---
function descargarPlantillaEjemplo() {
  if (!window.XLSX) {
    alert('La libreria XLSX no esta cargada');
    return;
  }
  
  var datos = [
    ['Codigo', 'Nombre', 'Categoria', 'Codigo de Barras', 'Precio', 'Costo', 'Stock', 'Descripcion'],
    ['PROD-001', 'Producto de Ejemplo 1', 'Categoria A', '7501234567890', 15000, 8000, 50, 'Descripcion del producto'],
    ['PROD-002', 'Producto de Ejemplo 2', 'Categoria B', '7501234567891', 25000, 15000, 30, 'Descripcion del producto'],
    ['PROD-003', 'Producto de Ejemplo 3', 'Categoria A', '7501234567892', 10000, 5000, 100, 'Descripcion del producto']
  ];
  
  var wb = XLSX.utils.book_new();
  var ws = XLSX.utils.aoa_to_sheet(datos);
  
  // Ancho de columnas
  ws['!cols'] = [
    { wch: 15 }, { wch: 30 }, { wch: 15 }, { wch: 20 },
    { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 40 }
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'Inventario');
  XLSX.writeFile(wb, 'Plantilla_Inventario.xlsx');
  
  console.log('Plantilla descargada');
}

// --- Inicializar ---
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(initImportador, 2000);
});

console.log('OK - Modulo importador cargado');


/* ==========================================================================
   MODULO DE MESAS
   ========================================================================== */

// Estructura de mesas: se guarda en appState.mesas
if (!appState.mesas) {
  appState.mesas = [];
}

// Filtro actual de mesas
var mesasFiltroActual = 'todas';

// ==========================================================================
// CRUD DE MESAS
// ==========================================================================

// Abrir modal para agregar mesas
function abrirModalAgregarMesas() {
  var modal = document.getElementById('modal-agregar-mesas');
  if (modal) modal.classList.add('active');
  
  // Actualizar vista previa
  setTimeout(actualizarPreviewMesas, 100);
}

// Actualizar preview en el modal
function actualizarPreviewMesas() {
  var cantidad = parseInt(document.getElementById('cantidad-mesas').value) || 1;
  var prefijo = document.getElementById('prefijo-mesas').value || 'Mesa';
  var inicio = parseInt(document.getElementById('numero-inicial').value) || 1;
  var preview = document.getElementById('preview-mesas');
  
  if (!preview) return;
  
  var nombres = [];
  for (var i = 0; i < Math.min(cantidad, 10); i++) {
    nombres.push(prefijo + ' ' + (inicio + i));
  }
  
  if (cantidad > 10) {
    nombres.push('... y ' + (cantidad - 10) + ' mas');
  }
  
  preview.textContent = nombres.join(', ');
}

// Crear mesas por cantidad
function crearMesasPorCantidad() {
  var cantidad = parseInt(document.getElementById('cantidad-mesas').value) || 0;
  var prefijo = document.getElementById('prefijo-mesas').value.trim() || 'Mesa';
  var inicio = parseInt(document.getElementById('numero-inicial').value) || 1;
  var eliminarExistentes = document.getElementById('mesas-eliminar-existentes').checked;
  
  if (cantidad < 1 || cantidad > 100) {
    alert('La cantidad debe estar entre 1 y 100');
    return;
  }
  
  // Eliminar existentes si se marcó
  if (eliminarExistentes) {
    if (!confirm('⚠️ Se eliminaran todas las mesas existentes.\n\n¿Continuar?')) {
      return;
    }
    appState.mesas = [];
  }
 
  // Crear las mesas
  var baseId = Date.now();
  var creadas = 0;
  
  for (var i = 0; i < cantidad; i++) {
    var numero = inicio + i;
    var nombre = prefijo + ' ' + numero;
    
    // Verificar que no exista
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
        estado: 'libre', // libre | ocupada | por_pagar
        orden: [], // items del carrito
        cliente: '',
        mesero: '',
        notas: '',
        fechaApertura: null,
        total: 0
      });
      creadas++;
    }
  }
  
  // ✅ GUARDAMOS Y ACTUALIZAMOS
  if (typeof saveData === 'function') saveData();
  cerrarModal('modal-agregar-mesas');
  
  // ✅ FORZAMOS EL REFRESCO CON UN PEQUEÑO RETRASO PARA QUE LA NUBE RESPONDA
  setTimeout(function() {
      actualizarVistaMesas();
      actualizarStatsMesas(); // Forzamos los contadores de arriba
      if (typeof actualizarMenuMesas === 'function') actualizarMenuMesas();
      alert('✅ Se crearon ' + creadas + ' mesas correctamente');
  }, 150);
}
// Eliminar una mesa
function eliminarMesa(mesaId) {
  var mesa = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === mesaId) {
      mesa = appState.mesas[i];
      break;
    }
  }
  
  if (!mesa) return;
  
  if (mesa.estado !== 'libre') {
    if (!confirm('⚠️ La ' + mesa.nombre + ' tiene una orden activa.\n\n¿Eliminar de todas formas?')) {
      return;
    }
  } else {
    if (!confirm('¿Eliminar ' + mesa.nombre + '?')) {
      return;
    }
  }
  
  appState.mesas = appState.mesas.filter(function(m) { return m.id !== mesaId; });
  saveData();
  actualizarVistaMesas();
}

// ==========================================================================
// VISTA DE MESAS
// ==========================================================================

function actualizarVistaMesas() {
  var grid = document.getElementById('mesas-grid');
  var vacio = document.getElementById('mesas-vacio');
  if (!grid) return;
  
  if (!appState.mesas || appState.mesas.length === 0) {
    grid.innerHTML = '';
    if (vacio) vacio.style.display = 'block';
    actualizarStatsMesas();
    return;
  }
  
  if (vacio) vacio.style.display = 'none';
  
  // Filtrar
  var mesasFiltradas = appState.mesas;
  if (mesasFiltroActual !== 'todas') {
    mesasFiltradas = appState.mesas.filter(function(m) {
      return m.estado === mesasFiltroActual;
    });
  }
  
  if (mesasFiltradas.length === 0) {
    grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:40px; color:#9ca3af;">No hay mesas en este estado</div>';
    actualizarStatsMesas();
    return;
  }
  
  var html = '';
  mesasFiltradas.forEach(function(mesa) {
    html += renderMesaCard(mesa);
  });
  
  grid.innerHTML = html;
  actualizarStatsMesas();
}

function renderMesaCard(mesa) {
  var tiempoTranscurrido = '';
  if (mesa.fechaApertura) {
    var diff = Math.floor((Date.now() - new Date(mesa.fechaApertura).getTime()) / 60000);
    var horas = Math.floor(diff / 60);
    var mins = diff % 60;
    tiempoTranscurrido = horas > 0 ? (horas + 'h ' + mins + 'm') : (mins + ' min');
  }
  
  var icono = '🪑';
  if (mesa.estado === 'ocupada') icono = '🍽️';
  else if (mesa.estado === 'por_pagar') icono = '💰';
  
  var total = mesa.total || 0;
  var itemsCount = mesa.orden ? mesa.orden.reduce(function(s, i) { return s + i.qty; }, 0) : 0;
  
  var html = '<div class="mesa-card ' + mesa.estado + '" onclick="abrirMesa(\'' + mesa.id + '\')">';
  html += '<div class="mesa-estado"></div>';
  
  // Botones de acción
  html += '<div class="mesa-actions">';
  html += '<button class="mesa-action-btn" onclick="event.stopPropagation(); editarMesa(\'' + mesa.id + '\')" title="Editar"><i class="fa-solid fa-pen"></i></button>';
  html += '<button class="mesa-action-btn delete" onclick="event.stopPropagation(); eliminarMesa(\'' + mesa.id + '\')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>';
  html += '</div>';
  
  // Contenido
  html += '<div class="mesa-numero">' + icono + '</div>';
  html += '<div class="mesa-nombre">' + mesa.nombre + '</div>';
  
  if (mesa.estado === 'libre') {
    html += '<div class="mesa-info">Disponible</div>';
  } else {
    if (mesa.cliente) {
      html += '<div class="mesa-info">👤 ' + mesa.cliente + '</div>';
    }
    html += '<div class="mesa-info">' + itemsCount + ' items</div>';
    html += '<div class="mesa-total">$' + parseFloat(total).toFixed(2) + '</div>';
  }
  
  if (tiempoTranscurrido) {
    html += '<div class="mesa-tiempo"><i class="fa-solid fa-clock"></i> ' + tiempoTranscurrido + '</div>';
  }
  
  html += '</div>';
  return html;
}

function actualizarStatsMesas() {
  if (!appState.mesas) return;
  
  var libres = 0;
  var ocupadas = 0;
  var totalPorCobrar = 0;
  var tiemposTotal = 0;
  var mesasConTiempo = 0;
  
  appState.mesas.forEach(function(m) {
    if (m.estado === 'libre') libres++;
    else {
      ocupadas++;
      totalPorCobrar += parseFloat(m.total || 0);
      
      if (m.fechaApertura) {
        var diff = Math.floor((Date.now() - new Date(m.fechaApertura).getTime()) / 60000);
        tiemposTotal += diff;
        mesasConTiempo++;
      }
    }
  });
  
  var promedio = mesasConTiempo > 0 ? Math.floor(tiemposTotal / mesasConTiempo) : 0;
  
  var el1 = document.getElementById('mesas-libres');
  var el2 = document.getElementById('mesas-ocupadas');
  var el3 = document.getElementById('mesas-por-pagar');
  var el4 = document.getElementById('mesas-tiempo');
  
  if (el1) el1.textContent = libres;
  if (el2) el2.textContent = ocupadas;
  if (el3) el3.textContent = 'BsF ' + totalPorCobrar.toFixed(2);
  if (el4) el4.textContent = promedio + ' min';
}

// Filtrar mesas por estado
function filtrarMesas(filtro, boton) {
  mesasFiltroActual = filtro;
  
  // Actualizar botones
  var botones = document.querySelectorAll('#tab-mesas .cat-pill');
  botones.forEach(function(b) { b.classList.remove('active'); });
  if (boton) boton.classList.add('active');
  
  actualizarVistaMesas();
}

// ==========================================================================
// ABRIR MESA (pedido)
// ==========================================================================

function abrirMesa(mesaId) {
  var mesa = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === mesaId) {
      mesa = appState.mesas[i];
      break;
    }
  }
  
  if (!mesa) return;
  
  // ✅ Si la mesa NO tiene mesero asignado, pedir mesero
  if (!mesa.meseroId || !mesa.meseroNombre) {
    if (typeof window.abrirModalAsignarMesero === 'function') {
      window.abrirModalAsignarMesero(mesa);
      return;
    }
  }
  
  // ✅ Si ya tiene mesero, continuar con el flujo original
  window.mesaActual = mesa;
  
  // Ir al POS
  document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
  document.querySelectorAll('.tab-pane').forEach(function(p) { p.classList.remove('active'); });
  
  var posBtn = document.querySelector('.nav-btn[data-tab="pos"]');
  var posPane = document.getElementById('tab-pos');
  if (posBtn) posBtn.classList.add('active');
  if (posPane) posPane.classList.add('active');
  
  // Cargar la orden de la mesa en el carrito
  if (mesa.orden && mesa.orden.length > 0) {
    currentCart = JSON.parse(JSON.stringify(mesa.orden));
  } else {
    currentCart = [];
  }
  
  // Marcar la mesa como ocupada si estaba libre
  if (mesa.estado === 'libre') {
    mesa.estado = 'ocupada';
    mesa.fechaApertura = new Date().toISOString();
    saveData();
  }
  
  // Mostrar banner de mesa actual
  mostrarBannerMesa(mesa);
  
  // Renderizar carrito
  renderCart();
  
  console.log('Mesa abierta:', mesa.nombre, '| Mesero:', mesa.meseroNombre || 'sin asignar');
}
// ==========================================================================
// GUARDAR ORDEN EN MESA
// ==========================================================================

function guardarOrdenMesa() {
  if (!window.mesaActual) return false;
  
  var mesa = window.mesaActual;
  mesa.orden = JSON.parse(JSON.stringify(currentCart));
  mesa.total = 0;
  currentCart.forEach(function(item) {
    mesa.total += item.unitPrice * item.qty;
  });
  
  if (currentCart.length > 0 && mesa.estado === 'libre') {
    mesa.estado = 'ocupada';
    mesa.fechaApertura = new Date().toISOString();
  }
  
  saveData();
  return true;
}

// ==========================================================================
// EDITAR MESA (nombre y cliente)
// ==========================================================================

function editarMesa(mesaId) {
  var mesa = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === mesaId) {
      mesa = appState.mesas[i];
      break;
    }
  }
  if (!mesa) return;
  
  var nuevoNombre = prompt('Nombre de la mesa:', mesa.nombre);
  if (nuevoNombre === null) return;
  nuevoNombre = nuevoNombre.trim();
  if (!nuevoNombre) return;
  
  mesa.nombre = nuevoNombre;
  
  var cliente = prompt('Nombre del cliente (opcional):', mesa.cliente || '');
  if (cliente !== null) {
    mesa.cliente = cliente.trim();
  }
  
  saveData();
  actualizarVistaMesas();
}

// ==========================================================================
// INTEGRACION CON POS
// ==========================================================================


// ==========================================================================
// VISIBILIDAD DE MENÚS SEGÚN TIPO DE NEGOCIO
// ==========================================================================
// ==========================================================================
// VISIBILIDAD DE MENÚS SEGÚN TIPO DE NEGOCIO
// ==========================================================================
function actualizarMenuMesas() {
    var tipo = localStorage.getItem('CAFE_CONTROL_TIPO_NEGOCIO');
    
    // Definir qué negocios tienen cada módulo
    var negociosConMeseros = ['restaurante', 'cafeteria', 'pizzeria', 'panaderia', 'heladeria'];
    var negociosConDomicilios = ['restaurante', 'cafeteria', 'pizzeria', 'panaderia', 'heladeria', 'tienda', 'farmacia', 'petshop', 'libreria', 'ferreteria', 'ropa'];
    
    var navMeseros = document.querySelector('.nav-btn[data-tab="meseros"]');
    var navMesas = document.getElementById('nav-mesas');
    var navDomicilios = document.querySelector('.nav-btn[data-tab="domicilios"]');
    
    // 1. Meseros (solo restaurantes)
    if (navMeseros) {
        navMeseros.style.display = negociosConMeseros.indexOf(tipo) !== -1 ? '' : 'none';
    }
    
    // 2. Mesas (solo restaurantes)
    if (navMesas) {
        navMesas.style.display = negociosConMeseros.indexOf(tipo) !== -1 ? '' : 'none';
    }
    
    // 3. Domicilios (casi todos)
    if (navDomicilios) {
        navDomicilios.style.display = negociosConDomicilios.indexOf(tipo) !== -1 ? '' : 'none';
    }

    // ✅ 4. Ocultar la pestaña de Meseros en Configuración si no es restaurante
    var tabMeseros = document.getElementById('settings-tab-meseros');
    if (tabMeseros) {
        tabMeseros.style.display = negociosConMeseros.indexOf(tipo) !== -1 ? '' : 'none';
    }
    
    console.log('Menús actualizados para:', tipo);
}
// ==========================================================================
// INICIALIZACION
// ==========================================================================

document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    actualizarMenuMesas();
    // Actualizar menú según tipo de negocio
    actualizarMenuMesas();
    
    // Configurar eventos del modal
    var cantidadInput = document.getElementById('cantidad-mesas');
    var prefijoInput = document.getElementById('prefijo-mesas');
    var inicioInput = document.getElementById('numero-inicial');
    
    if (cantidadInput) cantidadInput.addEventListener('input', actualizarPreviewMesas);
    if (prefijoInput) prefijoInput.addEventListener('input', actualizarPreviewMesas);
    if (inicioInput) inicioInput.addEventListener('input', actualizarPreviewMesas);
    
    // Detectar click en pestaña de mesas
    var navMesasBtn = document.querySelector('.nav-btn[data-tab="mesas"]');
    if (navMesasBtn) {
      navMesasBtn.addEventListener('click', function() {
        setTimeout(actualizarVistaMesas, 200);
      });
    }
    
    // Actualizar cada 30 segundos el tiempo de las mesas
    setInterval(function() {
      var tabMesas = document.getElementById('tab-mesas');
      if (tabMesas && tabMesas.classList.contains('active')) {
        actualizarVistaMesas();
      }
    }, 30000);
    
    console.log('OK - Modulo de mesas cargado');
  }, 2500);
});



/* ==========================================================================
   FUNCIONES DE MODALES - DEFINICION FINAL
   ========================================================================== */

function openModal(id) {
  var el = document.getElementById(id);
  if (el) {
    el.classList.add('active');
    el.style.display = 'flex';
  }
}

function cerrarModal(id) {
  var el = document.getElementById(id);
  if (el) {
    el.classList.remove('active');
    el.style.display = 'none';
  }
}

// Hacerlas globales por si acaso
window.openModal = openModal;
window.cerrarModal = cerrarModal;

console.log('OK - Funciones openModal y cerrarModal DEFINIDAS');



/* ==========================================================================
   MESAS - FLUJO CORREGIDO (VERSION DEFINITIVA)
   ========================================================================== */

// PRIMERO: Limpiar mesas que estén ocupadas sin productos
function limpiarMesasVacias() {
  if (!appState.mesas) return;
  
  var limpiadas = 0;
  appState.mesas.forEach(function(mesa) {
    if (mesa.estado === 'ocupada' && (!mesa.orden || mesa.orden.length === 0)) {
      mesa.estado = 'libre';
      mesa.total = 0;
      mesa.fechaApertura = null;
      limpiadas++;
    }
  });
  
  if (limpiadas > 0) {
    saveData();
    console.log('Mesas vacias liberadas:', limpiadas);
  }
}

// Función para guardar el pedido actual en la mesa
window.guardarPedidoEnMesa = function(silencioso) {
  if (!window.mesaActual) {
    if (!silencioso) console.log('No hay mesa activa');
    return false;
  }
  
  var mesa = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === window.mesaActual.id) {
      mesa = appState.mesas[i];
      break;
    }
  }
  
  if (!mesa) return false;
  
  // Guardar los items
  mesa.orden = JSON.parse(JSON.stringify(currentCart));
  
  // Calcular total
  var total = 0;
  currentCart.forEach(function(item) {
    total += item.unitPrice * item.qty;
  });
  mesa.total = total;
  
  // Actualizar estado
  if (currentCart.length > 0) {
    mesa.estado = 'ocupada';
    if (!mesa.fechaApertura) {
      mesa.fechaApertura = new Date().toISOString();
    }
  } else {
    mesa.estado = 'libre';
    mesa.fechaApertura = null;
    mesa.total = 0;
  }
  
  saveData();
  console.log('GUARDADO: ' + mesa.nombre + ' - ' + currentCart.length + ' items - $' + total.toFixed(2));
  return true;
};

// SOBRESCRIBIR cerrarMesaActual (con guardado automático)
window.cerrarMesaActual = function() {
  if (!window.mesaActual) {
    currentCart = [];
    renderCart();
    return;
  }
  
  // GUARDAR antes de cerrar
  window.guardarPedidoEnMesa(true);
  
  // Limpiar
  window.mesaActual = null;
  currentCart = [];
  renderCart();
  
  // Quitar banner
  var banner = document.getElementById('mesa-banner');
  if (banner) banner.remove();
  
  // Volver a pestaña de mesas
  document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
  document.querySelectorAll('.tab-pane').forEach(function(p) { p.classList.remove('active'); });
  var mesasBtn = document.querySelector('.nav-btn[data-tab="mesas"]');
  var mesasPane = document.getElementById('tab-mesas');
  if (mesasBtn) mesasBtn.classList.add('active');
  if (mesasPane) mesasPane.classList.add('active');
  
  setTimeout(function() {
    actualizarVistaMesas();
  }, 200);
  
  console.log('Mesa cerrada y guardada');
};

// SOBRESCRIBIR guardarMesaSinCerrar
window.guardarMesaSinCerrar = function() {
  if (!window.mesaActual) {
    alert('No hay mesa activa');
    return;
  }
  
  var exito = window.guardarPedidoEnMesa(false);
  
  if (exito) {
    alert('Pedido guardado en ' + window.mesaActual.nombre);
  }
};

// SOBRESCRIBIR abrirMesa - NO marcar ocupada al abrir si está vacía
// SOBRESCRIBIR abrirMesa - CON asignación de mesero + NO marcar ocupada si está vacía
window.abrirMesa = function(mesaId) {
  var mesa = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === mesaId) {
      mesa = appState.mesas[i];
      break;
    }
  }
  
  if (!mesa) return;
  
  // ✅ SI LA MESA NO TIENE MESERO ASIGNADO → pedir mesero primero
  if (!mesa.meseroId || !mesa.meseroNombre) {
    if (typeof window.abrirModalAsignarMesero === 'function') {
      window.abrirModalAsignarMesero(mesa);
      return;
    } else {
      console.warn('⚠️ abrirModalAsignarMesero no está definida - abriendo mesa directo');
    }
  }
  
  // ✅ Si ya tiene mesero → continuar al POS normalmente
  window.mesaActual = mesa;
  
  // Cambiar a POS
  document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
  document.querySelectorAll('.tab-pane').forEach(function(p) { p.classList.remove('active'); });
  var posBtn = document.querySelector('.nav-btn[data-tab="pos"]');
  var posPane = document.getElementById('tab-pos');
  if (posBtn) posBtn.classList.add('active');
  if (posPane) posPane.classList.add('active');
  
  // Cargar orden si tiene
  if (mesa.orden && mesa.orden.length > 0) {
    currentCart = JSON.parse(JSON.stringify(mesa.orden));
  } else {
    currentCart = [];
  }
  
  // NO marcar como ocupada aquí - solo al guardar
  
  if (typeof window.mostrarBannerMesa === 'function') {
    window.mostrarBannerMesa(mesa);
  }
  if (typeof window.renderCart === 'function') {
    window.renderCart();
  }
  
  console.log('✅ Mesa abierta:', mesa.nombre, '| Mesero:', mesa.meseroNombre);
};
// Función para actualizar stats
function actualizarStatsMesasV2() {
  if (!appState.mesas) return;
  
  var libres = 0, ocupadas = 0, totalPorCobrar = 0;
  var tiemposTotal = 0, mesasConTiempo = 0;
  
  appState.mesas.forEach(function(m) {
    if (m.estado === 'libre') libres++;
    else {
      ocupadas++;
      totalPorCobrar += parseFloat(m.total || 0);
      if (m.fechaApertura) {
        var diff = Math.floor((Date.now() - new Date(m.fechaApertura).getTime()) / 60000);
        tiemposTotal += diff;
        mesasConTiempo++;
      }
    }
  });
  
  var promedio = mesasConTiempo > 0 ? Math.floor(tiemposTotal / mesasConTiempo) : 0;
  
  var el1 = document.getElementById('mesas-libres');
  var el2 = document.getElementById('mesas-ocupadas');
  var el3 = document.getElementById('mesas-por-pagar');
  var el4 = document.getElementById('mesas-tiempo');
  
  if (el1) el1.textContent = libres;
  if (el2) el2.textContent = ocupadas;
  if (el3) el3.textContent = 'BsF ' + totalPorCobrar.toFixed(2);
  if (el4) el4.textContent = promedio + ' min';
}

// Sobrescribir actualizarStatsMesas
window.actualizarStatsMesas = actualizarStatsMesasV2;

// Ejecutar limpieza al cargar
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(limpiarMesasVacias, 3000);
});

console.log('OK - Mesas flujo corregido V2');



/* ==========================================================================
   MEJORAS AL MODULO DE MESAS - V3
   1. Division de cuentas
   2. Mover pedido a otra mesa
   3. Ticket con nombre de mesa
   4. Poner mesa en espera
   ========================================================================== */

// ==========================================================================
// 1. DIVISION DE CUENTAS
// ==========================================================================
function abrirDivisionCuentas(mesaId) {
  var mesa = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === mesaId) { mesa = appState.mesas[i]; break; }
  }
  
  if (!mesa || !mesa.orden || mesa.orden.length === 0) {
    alert('La mesa no tiene pedidos');
    return;
  }
  
  var personas = parseInt(prompt('Entre cuantas personas se divide la cuenta?\n\nTotal: $' + mesa.total.toFixed(2), '2'));
  if (!personas || personas < 2 || personas > 50) return;
  
  var porPersona = mesa.total / personas;
  
  var html = '<div class="modal-backdrop active" id="modal-division-cuentas" style="z-index:100001;">';
  html += '<div class="modal-box" style="max-width:500px;">';
  html += '<div class="modal-header">';
  html += '<h3><i class="fa-solid fa-users"></i> Division - ' + mesa.nombre + '</h3>';
  html += '<button class="modal-close" onclick="cerrarDivisionCuentas()">&times;</button>';
  html += '</div>';
  html += '<div class="modal-body">';
  html += '<div style="background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.3); border-radius:10px; padding:15px; margin-bottom:15px; text-align:center;">';
  html += '<div style="color:#9ca3af; font-size:0.85rem;">Total de la cuenta</div>';
  html += '<div style="color:#f59e0b; font-size:2rem; font-weight:bold;">$' + mesa.total.toFixed(2) + '</div>';
  html += '<div style="color:#9ca3af; font-size:0.85rem;">Entre ' + personas + ' personas</div>';
  html += '</div>';
  html += '<div style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3); border-radius:10px; padding:15px; text-align:center;">';
  html += '<div style="color:#9ca3af; font-size:0.85rem;">Cada persona paga</div>';
  html += '<div style="color:#10b981; font-size:2rem; font-weight:bold;">$' + porPersona.toFixed(2) + '</div>';
  html += '</div>';
  html += '</div>';
  html += '<div class="modal-footer">';
  html += '<button class="btn btn-secondary" onclick="cerrarDivisionCuentas()">Cancelar</button>';
  html += '<button class="btn btn-primary" onclick="imprimirDivisionCuentas(\'' + mesaId + '\', ' + personas + ')"><i class="fa-solid fa-print"></i> Imprimir</button>';
  html += '</div></div></div>';
  
  var div = document.createElement('div');
  div.innerHTML = html;
  document.body.appendChild(div.firstChild);
};

function cerrarDivisionCuentas() {
  var m = document.getElementById('modal-division-cuentas');
  if (m) m.remove();
}

function imprimirDivisionCuentas(mesaId, personas) {
  var mesa = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === mesaId) { mesa = appState.mesas[i]; break; }
  }
  if (!mesa) return;
  
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Restaurante';
  var porPersona = mesa.total / personas;
  
  var v = window.open('', 'Division', 'width=400,height=650');
  if (!v) { alert('Permite ventanas emergentes'); return; }
  
  var h = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Division</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{font-family:Courier New,monospace;font-size:11px;padding:5mm;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:14px;margin:2px 0;}.mesa-info{text-align:center;background:#f0f0f0;padding:8px;margin:8px 0;border:2px solid #000;}.persona{border:1px dashed #000;padding:8px;margin:6px 0;}.persona h3{font-size:12px;margin:0 0 4px 0;}.total{font-size:14px;font-weight:bold;text-align:center;margin-top:4px;}</style>';
  h += '</head><body>';
  h += '<div class="header"><h1>' + nombreEmpresa + '</h1><p>DIVISION DE CUENTA</p></div>';
  h += '<div class="mesa-info"><h2 style="margin:0;">' + mesa.nombre + '</h2><p>Total: $' + mesa.total.toFixed(2) + '</p><p>Entre ' + personas + ' personas</p></div>';
  for (var p = 1; p <= personas; p++) {
    h += '<div class="persona"><h3>PERSONA ' + p + '</h3><div class="total">$' + porPersona.toFixed(2) + '</div></div>';
  }
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script></body></html>';
  v.document.write(h);
  v.document.close();
  cerrarDivisionCuentas();
}

// ==========================================================================
// 2. MOVER PEDIDO A OTRA MESA
// ==========================================================================
function abrirMoverMesa(mesaIdOrigen) {
  var mesaOrigen = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === mesaIdOrigen) { mesaOrigen = appState.mesas[i]; break; }
  }
  
  if (!mesaOrigen || !mesaOrigen.orden || mesaOrigen.orden.length === 0) {
    alert('La mesa no tiene pedidos que mover');
    return;
  }
  
  var mesasLibres = appState.mesas.filter(function(m) {
    return m.estado === 'libre' && m.id !== mesaIdOrigen;
  });
  
  if (mesasLibres.length === 0) {
    alert('No hay mesas libres para mover el pedido');
    return;
  }
  
  var html = '<div class="modal-backdrop active" id="modal-mover-mesa" style="z-index:100001;">';
  html += '<div class="modal-box" style="max-width:500px;">';
  html += '<div class="modal-header"><h3><i class="fa-solid fa-arrow-right-arrow-left"></i> Mover Pedido</h3>';
  html += '<button class="modal-close" onclick="cerrarMoverMesa()">&times;</button></div>';
  html += '<div class="modal-body">';
  html += '<div style="background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.3); border-radius:10px; padding:15px; margin-bottom:15px;">';
  html += '<div style="color:#9ca3af; font-size:0.85rem;">Mover desde</div>';
  html += '<div style="color:#ef4444; font-size:1.2rem; font-weight:bold;">' + mesaOrigen.nombre + '</div>';
  html += '<div style="color:#9ca3af; font-size:0.85rem;">Total: $' + mesaOrigen.total.toFixed(2) + '</div>';
  html += '</div>';
  html += '<div style="color:#f59e0b; font-weight:bold; margin-bottom:10px;">Selecciona la mesa destino:</div>';
  html += '<div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(110px, 1fr)); gap:10px;">';
  
  mesasLibres.forEach(function(m) {
    html += '<button onclick="moverPedido(\'' + mesaIdOrigen + '\', \'' + m.id + '\')" style="padding:15px; background:rgba(16,185,129,0.15); border:2px solid #10b981; border-radius:10px; color:#fff; cursor:pointer; font-weight:600; font-size:0.9rem;">';
    html += '<div style="font-size:1.5rem;">🪑</div>' + m.nombre;
    html += '</button>';
  });
  
  html += '</div></div>';
  html += '<div class="modal-footer"><button class="btn btn-secondary" onclick="cerrarMoverMesa()">Cancelar</button></div>';
  html += '</div></div>';
  
  var div = document.createElement('div');
  div.innerHTML = html;
  document.body.appendChild(div.firstChild);
}

function cerrarMoverMesa() {
  var m = document.getElementById('modal-mover-mesa');
  if (m) m.remove();
}

function moverPedido(origenId, destinoId) {
  var origen = null, destino = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === origenId) origen = appState.mesas[i];
    if (appState.mesas[i].id === destinoId) destino = appState.mesas[i];
  }
  
  if (!origen || !destino) return;
  
  destino.orden = origen.orden;
  destino.total = origen.total;
  destino.cliente = origen.cliente;
  destino.fechaApertura = origen.fechaApertura;
  destino.estado = 'ocupada';
  
  origen.orden = [];
  origen.total = 0;
  origen.cliente = '';
  origen.fechaApertura = null;
  origen.estado = 'libre';
  
  saveData();
  cerrarMoverMesa();
  actualizarVistaMesas();
  
  alert('Pedido movido de ' + origen.nombre + ' a ' + destino.nombre);
}

// ==========================================================================
// 3. IMPRIMIR TICKET CON NOMBRE DE MESA
// ==========================================================================
var _imprimirV2Original = window.imprimirTicketTermicoV2;

window.imprimirTicketTermicoV2 = function(items, datos) {
  if (window.mesaActual && window.mesaActual.nombre) {
    datos.mesa = window.mesaActual.nombre;
  }
  imprimirTicketConMesa(items, datos);
};

function imprimirTicketConMesa(items, datos) {
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Restaurante';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var logoEmpresa = empresa.logo || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';
  
  var v = window.open('', 'ImprimirTicket', 'width=400,height=650');
  if (!v) { alert('Permite ventanas emergentes'); return; }
  
  var h = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}.ticket{width:76mm;padding:2mm;margin:0 auto;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:15px;margin:2px 0;}.header p{font-size:10px;margin:1px 0;}.header img{max-height:45px;max-width:100px;margin-bottom:4px;}.mesa-badge{text-align:center;background:#000;color:#fff;padding:6px;margin:6px 0;font-weight:bold;font-size:13px;}.info{font-size:10px;margin:4px 0;}.info div{margin:1px 0;}.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}.items{font-size:11px;margin:4px 0;}.row{display:flex;justify-content:space-between;margin:1px 0;}.row-item{margin:3px 0;}.row-item .name{font-weight:bold;}.row-item .opts{font-size:9px;padding-left:8px;color:#333;}.totals{font-size:11px;margin-top:4px;}.totals .row{margin:2px 0;}.total-final{font-size:14px;font-weight:bold;border-top:1px solid #000;border-bottom:1px solid #000;padding:4px 0;margin:4px 0;}.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}.footer .big{font-size:12px;font-weight:bold;}</style>';
  h += '</head><body><div class="ticket">';
  
  h += '<div class="header">';
  if (logoEmpresa) h += '<img src="' + logoEmpresa + '">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';
  
  if (datos.mesa) {
    h += '<div class="mesa-badge">MESA: ' + datos.mesa.toUpperCase() + '</div>';
  }
  
  h += '<div class="info">';
  h += '<div>Folio: ' + datos.ticketId + '</div>';
  h += '<div>' + new Date().toLocaleString('es-MX') + '</div>';
  h += '<div>Atendio: ' + datos.cashier + '</div>';
  h += '<div>Cliente: ' + datos.customer + '</div>';
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="items">';
  if (items && items.length > 0) {
    items.forEach(function(item) {
      h += '<div class="row-item"><div class="row"><span class="name">' + item.qty + 'x ' + item.name + '</span><span>$' + (item.unitPrice * item.qty).toFixed(2) + '</span></div>';
      var opts = [];
      if (item.options && item.options.size && item.options.size !== 'Chico') opts.push('Tam: ' + item.options.size);
      if (item.options && item.options.milk) opts.push('Leche: ' + item.options.milk);
      if (opts.length > 0) h += '<div class="opts">' + opts.join(' | ') + '</div>';
      h += '</div>';
    });
  }
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="totals">';
  h += '<div class="row"><span>Subtotal:</span><span>$' + datos.subtotal.toFixed(2) + '</span></div>';
  if (datos.tax > 0) h += '<div class="row"><span>IVA:</span><span>$' + datos.tax.toFixed(2) + '</span></div>';
  if (datos.discount > 0) h += '<div class="row"><span>Descuento:</span><span>-$' + datos.discount.toFixed(2) + '</span></div>';
  h += '<div class="row total-final"><span>TOTAL:</span><span>$' + datos.total.toFixed(2) + '</span></div>';
  h += '<div class="row"><span>Metodo:</span><span>' + datos.method + '</span></div>';
  if (datos.method === 'Efectivo') {
    h += '<div class="row"><span>Recibido:</span><span>$' + datos.given.toFixed(2) + '</span></div>';
    h += '<div class="row"><span>Cambio:</span><span>$' + datos.change.toFixed(2) + '</span></div>';
  }
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="footer"><p class="big">' + mensajeEmpresa + '</p><p>*** Conserve su ticket ***</p></div>';
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  
  v.document.write(h);
  v.document.close();
}

// ==========================================================================
// 4. PONER MESA EN ESPERA
// ==========================================================================
function ponerMesaEnEspera(mesaId) {
  var mesa = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === mesaId) { mesa = appState.mesas[i]; break; }
  }
  
  if (!mesa) return;
  if (!mesa.orden || mesa.orden.length === 0) { alert('La mesa no tiene pedidos'); return; }
  
  if (mesa.estado === 'en_espera') {
    mesa.estado = 'ocupada';
    saveData();
    actualizarVistaMesas();
    console.log(mesa.nombre + ' vuelve a ocupada');
  } else {
    if (confirm('Poner ' + mesa.nombre + ' en espera?\n\nIndica que el cliente pidio la cuenta pero aun no ha pagado.')) {
      mesa.estado = 'en_espera';
      saveData();
      actualizarVistaMesas();
      console.log(mesa.nombre + ' en espera');
    }
  }
}

// ==========================================================================
// SOBRESCRIBIR renderMesaCard
// ==========================================================================
window.renderMesaCard = function(mesa) {
  var tiempo = '';
  if (mesa.fechaApertura) {
    var d = Math.floor((Date.now() - new Date(mesa.fechaApertura).getTime()) / 60000);
    var hh = Math.floor(d / 60);
    var mm = d % 60;
    tiempo = hh > 0 ? (hh + 'h ' + mm + 'm') : (mm + ' min');
  }
  
  var icono = '🪑';
  if (mesa.estado === 'ocupada') icono = '🍽️';
  else if (mesa.estado === 'en_espera') icono = '⏸️';
  
  var total = mesa.total || 0;
  var items = mesa.orden ? mesa.orden.reduce(function(s, i) { return s + i.qty; }, 0) : 0;
  
  var html = '<div class="mesa-card ' + mesa.estado + '">';
  html += '<div class="mesa-estado"></div>';
  html += '<div class="mesa-actions">';
  html += '<button class="mesa-action-btn" onclick="event.stopPropagation(); editarMesa(\'' + mesa.id + '\')" title="Editar"><i class="fa-solid fa-pen"></i></button>';
  html += '<button class="mesa-action-btn delete" onclick="event.stopPropagation(); eliminarMesa(\'' + mesa.id + '\')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>';
  html += '</div>';
  
  html += '<div onclick="abrirMesa(\'' + mesa.id + '\')" style="cursor:pointer; flex:1; display:flex; flex-direction:column; justify-content:space-between;">';
  html += '<div class="mesa-numero">' + icono + '</div>';
  html += '<div class="mesa-nombre">' + mesa.nombre + '</div>';
  
  if (mesa.estado === 'libre') {
    html += '<div class="mesa-info">Disponible</div>';
  } else {
    if (mesa.cliente) html += '<div class="mesa-info">👤 ' + mesa.cliente + '</div>';
    html += '<div class="mesa-info">' + items + ' items</div>';
    html += '<div class="mesa-total">$' + parseFloat(total).toFixed(2) + '</div>';
  }
  
  if (tiempo) html += '<div class="mesa-tiempo"><i class="fa-solid fa-clock"></i> ' + tiempo + '</div>';
  html += '</div>';
  
  if ((mesa.estado === 'ocupada' || mesa.estado === 'en_espera') && items > 0) {
    html += '<div style="display:flex; gap:4px; margin-top:8px; flex-wrap:wrap;">';
    html += '<button onclick="event.stopPropagation(); cobrarMesaDirecto(\'' + mesa.id + '\')" style="flex:1; min-width:70px; padding:6px; background:#10b981; color:#fff; border:none; border-radius:6px; font-weight:600; cursor:pointer; font-size:0.72rem;"><i class="fa-solid fa-money-bill-wave"></i> COBRAR</button>';
    html += '<button onclick="event.stopPropagation(); abrirDivisionCuentas(\'' + mesa.id + '\')" style="padding:6px 8px; background:#8b5cf6; color:#fff; border:none; border-radius:6px; cursor:pointer; font-size:0.72rem;" title="Dividir cuenta"><i class="fa-solid fa-users"></i></button>';
    html += '<button onclick="event.stopPropagation(); abrirMoverMesa(\'' + mesa.id + '\')" style="padding:6px 8px; background:#3b82f6; color:#fff; border:none; border-radius:6px; cursor:pointer; font-size:0.72rem;" title="Mover pedido"><i class="fa-solid fa-arrow-right-arrow-left"></i></button>';
    html += '<button onclick="event.stopPropagation(); ponerMesaEnEspera(\'' + mesa.id + '\')" style="padding:6px 8px; background:' + (mesa.estado === 'en_espera' ? '#ef4444' : '#f59e0b') + '; color:#fff; border:none; border-radius:6px; cursor:pointer; font-size:0.72rem;" title="' + (mesa.estado === 'en_espera' ? 'Volver' : 'En espera') + '"><i class="fa-solid fa-' + (mesa.estado === 'en_espera' ? 'play' : 'pause') + '"></i></button>';
    html += '</div>';
  }
  
  html += '</div>';
  return html;
};

console.log('OK - Mejoras de mesas V3 cargadas (Division, Mover, Ticket, Espera)');



/* ==========================================================================
   COBRAR MESA DIRECTO AL POS - VERSION MEJORADA
   ========================================================================== */

// Sobrescribir cobrarMesaDirecto
window.cobrarMesaDirecto = function(mesaId) {
  console.log('Cobrando mesa:', mesaId);
  
  var mesa = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === mesaId) {
      mesa = appState.mesas[i];
      break;
    }
  }
  
  if (!mesa) {
    alert('Mesa no encontrada');
    return;
  }
  
  if (!mesa.orden || mesa.orden.length === 0) {
    alert('La mesa no tiene pedidos.\n\nAgrega productos primero.');
    return;
  }
  
  console.log('Mesa:', mesa.nombre, '- Items:', mesa.orden.length, '- Total: $' + mesa.total);
  
  // 1. Establecer como mesa actual
  window.mesaActual = mesa;
  
  // 2. Cargar la orden en el carrito
  currentCart = JSON.parse(JSON.stringify(mesa.orden));
  
  // 3. Cambiar a la pestaña de Punto de Venta
  document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
  document.querySelectorAll('.tab-pane').forEach(function(p) { p.classList.remove('active'); });
  
  var posBtn = document.querySelector('.nav-btn[data-tab="pos"]');
  var posPane = document.getElementById('tab-pos');
  if (posBtn) posBtn.classList.add('active');
  if (posPane) posPane.classList.add('active');
  
  // 4. Mostrar el banner de la mesa
  mostrarBannerMesa(mesa);
  
  // 5. Renderizar el carrito
  renderCart();
  
  // 6. Actualizar totales
  var subtotal = 0;
  currentCart.forEach(function(item) {
    subtotal += item.unitPrice * item.qty;
  });
  updateTicketTotals(subtotal);
  
  // 7. Esperar un momento y abrir el modal de cobro automáticamente
  setTimeout(function() {
    var btnCheckout = document.getElementById('btn-checkout');
    if (btnCheckout && !btnCheckout.disabled) {
      btnCheckout.click();
      console.log('Modal de cobro abierto');
    }
  }, 500);
};



console.log('OK - Cobrar mesa directo MEJORADO');



/* ==========================================================================
   MODULO DE WHATSAPP AUTOMATICO
   Envio de tickets por WhatsApp al finalizar la venta
   ========================================================================== */

// Configuracion
var WHATSAPP_CONFIG = {
  codigoPais: '57',
  preguntarSiempre: false,    // ⬅️ DESACTIVADO
  mensajePersonalizado: ''
};
// ==========================================================================
// ENVIAR TICKET POR WHATSAPP
// ==========================================================================
function enviarTicketWhatsApp(items, datos, numeroTelefono) {
  if (!items || items.length === 0) {
    alert('No hay productos en el ticket');
    return false;
  }
  
  // Limpiar el numero
  var numero = String(numeroTelefono || '').replace(/\D/g, '');
  if (!numero) {
    alert('Numero de WhatsApp invalido');
    return false;
  }
  
  // Si no empieza con el codigo de pais, agregarlo
  if (numero.length <= 10 && !numero.startsWith(WHATSAPP_CONFIG.codigoPais)) {
    numero = WHATSAPP_CONFIG.codigoPais + numero;
  }
  
  // Datos de la empresa
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Restaurante';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';
  
  // Construir el mensaje
  var m = '';
  m += '*' + nombreEmpresa + '*' + '\n';
  if (nitEmpresa) m += 'NIT: ' + nitEmpresa + '\n';
  if (telEmpresa) m += 'Tel: ' + telEmpresa + '\n';
  if (dirEmpresa) m += dirEmpresa + '\n';
  m += '\n';
  m += '*RECIBO DE COMPRA*' + '\n';
  m += '━━━━━━━━━━━━━━━━' + '\n';
  m += 'Folio: *' + datos.ticketId + '*' + '\n';
  m += 'Fecha: ' + new Date().toLocaleString('es-MX') + '\n';
  m += 'Cliente: ' + (datos.customer || 'Cliente General') + '\n';
  if (datos.mesa) m += 'Mesa: *' + datos.mesa + '*' + '\n';
  if (datos.cashier) m += 'Atendio: ' + datos.cashier + '\n';
  m += '━━━━━━━━━━━━━━━━' + '\n';
  m += '\n';
  m += '*PRODUCTOS:*' + '\n';
  
  items.forEach(function(item) {
    var itemTotal = (item.unitPrice * item.qty).toFixed(2);
    m += '▪ ' + item.qty + 'x ' + item.name + '\n';
    m += '   $' + item.unitPrice.toFixed(2) + ' c/u = *$' + itemTotal + '*' + '\n';
    
    // Opciones / modificadores
    var opts = [];
    if (item.options && item.options.size && item.options.size !== 'Chico') opts.push('Tamano: ' + item.options.size);
    if (item.options && item.options.milk) opts.push('Leche: ' + item.options.milk);
    if (opts.length > 0) {
      m += '   _' + opts.join(' | ') + '_' + '\n';
    }
  });
  
  m += '\n';
  m += '━━━━━━━━━━━━━━━━' + '\n';
  m += 'Subtotal: $' + datos.subtotal.toFixed(2) + '\n';
  if (datos.tax > 0) m += 'IVA: $' + datos.tax.toFixed(2) + '\n';
  if (datos.discount > 0) m += 'Descuento: -$' + datos.discount.toFixed(2) + '\n';
  m += '*TOTAL: $' + datos.total.toFixed(2) + '*' + '\n';
  m += 'Metodo: ' + datos.method + '\n';
  
  if (datos.method === 'Efectivo') {
    m += 'Recibido: $' + datos.given.toFixed(2) + '\n';
    m += 'Cambio: $' + datos.change.toFixed(2) + '\n';
  }
  
  m += '━━━━━━━━━━━━━━━━' + '\n';
  m += '\n';
  m += '*' + mensajeEmpresa + '*' + '\n';
  m += '_Conserve este recibo digital_';
  
  if (WHATSAPP_CONFIG.mensajePersonalizado) {
    m += '\n\n' + WHATSAPP_CONFIG.mensajePersonalizado;
  }
  
  // Abrir WhatsApp Web
  var url = 'https://wa.me/' + numero + '?text=' + encodeURIComponent(m);
  window.open(url, '_blank');
  
  console.log('WhatsApp abierto para:', numero);
  return true;
}

// ==========================================================================
// PREGUNTAR AL FINALIZAR LA VENTA
// ==========================================================================
function preguntarEnviarWhatsApp(items, datos) {
  if (!WHATSAPP_CONFIG.preguntarSiempre) return;
  
  // Verificar si ya tiene telefono
  var telefonoEl = document.getElementById('customer-phone');
  var telefonoExistente = telefonoEl ? telefonoEl.value.trim() : '';
  
  setTimeout(function() {
    var enviar = confirm(
      '📱 ¿Enviar el ticket por WhatsApp?\n\n' +
      'Total: $' + datos.total.toFixed(2) + '\n' +
      'Folio: ' + datos.ticketId
    );
    
    if (!enviar) return;
    
    var numero = telefonoExistente;
    
    if (!numero) {
      numero = prompt(
        '📞 Ingresa el numero de WhatsApp del cliente:\n\n' +
        '• Solo numeros (sin espacios)\n' +
        '• Con codigo de pais si es necesario\n' +
        '• Ejemplo: 3001234567',
        ''
      );
    }
    
    if (!numero || !numero.trim()) {
      console.log('Envio de WhatsApp cancelado');
      return;
    }
    
    enviarTicketWhatsApp(items, datos, numero.trim());
  }, 800);
}

// ==========================================================================
// INTEGRAR CON FINALIZAR VENTA
// ==========================================================================


// ==========================================================================
// BOTON DE REENVIO EN EL HISTORIAL
// ==========================================================================
function reenviarTicketWhatsApp(ticketId) {
  // Buscar la venta en el historial
  var venta = null;
  for (var i = 0; i < appState.salesHistory.length; i++) {
    if (appState.salesHistory[i].ticketId === ticketId) {
      venta = appState.salesHistory[i];
      break;
    }
  }
  
  if (!venta) {
    alert('Venta no encontrada');
    return;
  }
  
  var numero = prompt(
    '📞 Numero de WhatsApp para reenviar el ticket:\n\n' +
    'Folio: ' + venta.ticketId + '\n' +
    'Total: $' + venta.total.toFixed(2) + '\n\n' +
    'Ingresa solo numeros (ej: 3001234567)',
    ''
  );
  
  if (!numero || !numero.trim()) return;
  
  var datos = {
    ticketId: venta.ticketId,
    customer: venta.customer || 'Cliente General',
    subtotal: venta.subtotal || venta.total,
    tax: venta.tax || 0,
    discount: venta.discount || 0,
    total: venta.total,
    method: venta.method,
    given: venta.given || 0,
    change: venta.change || 0,
    cashier: venta.cashierName || 'Cajero',
    mesa: null
  };
  
  enviarTicketWhatsApp(venta.items || [], datos, numero.trim());
}

// ==========================================================================
// AGREGAR BOTON DE WHATSAPP AL HISTORIAL
// ==========================================================================
var _renderSalesHistoryWhatsApp = window.renderSalesHistory;
window.renderSalesHistory = function() {
  if (_renderSalesHistoryWhatsApp) {
    _renderSalesHistoryWhatsApp();
  }
  
  // Agregar boton de WhatsApp a cada fila
  setTimeout(function() {
    var tbody = document.getElementById('sales-history-table');
    if (!tbody) return;
    
    var filas = tbody.querySelectorAll('tr');
    filas.forEach(function(fila) {
      // Si ya tiene el boton, no agregar
      if (fila.querySelector('.btn-whatsapp-historial')) return;
      
      var celdas = fila.querySelectorAll('td');
      if (celdas.length < 2) return;
      
      var ticketIdCell = celdas[0];
      var ticketId = ticketIdCell.textContent.trim();
      
      if (!ticketId || ticketId === '') return;
      
      // Buscar la celda de acciones (ultima)
      var accionesCell = celdas[celdas.length - 1];
      if (!accionesCell) return;
      
      // Crear boton de WhatsApp
      var btnWhats = document.createElement('button');
      btnWhats.className = 'btn btn-success btn-icon btn-whatsapp-historial';
      btnWhats.style.cssText = 'width:28px; height:28px; margin-left:4px; background:#25d366; border-color:#25d366;';
      btnWhats.title = 'Reenviar por WhatsApp';
      btnWhats.innerHTML = '<i class="fa-brands fa-whatsapp"></i>';
      btnWhats.onclick = function(e) {
        e.stopPropagation();
        reenviarTicketWhatsApp(ticketId);
      };
      
      accionesCell.appendChild(btnWhats);
    });
  }, 200);
};

// ==========================================================================
// MENSAJE DE CONFIRMACION
// ==========================================================================
function mostrarNotificacionWhatsApp(mensaje) {
  var notif = document.createElement('div');
  notif.style.cssText = 'position:fixed; top:100px; right:30px; background:#25d366; color:white; padding:16px 24px; border-radius:12px; font-weight:600; box-shadow:0 10px 40px rgba(37,211,102,0.4); z-index:99999; max-width:350px; display:flex; align-items:center; gap:12px;';
  notif.innerHTML = '<i class="fa-brands fa-whatsapp" style="font-size:1.5rem;"></i><span>' + mensaje + '</span>';
  document.body.appendChild(notif);
  
  setTimeout(function() {
    notif.style.transition = 'opacity 0.4s, transform 0.4s';
    notif.style.opacity = '0';
    notif.style.transform = 'translateX(100px)';
    setTimeout(function() { notif.remove(); }, 400);
  }, 3000);
}

console.log('OK - Modulo de WhatsApp automatico cargado');


/* ==========================================================================
   WHATSAPP DESACTIVADO POR EL USUARIO
   ========================================================================== */



/* ==========================================================================
   MODULO DE CAJA - APERTURA / CIERRE / TURNO
   ========================================================================== */

if (!appState.turnos) {
  appState.turnos = [];
}

var turnoActual = null;

function verificarEstadoCaja() {
  turnoActual = null;
  if (appState.turnos) {
    for (var i = 0; i < appState.turnos.length; i++) {
      if (appState.turnos[i].estado === 'abierto') {
        turnoActual = appState.turnos[i];
        break;
      }
    }
  }
  actualizarUICaja();
}

function actualizarUICaja() {
  var btnApertura = document.getElementById('btn-apertura-caja');
  var btnCierre = document.getElementById('btn-cierre-caja');
  var container = document.getElementById('caja-estado-container');
  
  if (!container) return;
  
    if (turnoActual) {
    if (btnApertura) btnApertura.style.display = 'none';
    if (btnCierre) btnCierre.style.display = 'inline-flex';

    var ventas = calcularVentasTurno();
    var montoInicial = parseFloat(turnoActual.montoInicial) || 0;
    var vEfec   = parseFloat(ventas.efectivo) || 0;
    var vTarj   = parseFloat(ventas.tarjeta) || 0;
    var vTrans  = parseFloat(ventas.transferencia) || 0;
    var vTotal  = parseFloat(ventas.total) || 0;
    var vCant   = parseInt(ventas.cantidad, 10) || 0;
    var esperado = montoInicial + vEfec;
    var cajero  = turnoActual.cajero || 'Cajero';
    var fApertura = turnoActual.fechaApertura
      ? new Date(turnoActual.fechaApertura).toLocaleString('es-MX')
      : 'Sin fecha';

    var html = '<div class="caja-estado-card abierta">';
    html += '<div class="caja-estado-header">';
    html += '<h3><i class="fa-solid fa-cash-register"></i> Caja Abierta</h3>';
    html += '<span class="caja-estado-badge abierta">ABIERTA</span>';
    html += '</div>';
    html += '<div class="caja-metricas">';
    html += '<div class="caja-metrica"><div class="caja-metrica-label">Cajero</div><div class="caja-metrica-valor azul" style="font-size:1rem;">' + cajero + '</div></div>';
    html += '<div class="caja-metrica"><div class="caja-metrica-label">Apertura</div><div class="caja-metrica-valor">$' + montoInicial.toFixed(2) + '</div></div>';
    html += '<div class="caja-metrica"><div class="caja-metrica-label">Ventas Efectivo</div><div class="caja-metrica-valor verde">$' + vEfec.toFixed(2) + '</div></div>';
    html += '<div class="caja-metrica"><div class="caja-metrica-label">Otros Metodos</div><div class="caja-metrica-valor azul">$' + (vTarj + vTrans).toFixed(2) + '</div></div>';
    html += '<div class="caja-metrica"><div class="caja-metrica-label">Total Ventas</div><div class="caja-metrica-valor">$' + vTotal.toFixed(2) + '</div></div>';
    html += '<div class="caja-metrica"><div class="caja-metrica-label">Esperado en Caja</div><div class="caja-metrica-valor verde" style="font-size:1.8rem;">$' + esperado.toFixed(2) + '</div></div>';
    html += '</div>';
    html += '<div class="caja-desglose">';
    html += '<div class="caja-desglose-titulo"><i class="fa-solid fa-list"></i> Desglose por Metodo de Pago</div>';
    html += '<div class="caja-desglose-item"><span>Efectivo</span><strong>$' + vEfec.toFixed(2) + '</strong></div>';
    html += '<div class="caja-desglose-item"><span>Tarjeta</span><strong>$' + vTarj.toFixed(2) + '</strong></div>';
    html += '<div class="caja-desglose-item"><span>Transferencia</span><strong>$' + vTrans.toFixed(2) + '</strong></div>';
    html += '<div class="caja-desglose-item"><span>Tickets procesados</span><strong>' + vCant + '</strong></div>';
    html += '</div>';
    html += '<div style="margin-top:15px; font-size:0.85rem; color:#9ca3af; text-align:center;">';
    html += 'Abierta: ' + fApertura;
    html += '</div></div>';
    container.innerHTML = html;

    
  } else {
    if (btnApertura) btnApertura.style.display = 'inline-flex';
    if (btnCierre) btnCierre.style.display = 'none';
    
    var html = '<div class="caja-estado-card cerrada">';
    html += '<div class="caja-estado-header">';
    html += '<h3><i class="fa-solid fa-cash-register"></i> Caja Cerrada</h3>';
    html += '<span class="caja-estado-badge cerrada">CERRADA</span>';
    html += '</div>';
    html += '<div style="text-align:center; padding:30px;">';
    html += '<div style="font-size:64px; margin-bottom:15px;">🔒</div>';
    html += '<h3 style="color:#fff; margin-bottom:10px;">No hay caja abierta</h3>';
    html += '<p style="color:#9ca3af; margin-bottom:20px;">Abre la caja para comenzar a registrar ventas.</p>';
    html += '<button class="btn btn-primary" onclick="abrirModalAperturaCaja()"><i class="fa-solid fa-lock-open"></i> Abrir Caja</button>';
    html += '</div>';
    html += '</div>';
    container.innerHTML = html;
  }
  
  renderHistorialTurnos();
}

function calcularVentasTurno() {
  var resultado = { efectivo: 0, tarjeta: 0, transferencia: 0, total: 0, cantidad: 0 };

  if (!turnoActual || !appState.salesHistory) return resultado;

  var fechaApertura = new Date(turnoActual.fechaApertura).getTime();
  if (isNaN(fechaApertura)) return resultado;

  appState.salesHistory.forEach(function(venta) {
    // ✅ FIX: Comparar por fecha ISO para evitar errores de formato
    var fechaVenta;
    if (venta.fechaISO) {
      fechaVenta = new Date(venta.fechaISO).getTime();
    } else {
      fechaVenta = new Date(venta.date).getTime();
    }
    if (isNaN(fechaVenta)) return;

    // ✅ FIX: Solo sumar si la venta es de ESTE turno y de ESTE cajero
    if (fechaVenta >= fechaApertura && venta.cashierName === turnoActual.cajero) {
      // ✅ FIX: Usar el total real de la venta, sin importar la moneda
      var totalVenta = parseFloat(venta.total) || 0;
      
      resultado.total += totalVenta;
      resultado.cantidad++;

      var metodo = (venta.method || 'Efectivo').toLowerCase().trim();
      if (metodo === 'efectivo') resultado.efectivo += totalVenta;
      else if (metodo === 'tarjeta') resultado.tarjeta += totalVenta;
      else if (metodo === 'transferencia') resultado.transferencia += totalVenta;
      else resultado.efectivo += totalVenta; // Si es otro método, lo sumamos a efectivo
    }
  });

  return resultado;
}

function abrirModalAperturaCaja() {
  if (turnoActual) {
    alert('Ya hay una caja abierta.\n\nCierra la caja actual antes de abrir una nueva.');
    return;
  }
  
  var cajeroEl = document.getElementById('caja-cajero-apertura');
  if (cajeroEl) cajeroEl.value = currentUser ? currentUser.name : 'Cajero';
  
  var fechaEl = document.getElementById('caja-fecha-apertura');
  if (fechaEl) fechaEl.textContent = new Date().toLocaleString('es-MX');
  
  var montoEl = document.getElementById('caja-monto-inicial');
  if (montoEl) montoEl.value = 0;
  
  var obsEl = document.getElementById('caja-obs-apertura');
  if (obsEl) obsEl.value = '';
  
  var modal = document.getElementById('modal-apertura-caja');
  if (modal) modal.classList.add('active');
}

function confirmarAperturaCaja() {
  var montoEl = document.getElementById('caja-monto-inicial');
  var monto = parseFloat(montoEl ? montoEl.value : 0) || 0;
  
  if (monto < 0) {
    alert('El monto inicial no puede ser negativo');
    return;
  }
  
  var obsEl = document.getElementById('caja-obs-apertura');
  var observaciones = obsEl ? obsEl.value.trim() : '';
  
  turnoActual = {
    id: 'turno_' + Date.now(),
    cajero: currentUser ? currentUser.name : 'Cajero',
    usuarioId: currentUser ? currentUser.id : null,
    fechaApertura: new Date().toISOString(),
    montoInicial: monto,
    observacionesApertura: observaciones,
    estado: 'abierto',
    fechaCierre: null,
    montoContado: 0,
    montoEsperado: 0,
    diferencia: 0,
    observacionesCierre: '',
    ventasTurno: null
  };
  
  if (!appState.turnos) appState.turnos = [];
  appState.turnos.unshift(turnoActual);
  saveData();
  localStorage.setItem('CAFE_CONTROL_TURNO_ACTIVO', JSON.stringify(turnoActual));
  
  cerrarModal('modal-apertura-caja');
  actualizarUICaja();
  
  alert('Caja abierta correctamente\n\nCajero: ' + turnoActual.cajero + '\nMonto inicial: $' + monto.toFixed(2));
  console.log('Caja abierta:', turnoActual.id);
}

function abrirModalCierreCaja() {
  if (!turnoActual) {
    alert('No hay caja abierta');
    return;
  }
  
  var ventas = calcularVentasTurno();
  var esperado = (parseFloat(turnoActual.montoInicial) || 0) + (parseFloat(ventas.efectivo) || 0);
  
  var resumen = document.getElementById('cierre-resumen');
  if (resumen) {
    var html = '<div class="cierre-linea"><span>Cajero</span><strong>' + turnoActual.cajero + '</strong></div>';
    html += '<div class="cierre-linea"><span>Fecha apertura</span><strong>' + new Date(turnoActual.fechaApertura).toLocaleString('es-MX') + '</strong></div>';
    html += '<div class="cierre-linea" style="border-top:1px solid rgba(255,255,255,0.1); margin-top:10px; padding-top:12px;"><span>Monto inicial</span><strong>$' + turnoActual.montoInicial.toFixed(2) + '</strong></div>';
    html += '<div class="cierre-linea"><span>+ Ventas efectivo</span><strong>$' + ventas.efectivo.toFixed(2) + '</strong></div>';
    html += '<div class="cierre-linea"><span>+ Ventas tarjeta</span><strong>$' + ventas.tarjeta.toFixed(2) + '</strong></div>';
    html += '<div class="cierre-linea"><span>+ Ventas transferencia</span><strong>$' + ventas.transferencia.toFixed(2) + '</strong></div>';
    html += '<div class="cierre-linea"><span>Tickets procesados</span><strong>' + ventas.cantidad + '</strong></div>';
    html += '<div class="cierre-linea total"><span>ESPERADO EN CAJA</span><strong>$' + esperado.toFixed(2) + '</strong></div>';
    resumen.innerHTML = html;
  }
  
  var contadoEl = document.getElementById('caja-monto-contado');
  if (contadoEl) {
    contadoEl.value = esperado.toFixed(2);
    setTimeout(calcularDiferenciaCierre, 100);
  }
  
  var obsEl = document.getElementById('caja-obs-cierre');
  if (obsEl) obsEl.value = '';
  
  var modal = document.getElementById('modal-cierre-caja');
  if (modal) modal.classList.add('active');
}

function calcularDiferenciaCierre() {
  if (!turnoActual) return;
  
  var ventas = calcularVentasTurno();
  var esperado = turnoActual.montoInicial + ventas.efectivo;
  
  var contadoEl = document.getElementById('caja-monto-contado');
  var contado = parseFloat(contadoEl ? contadoEl.value : 0) || 0;
  
  var diferencia = contado - esperado;
  
  var container = document.getElementById('cierre-diferencia-container');
  if (!container) return;
  
  var html = '';
  if (Math.abs(diferencia) < 0.01) {
    html = '<div style="background:rgba(16,185,129,0.15); border:2px solid #10b981; border-radius:10px; padding:15px; text-align:center;">';
    html += '<div style="color:#10b981; font-size:0.85rem; text-transform:uppercase;">CUADRE EXACTO</div>';
    html += '<div style="color:#10b981; font-size:2rem; font-weight:bold;">$0.00</div>';
    html += '<div style="color:#9ca3af; font-size:0.8rem; margin-top:5px;">La caja cuadra perfectamente</div>';
    html += '</div>';
  } else if (diferencia > 0) {
    html = '<div style="background:rgba(59,130,246,0.15); border:2px solid #3b82f6; border-radius:10px; padding:15px; text-align:center;">';
    html += '<div style="color:#3b82f6; font-size:0.85rem; text-transform:uppercase;">SOBRANTE</div>';
    html += '<div style="color:#3b82f6; font-size:2rem; font-weight:bold;">+$' + diferencia.toFixed(2) + '</div>';
    html += '<div style="color:#9ca3af; font-size:0.8rem; margin-top:5px;">Hay mas efectivo del esperado</div>';
    html += '</div>';
  } else {
    html = '<div style="background:rgba(239,68,68,0.15); border:2px solid #ef4444; border-radius:10px; padding:15px; text-align:center;">';
    html += '<div style="color:#ef4444; font-size:0.85rem; text-transform:uppercase;">FALTANTE</div>';
    html += '<div style="color:#ef4444; font-size:2rem; font-weight:bold;">$' + diferencia.toFixed(2) + '</div>';
    html += '<div style="color:#9ca3af; font-size:0.8rem; margin-top:5px;">Falta efectivo en la caja</div>';
    html += '</div>';
  }
  
  container.innerHTML = html;
}

function confirmarCierreCaja() {
  if (!turnoActual) return;
  
  var contadoEl = document.getElementById('caja-monto-contado');
  var contado = parseFloat(contadoEl ? contadoEl.value : 0) || 0;
  
  if (contado < 0) {
    alert('El monto contado no puede ser negativo');
    return;
  }
  
  var obsEl = document.getElementById('caja-obs-cierre');
  var observaciones = obsEl ? obsEl.value.trim() : '';
  
  var ventas = calcularVentasTurno();
  var esperado = (parseFloat(turnoActual.montoInicial) || 0) + (parseFloat(ventas.efectivo) || 0);
  var diferencia = contado - esperado;
  
  if (Math.abs(diferencia) > 0 && !observaciones) {
    if (!confirm('Hay una diferencia de $' + Math.abs(diferencia).toFixed(2) + '\n\nSe recomienda agregar una observacion.\n\nContinuar de todas formas?')) {
      return;
    }
  }
  
  turnoActual.estado = 'cerrado';
  turnoActual.fechaCierre = new Date().toISOString();
  turnoActual.montoContado = contado;
  turnoActual.montoEsperado = esperado;
  turnoActual.diferencia = diferencia;
  turnoActual.observacionesCierre = observaciones;
  turnoActual.ventasTurno = ventas;
  
  saveData();
  
  var turnoCerrado = JSON.parse(JSON.stringify(turnoActual));
  turnoActual = null;
  
  cerrarModal('modal-cierre-caja');
  actualizarUICaja();
  
  setTimeout(function() {
    if (confirm('Caja cerrada correctamente\n\nDiferencia: $' + diferencia.toFixed(2) + '\n\nImprimir ticket de cierre?')) {
      imprimirTicketCierre(turnoCerrado);
    }
  }, 500);
  
  console.log('Caja cerrada:', turnoCerrado.id);
}

function imprimirTicketCierre(turno) {
  if (!turno || !turno.ventasTurno) return;
  
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Restaurante';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  
  var v = window.open('', 'CierreCaja', 'width=400,height=700');
  if (!v) { alert('Permite ventanas emergentes'); return; }
  
  var ventas = turno.ventasTurno;
  
  var h = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Cierre de Caja</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}.ticket{width:76mm;padding:2mm;margin:0 auto;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:15px;margin:2px 0;}.header p{font-size:10px;margin:1px 0;}.info{font-size:10px;margin:4px 0;}.info div{margin:1px 0;}.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}.row{display:flex;justify-content:space-between;margin:2px 0;font-size:11px;}.row.big{font-size:13px;font-weight:bold;}.total-final{font-size:14px;font-weight:bold;border-top:2px solid #000;border-bottom:2px solid #000;padding:6px 0;margin:6px 0;}.diferencia-ok{background:#eee;padding:6px;text-align:center;font-weight:bold;margin:4px 0;}.diferencia-mal{border:2px solid #000;padding:6px;text-align:center;font-weight:bold;margin:4px 0;}.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}</style>';
  h += '</head><body><div class="ticket">';
  
  h += '<div class="header"><h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';
  
  h += '<div style="text-align:center;font-weight:bold;font-size:13px;margin:6px 0;">*** CIERRE DE CAJA ***</div>';
  
  h += '<div class="info">';
  h += '<div>Turno: ' + turno.id.substring(0, 15) + '</div>';
  h += '<div>Cajero: ' + turno.cajero + '</div>';
  h += '<div>Apertura: ' + new Date(turno.fechaApertura).toLocaleString('es-MX') + '</div>';
  h += '<div>Cierre: ' + new Date(turno.fechaCierre).toLocaleString('es-MX') + '</div>';
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div style="font-weight:bold;margin:4px 0;">RESUMEN DE VENTAS:</div>';
  h += '<div class="row"><span>Tickets procesados:</span><span>' + ventas.cantidad + '</span></div>';
  h += '<div class="row"><span>Ventas efectivo:</span><span>$' + ventas.efectivo.toFixed(2) + '</span></div>';
  h += '<div class="row"><span>Ventas tarjeta:</span><span>$' + ventas.tarjeta.toFixed(2) + '</span></div>';
  h += '<div class="row"><span>Ventas transf.:</span><span>$' + ventas.transferencia.toFixed(2) + '</span></div>';
  h += '<div class="row big"><span>TOTAL VENTAS:</span><span>$' + ventas.total.toFixed(2) + '</span></div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div style="font-weight:bold;margin:4px 0;">CUADRE DE CAJA:</div>';
  h += '<div class="row"><span>Monto inicial:</span><span>$' + turno.montoInicial.toFixed(2) + '</span></div>';
  h += '<div class="row"><span>+ Ventas efectivo:</span><span>$' + ventas.efectivo.toFixed(2) + '</span></div>';
  h += '<div class="row big"><span>= ESPERADO:</span><span>$' + turno.montoEsperado.toFixed(2) + '</span></div>';
  h += '<div class="row"><span>Contado (real):</span><span>$' + turno.montoContado.toFixed(2) + '</span></div>';
  
  h += '<div class="divider">--------------------------------</div>';
  
  var dif = turno.diferencia;
  if (Math.abs(dif) < 0.01) {
    h += '<div class="diferencia-ok">CUADRE EXACTO: $0.00</div>';
  } else if (dif > 0) {
    h += '<div class="diferencia-mal">SOBRANTE: +$' + dif.toFixed(2) + '</div>';
  } else {
    h += '<div class="diferencia-mal">FALTANTE: $' + dif.toFixed(2) + '</div>';
  }
  
  if (turno.observacionesCierre) {
    h += '<div class="divider">--------------------------------</div>';
    h += '<div style="font-size:10px;">Obs: ' + turno.observacionesCierre + '</div>';
  }
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="footer">';
  h += '<p>Firma: ________________</p>';
  h += '<p style="margin-top:15px;">' + turno.cajero + '</p>';
  h += '<p style="margin-top:10px;font-size:9px;">' + new Date().toLocaleString('es-MX') + '</p>';
  h += '</div>';
  
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  
  v.document.write(h);
  v.document.close();
}

function renderHistorialTurnos() {
  var tbody = document.getElementById('tabla-turnos-body');
  if (!tbody) return;
  
  if (!appState.turnos || appState.turnos.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:20px; color:#9ca3af;">Sin turnos registrados</td></tr>';
    return;
  }
  
  var html = '';
  appState.turnos.slice(0, 50).forEach(function(turno) {
    // ✅ PROTECCIÓN CONTRA DATOS UNDEFINED
    var fechaRaw = turno.fechaApertura ? new Date(turno.fechaApertura) : null;
    var fecha = (fechaRaw && !isNaN(fechaRaw.getTime())) 
      ? fechaRaw.toLocaleString('es-MX') 
      : 'Sin fecha';
    
    var ventas = turno.ventasTurno || { total: 0, efectivo: 0 };
    var montoInicial = parseFloat(turno.montoInicial) || 0;
    var montoEsperado = parseFloat(turno.montoEsperado) || 0;
    var montoContado = parseFloat(turno.montoContado) || 0;
    var totalVentas = parseFloat(ventas.total) || 0;
    
    var dif = parseFloat(turno.diferencia);
    if (isNaN(dif)) dif = 0;
    
    var difClass = Math.abs(dif) < 0.01 ? 'ok' : (dif > 0 ? 'sobrante' : 'faltante');
    var difTexto = Math.abs(dif) < 0.01 ? '$0.00' : (dif > 0 ? '+$' + dif.toFixed(2) : '-$' + Math.abs(dif).toFixed(2));
    var estadoClass = turno.estado === 'abierto' ? 'abierto' : 'cerrado';
    var estadoTexto = turno.estado === 'abierto' ? 'ABIERTO' : 'CERRADO';
    
    html += '<tr>';
    html += '<td>' + fecha + '</td>';
    html += '<td><strong>' + (turno.cajero || '-') + '</strong></td>';
    html += '<td>$' + montoInicial.toFixed(2) + '</td>';
    html += '<td>$' + totalVentas.toFixed(2) + '</td>';
    html += '<td>$' + montoEsperado.toFixed(2) + '</td>';
    html += '<td>$' + montoContado.toFixed(2) + '</td>';
    html += '<td><span class="diferencia-badge ' + difClass + '">' + difTexto + '</span></td>';
    html += '<td><span class="turno-estado ' + estadoClass + '">' + estadoTexto + '</span></td>';
    html += '<td>';
    if (turno.estado === 'cerrado') {
      html += '<button class="btn btn-sm btn-secondary" onclick="reimprimirTicketCierre(\'' + turno.id + '\')" title="Reimprimir"><i class="fa-solid fa-print"></i></button>';
    } else {
      html += '<button class="btn btn-sm btn-danger" onclick="abrirModalCierreCaja()" title="Cerrar"><i class="fa-solid fa-lock"></i></button>';
    }
    html += '</td>';
    html += '</tr>';
  });
  
  tbody.innerHTML = html;
}
function reimprimirTicketCierre(turnoId) {
  var turno = null;
  for (var i = 0; i < appState.turnos.length; i++) {
    if (appState.turnos[i].id === turnoId) {
      turno = appState.turnos[i];
      break;
    }
  }
  if (!turno) return;
  
  if (!turno.ventasTurno) {
    turno.ventasTurno = { efectivo: 0, tarjeta: 0, transferencia: 0, total: 0, cantidad: 0 };
  }
  
  imprimirTicketCierre(turno);
}

function exportarHistorialTurnos() {
  if (!appState.turnos || appState.turnos.length === 0) {
    alert('No hay turnos para exportar');
    return;
  }
  
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Café Control POS';

  var html = '<!DOCTYPE html><html><head><meta charset="UTF-8">';
  html += '<title>Historial de Turnos - ' + nombreEmpresa + '</title>';
  html += '<style>';
  html += 'body { font-family: "Segoe UI", Arial, sans-serif; background: #f4f7f6; color: #333; margin: 0; padding: 20px; }';
  html += '.container { max-width: 1200px; margin: 0 auto; background: #fff; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); overflow: hidden; }';
  html += '.header { background: #1f2937; color: #fff; padding: 20px 30px; display: flex; justify-content: space-between; align-items: center; }';
  html += '.header h1 { margin: 0; font-size: 1.5rem; }';
  html += '.header p { margin: 5px 0 0 0; color: #9ca3af; font-size: 0.9rem; }';
  html += '.content { padding: 30px; }';
  html += 'table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 0.85rem; }';
  html += 'th { background: #f59e0b; color: #fff; text-align: left; padding: 12px 10px; font-size: 0.8rem; text-transform: uppercase; }';
  html += 'td { padding: 12px 10px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }';
  html += 'tr:hover { background: #f9fafb; }';
  html += '.badge { padding: 4px 8px; border-radius: 4px; font-size: 0.8rem; font-weight: bold; }';
  html += '.badge-cerrado { background: #e5e7eb; color: #4b5563; }';
  html += '.badge-abierto { background: #d1fae5; color: #065f46; }';
  html += '.badge-ok { background: #d1fae5; color: #065f46; }';
  html += '.badge-sobrante { background: #dbeafe; color: #1e40af; }';
  html += '.badge-faltante { background: #fee2e2; color: #991b1b; }';
  html += '.money { font-family: "Courier New", monospace; font-weight: bold; }';
  html += '.text-green { color: #10b981; }';
  html += '.text-blue { color: #3b82f6; }';
  html += '.text-purple { color: #8b5cf6; }';
  html += '.text-orange { color: #f59e0b; }';
  html += '.footer { text-align: center; padding: 20px; color: #6b7280; font-size: 0.85rem; border-top: 1px solid #e5e7eb; }';
  html += '.resumen-box { background: #f3f4f6; border-radius: 8px; padding: 20px; margin-top: 20px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; }';
  html += '.resumen-item { text-align: center; }';
  html += '.resumen-item .label { font-size: 0.8rem; color: #6b7280; text-transform: uppercase; margin-bottom: 5px; }';
  html += '.resumen-item .value { font-size: 1.2rem; font-weight: bold; }';
  html += '</style></head><body>';

  html += '<div class="container">';
  html += '<div class="header">';
  html += '<div><h1>Historial de Turnos</h1><p>' + nombreEmpresa + '</p></div>';
  html += '<div style="text-align: right;"><p>Exportado el:</p><strong>' + new Date().toLocaleString('es-MX') + '</strong></div>';
  html += '</div>';
  
  html += '<div class="content">';
  html += '<table>';
  html += '<thead><tr>';
  html += '<th>Apertura / Cierre</th><th>Cajero</th><th>Inicial</th>';
  html += '<th>Efectivo</th><th>Tarjeta</th><th>Transfer.</th>';
  html += '<th>Esperado</th><th>Contado</th><th>Diferencia</th><th>Estado</th>';
  html += '</tr></thead><tbody>';

  var totalEfectivoGlobal = 0;
  var totalTarjetaGlobal = 0;
  var totalTransferGlobal = 0;
  var totalVentasGlobal = 0;

  appState.turnos.forEach(function(t) {
    var ventas = t.ventasTurno || {};
    if (t.estado === 'abierto' && !ventas.total) ventas = { efectivo: 0, tarjeta: 0, transferencia: 0, total: 0 };
    
    var vEfec = parseFloat(ventas.efectivo) || 0;
    var vTarj = parseFloat(ventas.tarjeta) || 0;
    var vTrans = parseFloat(ventas.transferencia) || 0;
    var vTotal = parseFloat(ventas.total) || 0;
    
    // Acumulamos para el resumen global
    totalEfectivoGlobal += vEfec;
    totalTarjetaGlobal += vTarj;
    totalTransferGlobal += vTrans;
    totalVentasGlobal += vTotal;
    
    var montoInicial = parseFloat(t.montoInicial) || 0;
    var esperado = parseFloat(t.montoEsperado) || (montoInicial + vEfec);
    var contado = parseFloat(t.montoContado) || 0;
    
    var dif = parseFloat(t.diferencia) || 0;
    var difClass = Math.abs(dif) < 0.01 ? 'badge-ok' : (dif > 0 ? 'badge-sobrante' : 'badge-faltante');
    var difTexto = Math.abs(dif) < 0.01 ? '$0.00' : (dif > 0 ? '+$' + dif.toFixed(2) : '-$' + Math.abs(dif).toFixed(2));
    
    var fApertura = t.fechaApertura ? new Date(t.fechaApertura).toLocaleString('es-MX') : 'Sin fecha';
    var fCierre = t.fechaCierre ? new Date(t.fechaCierre).toLocaleString('es-MX') : '-- En curso --';

    html += '<tr>';
    html += '<td><strong>' + fApertura + '</strong><br><span style="color:#6b7280; font-size:0.8rem;">' + fCierre + '</span></td>';
    html += '<td>' + (t.cajero || '-') + '</td>';
    html += '<td class="money">$' + montoInicial.toFixed(2) + '</td>';
    html += '<td class="money text-green">$' + vEfec.toFixed(2) + '</td>';
    html += '<td class="money text-blue">$' + vTarj.toFixed(2) + '</td>';
    html += '<td class="money text-purple">$' + vTrans.toFixed(2) + '</td>';
    html += '<td class="money">$' + esperado.toFixed(2) + '</td>';
    html += '<td class="money">$' + contado.toFixed(2) + '</td>';
    html += '<td><span class="badge ' + difClass + '">' + difTexto + '</span></td>';
    html += '<td><span class="badge ' + (t.estado === 'abierto' ? 'badge-abierto' : 'badge-cerrado') + '">' + (t.estado || 'cerrado').toUpperCase() + '</span></td>';
    html += '</tr>';
  });

  html += '</tbody></table>';
  
  // Agregamos el resumen global al final
  html += '<div class="resumen-box">';
  html += '<div class="resumen-item"><div class="label">Total Efectivo</div><div class="value text-green">$' + totalEfectivoGlobal.toFixed(2) + '</div></div>';
  html += '<div class="resumen-item"><div class="label">Total Tarjeta</div><div class="value text-blue">$' + totalTarjetaGlobal.toFixed(2) + '</div></div>';
  html += '<div class="resumen-item"><div class="label">Total Transferencia</div><div class="value text-purple">$' + totalTransferGlobal.toFixed(2) + '</div></div>';
  html += '<div class="resumen-item" style="background:#fef3c7; border-radius:6px; padding:10px;"><div class="label" style="color:#b45309;">Total Ventas</div><div class="value text-orange">$' + totalVentasGlobal.toFixed(2) + '</div></div>';
  html += '</div>';

  html += '</div>'; // Fin content

  html += '<div class="footer">';
  html += 'Reporte generado automáticamente por ' + nombreEmpresa + ' POS.';
  html += '</div></div></body></html>';

  var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'Reporte_Turnos_' + new Date().toISOString().slice(0, 10) + '.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}



/* ==========================================================================
   RESETEAR TIPO DE NEGOCIO - VERSION CORREGIDA
   ========================================================================== */

window.resetearTipoNegocio = function() {
  console.log('>>> resetearTipoNegocio ejecutada');
  
  var confirmado = confirm(
    '¿Resetear el tipo de negocio?\n\n' +
    'Se te preguntará de nuevo qué tipo de negocio tienes.\n\n' +
    'Los usuarios, licencia y configuración se mantienen.'
  );
  
  if (!confirmado) {
    console.log('Reset cancelado por el usuario');
    return;
  }
  
  try {
    localStorage.removeItem('CAFE_CONTROL_TIPO_NEGOCIO');
    localStorage.removeItem('CAFE_CONTROL_SESSION');
    sessionStorage.removeItem('license_modal_shown');
    console.log('✅ Tipo de negocio borrado de localStorage');
  } catch (e) {
    console.error('Error al borrar:', e);
  }
  
  console.log('Recargando pagina...');
  location.reload();
};

// También crear una versión con nombre alternativo por si acaso
window.cambiarTipoNegocio = window.resetearTipoNegocio;
/* ==========================================================================
   MÓDULO DE MODIFICADORES (Configuración)
   ========================================================================== */

// --- Renderizar tabla de modificadores ---
window.renderTablaModificadores = function() {
  var tbody = document.getElementById('tabla-modificadores-body');
  if (!tbody) return;
  
  var mods = appState.modificadores || [];
  
  if (mods.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:20px; color:#9ca3af;">Sin modificadores configurados. Hacé clic en "Nuevo Modificador"</td></tr>';
    return;
  }
  
  var html = '';
  mods.forEach(function(m) {
    var tipoTxt = m.tipo === 'unico' ? 'Único' : 'Múltiple';
    var tipoColor = m.tipo === 'unico' ? '#3b82f6' : '#8b5cf6';
    var opcionesCount = (m.opciones || []).length;
    
    var aplicaTxt = 'Todos';
    if (m.aplicaA === 'grupos') aplicaTxt = (m.grupos || []).length + ' grupo(s)';
    if (m.aplicaA === 'productos') aplicaTxt = (m.productos || []).length + ' producto(s)';
    
    var estadoClass = m.activo ? 'success' : 'danger';
    var estadoTxt = m.activo ? '🟢 Activo' : '🔴 Inactivo';
    
    html += '<tr>';
    html += '<td style="font-size:1.5rem; text-align:center;">' + (m.icono || '🔧') + '</td>';
    html += '<td><strong>' + m.nombre + '</strong></td>';
    html += '<td><span style="background:rgba(' + (m.tipo === 'unico' ? '59,130,246' : '139,92,246') + ',0.15); color:' + tipoColor + '; padding:3px 10px; border-radius:12px; font-size:0.8rem; font-weight:600;">' + tipoTxt + '</span></td>';
    html += '<td>' + opcionesCount + ' opciones</td>';
    html += '<td>' + aplicaTxt + '</td>';
    html += '<td><span class="badge badge-' + estadoClass + '">' + estadoTxt + '</span></td>';
    html += '<td>';
    html += '<button class="btn btn-secondary btn-icon" style="width:30px; height:30px; margin-right:4px;" onclick="editarModificador(\'' + m.id + '\')" title="Editar"><i class="fa-solid fa-pen"></i></button>';
    html += '<button class="btn btn-warning btn-icon" style="width:30px; height:30px; margin-right:4px;" onclick="toggleModificador(\'' + m.id + '\')" title="' + (m.activo ? 'Desactivar' : 'Activar') + '"><i class="fa-solid fa-' + (m.activo ? 'toggle-on' : 'toggle-off') + '"></i></button>';
    html += '<button class="btn btn-danger btn-icon" style="width:30px; height:30px;" onclick="eliminarModificador(\'' + m.id + '\')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>';
    html += '</td>';
    html += '</tr>';
  });
  
  tbody.innerHTML = html;
};

// --- Abrir modal para crear ---
window.abrirModalModificador = function() {
  document.getElementById('modal-modificador-titulo').innerHTML = '<i class="fa-solid fa-plus"></i> Nuevo Modificador';
  document.getElementById('mod-id').value = '';
  document.getElementById('mod-nombre').value = '';
  document.getElementById('mod-icono').value = '';
  document.querySelector('input[name="mod-tipo"][value="unico"]').checked = true;
  document.querySelector('input[name="mod-aplica"][value="todos"]').checked = true;
  document.getElementById('mod-grupos-container').style.display = 'none';
  document.getElementById('mod-productos-container').style.display = 'none';
  document.getElementById('mod-error').style.display = 'none';
  
  renderizarOpcionesModificador([]);
  renderizarGruposModificador();
  renderizarProductosModificador();
  
  openModal('modal-modificador');
  
  // ✅ Wire de radios (se aplica cada vez que se abre el modal)
  setTimeout(function() {
    document.querySelectorAll('input[name="mod-aplica"]').forEach(function(radio) {
      var nuevoRadio = radio.cloneNode(true);
      radio.parentNode.replaceChild(nuevoRadio, radio);
      nuevoRadio.addEventListener('change', function() {
        var val = this.value;
        var contG = document.getElementById('mod-grupos-container');
        var contP = document.getElementById('mod-productos-container');
        
        if (val === 'grupos') {
          if (contG) contG.style.display = 'block';
          if (contP) contP.style.display = 'none';
        } else if (val === 'productos') {
          if (contG) contG.style.display = 'none';
          if (contP) contP.style.display = 'block';
        } else {
          if (contG) contG.style.display = 'none';
          if (contP) contP.style.display = 'none';
        }
        console.log('✅ Radio cambiado a:', val);
      });
    });
    console.log('✅ Wire aplicado');
  }, 100);
  
  setTimeout(function() {
    document.getElementById('mod-nombre').focus();
  }, 200);
};

// --- Editar modificador ---
window.editarModificador = function(id) {
  var mod = null;
  for (var i = 0; i < appState.modificadores.length; i++) {
    if (appState.modificadores[i].id === id) { mod = appState.modificadores[i]; break; }
  }
  if (!mod) return;
  
  document.getElementById('modal-modificador-titulo').innerHTML = '<i class="fa-solid fa-pen"></i> Editar: ' + mod.nombre;
  document.getElementById('mod-id').value = mod.id;
  document.getElementById('mod-nombre').value = mod.nombre || '';
  document.getElementById('mod-icono').value = mod.icono || '';
  
  var tipoRadio = document.querySelector('input[name="mod-tipo"][value="' + (mod.tipo || 'unico') + '"]');
  if (tipoRadio) tipoRadio.checked = true;
  
  var aplicaRadio = document.querySelector('input[name="mod-aplica"][value="' + (mod.aplicaA || 'todos') + '"]');
  if (aplicaRadio) aplicaRadio.checked = true;
  
  document.getElementById('mod-grupos-container').style.display = mod.aplicaA === 'grupos' ? 'block' : 'none';
  document.getElementById('mod-productos-container').style.display = mod.aplicaA === 'productos' ? 'block' : 'none';
  document.getElementById('mod-error').style.display = 'none';
  
  renderizarOpcionesModificador(mod.opciones || []);
  renderizarGruposModificador(mod.grupos || []);
  renderizarProductosModificador(mod.productos || []);
  
  openModal('modal-modificador');
};

// --- Renderizar opciones del modificador ---
var opcionesModificadorTemp = [];

function renderizarOpcionesModificador(opciones) {
  opcionesModificadorTemp = JSON.parse(JSON.stringify(opciones || []));
  dibujarOpcionesModificador();
}

function dibujarOpcionesModificador() {
  var cont = document.getElementById('mod-opciones-lista');
  if (!cont) return;
  
  if (opcionesModificadorTemp.length === 0) {
    cont.innerHTML = '<p style="text-align:center; color:#9ca3af; font-size:0.85rem; padding:15px;">No hay opciones. Hacé clic en "Agregar opción".</p>';
    return;
  }
  
  var html = '';
  opcionesModificadorTemp.forEach(function(op, i) {
    html += '<div style="display:grid; grid-template-columns:1fr 120px 40px; gap:8px; margin-bottom:8px; align-items:center;">';
    html += '<input type="text" class="mod-opcion-nombre" data-idx="' + i + '" value="' + (op.nombre || '') + '" placeholder="Nombre de la opción" style="padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#fff;">';
    html += '<input type="number" class="mod-opcion-precio" data-idx="' + i + '" value="' + (op.precio || 0) + '" min="0" step="0.01" placeholder="0.00" style="padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(245,158,11,0.4); border-radius:6px; color:#f59e0b; text-align:right; font-weight:bold;">';
    html += '<button type="button" onclick="eliminarOpcionModificador(' + i + ')" style="width:36px; height:36px; background:#ef4444; border:none; border-radius:6px; color:#fff; cursor:pointer;"><i class="fa-solid fa-trash"></i></button>';
    html += '</div>';
  });
  
  cont.innerHTML = html;
  
  document.querySelectorAll('.mod-opcion-nombre').forEach(function(inp) {
    inp.addEventListener('input', function() {
      var idx = parseInt(this.dataset.idx);
      opcionesModificadorTemp[idx].nombre = this.value;
    });
  });
  
  document.querySelectorAll('.mod-opcion-precio').forEach(function(inp) {
    inp.addEventListener('input', function() {
      var idx = parseInt(this.dataset.idx);
      opcionesModificadorTemp[idx].precio = parseFloat(this.value) || 0;
    });
  });
}

window.agregarOpcionModificador = function() {
  opcionesModificadorTemp.push({ nombre: '', precio: 0 });
  dibujarOpcionesModificador();
};

window.eliminarOpcionModificador = function(idx) {
  opcionesModificadorTemp.splice(idx, 1);
  dibujarOpcionesModificador();
};

// --- Renderizar grupos ---
function renderizarGruposModificador(seleccionados) {
  var cont = document.getElementById('mod-grupos-lista');
  if (!cont) return;
  seleccionados = seleccionados || [];
  
  var html = '';
  (appState.groups || []).forEach(function(g) {
    var checked = seleccionados.indexOf(g.id) !== -1 ? 'checked' : '';
    html += '<label style="display:flex; align-items:center; gap:6px; padding:6px 8px; background:rgba(0,0,0,0.2); border-radius:6px; cursor:pointer;">';
    html += '<input type="checkbox" class="mod-grupo-check" value="' + g.id + '" ' + checked + ' style="width:16px; height:16px;">';
    html += '<span style="color:#fff; font-size:0.85rem;">' + (g.icon || '') + ' ' + g.name + '</span>';
    html += '</label>';
  });
  cont.innerHTML = html;
}

// --- Renderizar productos ---
function renderizarProductosModificador(seleccionados) {
  var cont = document.getElementById('mod-productos-lista');
  if (!cont) return;
  seleccionados = seleccionados || [];
  
  var html = '';
  (appState.products || []).forEach(function(p) {
    var checked = seleccionados.indexOf(p.id) !== -1 ? 'checked' : '';
    html += '<label style="display:flex; align-items:center; gap:6px; padding:6px 8px; background:rgba(0,0,0,0.2); border-radius:6px; cursor:pointer;">';
    html += '<input type="checkbox" class="mod-producto-check" value="' + p.id + '" ' + checked + ' style="width:16px; height:16px;">';
    html += '<span style="color:#fff; font-size:0.85rem;">' + (p.icon || '') + ' ' + p.name + '</span>';
    html += '</label>';
  });
  cont.innerHTML = html;
}

// --- Guardar modificador ---
window.guardarModificador = function() {
  var id = document.getElementById('mod-id').value;
  var nombre = document.getElementById('mod-nombre').value.trim();
  var icono = document.getElementById('mod-icono').value.trim() || '🔧';
  var tipo = document.querySelector('input[name="mod-tipo"]:checked').value;
  var aplicaA = document.querySelector('input[name="mod-aplica"]:checked').value;
  var errorDiv = document.getElementById('mod-error');
  
  function mostrarError(msg) {
    errorDiv.textContent = '⚠️ ' + msg;
    errorDiv.style.display = 'block';
  }
  
  if (!nombre) { mostrarError('El nombre es obligatorio'); return; }
  
  var opcionesValidas = opcionesModificadorTemp.filter(function(o) { return o.nombre && o.nombre.trim(); });
  if (opcionesValidas.length === 0) { mostrarError('Agregá al menos una opción'); return; }
  
  var gruposSel = [];
  var productosSel = [];
  
  if (aplicaA === 'grupos') {
    document.querySelectorAll('.mod-grupo-check:checked').forEach(function(cb) { gruposSel.push(cb.value); });
    if (gruposSel.length === 0) { mostrarError('Seleccioná al menos un grupo'); return; }
  }
  
  if (aplicaA === 'productos') {
    document.querySelectorAll('.mod-producto-check:checked').forEach(function(cb) { productosSel.push(cb.value); });
    if (productosSel.length === 0) { mostrarError('Seleccioná al menos un producto'); return; }
  }
  
  errorDiv.style.display = 'none';
  
  var datos = {
    nombre: nombre,
    icono: icono,
    tipo: tipo,
    aplicaA: aplicaA,
    productos: productosSel,
    grupos: gruposSel,
    opciones: opcionesValidas
  };
  
  if (id) {
    for (var i = 0; i < appState.modificadores.length; i++) {
      if (appState.modificadores[i].id === id) {
        appState.modificadores[i].nombre = datos.nombre;
        appState.modificadores[i].icono = datos.icono;
        appState.modificadores[i].tipo = datos.tipo;
        appState.modificadores[i].aplicaA = datos.aplicaA;
        appState.modificadores[i].productos = datos.productos;
        appState.modificadores[i].grupos = datos.grupos;
        appState.modificadores[i].opciones = datos.opciones;
        break;
      }
    }
  } else {
    datos.id = 'mod_' + Date.now();
    datos.activo = true;
    appState.modificadores.push(datos);
  }
  
  saveData();
  renderTablaModificadores();
  cerrarModal('modal-modificador');
  console.log('✅ Modificador guardado:', datos.nombre);
};

// --- Toggle activo/inactivo ---
window.toggleModificador = function(id) {
  for (var i = 0; i < appState.modificadores.length; i++) {
    if (appState.modificadores[i].id === id) {
      appState.modificadores[i].activo = !appState.modificadores[i].activo;
      break;
    }
  }
  saveData();
  renderTablaModificadores();
};

// --- Eliminar modificador ---
window.eliminarModificador = function(id) {
  var mod = null;
  for (var i = 0; i < appState.modificadores.length; i++) {
    if (appState.modificadores[i].id === id) { mod = appState.modificadores[i]; break; }
  }
  if (!mod) return;
  
  if (!confirm('¿Eliminar el modificador "' + mod.nombre + '"?')) return;
  
  appState.modificadores = appState.modificadores.filter(function(m) { return m.id !== id; });
  saveData();
  renderTablaModificadores();
  console.log('🗑️ Modificador eliminado:', mod.nombre);
};

// --- Wire eventos de los radios ---
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    document.querySelectorAll('input[name="mod-aplica"]').forEach(function(radio) {
      radio.addEventListener('change', function() {
        var val = this.value;
        var contG = document.getElementById('mod-grupos-container');
        var contP = document.getElementById('mod-productos-container');
        if (contG) contG.style.display = val === 'grupos' ? 'block' : 'none';
        if (contP) contP.style.display = val === 'productos' ? 'block' : 'none';
      });
    });
  }, 2000);
});

// --- Renderizar tabla al abrir Configuración > Modificadores ---
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    document.querySelectorAll('.settings-tab-btn').forEach(function(tab) {
      tab.addEventListener('click', function() {
        setTimeout(function() {
          if (tab.dataset.settings === 'modificadores' && typeof renderTablaModificadores === 'function') {
            renderTablaModificadores();
          }
        }, 150);
      });
    });
  }, 2500);
});

// ==========================================================================
// WIRE: Mostrar/ocultar contenedores según "Aplica a"
// ==========================================================================
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    // Escuchar cambios en los radios de "Aplica a"
    document.querySelectorAll('input[name="mod-aplica"]').forEach(function(radio) {
      radio.addEventListener('change', function() {
        var val = this.value;
        var contG = document.getElementById('mod-grupos-container');
        var contP = document.getElementById('mod-productos-container');
        
        if (contG) contG.style.display = val === 'grupos' ? 'block' : 'none';
        if (contP) contP.style.display = val === 'productos' ? 'block' : 'none';
        
        // Asegurar que las listas estén renderizadas
        if (val === 'grupos' && typeof renderizarGruposModificador === 'function') {
          var seleccionados = [];
          document.querySelectorAll('.mod-grupo-check:checked').forEach(function(cb) {
            seleccionados.push(cb.value);
          });
          renderizarGruposModificador(seleccionados);
        }
        if (val === 'productos' && typeof renderizarProductosModificador === 'function') {
          var seleccionados = [];
          document.querySelectorAll('.mod-producto-check:checked').forEach(function(cb) {
            seleccionados.push(cb.value);
          });
          renderizarProductosModificador(seleccionados);
        }
      });
    });
    
    console.log('✅ Wire de radios "Aplica a" activado');
  }, 2500);
});

console.log('✅ Módulo de Modificadores cargado');


console.log('OK - Resetear tipo de negocio REGISTRADO');



/* ==========================================================================
   TASA DE CAMBIO + RENDER POS CON USD (Sobrescritura segura)
   ========================================================================== */

// ✅ Función para leer la tasa de cambio
function getTasaCambio() {
  var config = {};
  try {
    config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}');
  } catch (e) { config = {}; }
  
  var empresa = config.empresa || {};
  
  return {
    tasa: parseFloat(empresa.tasaCambio) || 0,
    activo: !!empresa.modoDivisaActivo
  };
}

// ✅ Sobrescribir renderPOSProducts (sin tocar la original)
window.renderPOSProducts = function() {
  var grid = document.getElementById('pos-products-grid');
  var searchEl = document.getElementById('pos-search');
  if (!grid) return;
  var search = searchEl ? searchEl.value.toLowerCase().trim() : '';
 var filtered = [];
appState.products.forEach(function(p) {
      // ✅ FILTRO: Ocultar si es ingrediente o está en el grupo Ingredientes
    var esIng = p.esIngrediente === true;
    if (!esIng) {
      for (var g = 0; g < appState.groups.length; g++) {
        if (appState.groups[g].id === p.groupId) {
          var n = appState.groups[g].name.toLowerCase();
          if (n.indexOf('ingrediente') !== -1 || n.indexOf('insumo') !== -1) {
            esIng = true;
          }
          break;
        }
      }
    }
    if (esIng) return; // Lo salta, no lo dibuja en el POS

  var matchesGroup = currentCategoryFilter === 'ALL' || p.groupId === currentCategoryFilter;
  var matchesSearch = p.name.toLowerCase().indexOf(search) !== -1 || p.code.toLowerCase().indexOf(search) !== -1;
  if (matchesGroup && matchesSearch && p.status !== 'Inactivo') filtered.push(p);
});
  if (filtered.length === 0) {
    grid.innerHTML = '<div class="empty-cart" style="grid-column: 1/-1;"><i class="fa-solid fa-mug-saucer"></i><p>No hay articulos.</p></div>';
    return;
  }
  
  var infoTasa = getTasaCambio();
  var html = '';
  
  filtered.forEach(function(p) {
    var isOut = p.stock <= 0 || p.status === 'Agotado';
    var isLow = p.stock > 0 && p.stock <= 5;
    var badge = '';
    if (isOut) badge = '<span class="product-badge out-stock">Agotado</span>';
    else if (isLow) badge = '<span class="product-badge low-stock">Quedan ' + p.stock + '</span>';
    
    html += '<div class="product-card ' + (isOut ? 'disabled' : '') + '" data-id="' + p.id + '">';
    html += badge;
    html += '<div class="product-icon">' + (p.icon || 'C') + '</div>';
    html += '<div class="product-info"><h4>' + p.name + '</h4><p>' + (p.desc || '') + '</p></div>';
    html += '<div class="product-footer">';
    
    if (infoTasa.activo && infoTasa.tasa > 0) {
      var precioUSD = p.price / infoTasa.tasa;
      html += '<div style="display:flex; flex-direction:column;">';
      html += '<span class="product-price" style="color:#10b981;">$' + precioUSD.toFixed(2) + '</span>';
      html += '<span style="font-size:0.7rem; color:#9ca3af; margin-top:2px;">Bs. ' + parseFloat(p.price).toFixed(2) + '</span>';
      html += '</div>';
    } else {
      html += '<span class="product-price">$' + parseFloat(p.price).toFixed(2) + '</span>';
    }
    
    html += '<button class="product-add-btn" ' + (isOut ? 'disabled' : '') + '><i class="fa-solid fa-plus"></i></button>';
    html += '</div></div>';
  });
  
  grid.innerHTML = html;
  
      grid.querySelectorAll('.product-card').forEach(function(card) {
    // ✅ BLINDAJE: Evitar doble evento
    if (card.dataset.clickWired) return; 
    card.dataset.clickWired = 'true';    
    
    card.addEventListener('click', function(e) {
      // ✅ CANDADO ANTI-DOBLE CLIC
      if (window._clickLock) return; // Si está bloqueado, no hace nada
      window._clickLock = true;      // Bloqueamos el clic
      
      // Liberamos el candado en 0.3 segundos
      setTimeout(function() { window._clickLock = false; }, 300);

      var prodId = card.dataset.id;
      var product = null;
      for (var i = 0; i < appState.products.length; i++) {
        if (appState.products[i].id === prodId) { product = appState.products[i]; break; }
      }
            if (!product || product.stock <= 0 || product.status === 'Agotado') return;
      
      // ✅ NUEVO: Verificar si hay modificadores nuevos que apliquen
      var tieneModificadoresNuevos = false;
      (appState.modificadores || []).forEach(function(mod) {
        if (!mod.activo) return;
        if (mod.aplicaA === 'todos') tieneModificadoresNuevos = true;
        else if (mod.aplicaA === 'grupos' && (mod.grupos || []).indexOf(product.groupId) !== -1) tieneModificadoresNuevos = true;
        else if (mod.aplicaA === 'productos' && (mod.productos || []).indexOf(product.id) !== -1) tieneModificadoresNuevos = true;
      });
      
      if (tieneModificadoresNuevos) {
        openCustomizeModal(product);
      } else {
        addToCart(product, { modificadores: [], extraPrice: 0, instructions: '' });
      }
    });
  });
};

console.log('OK - Tasa de cambio y POS con USD cargados');



/* ==========================================================================
   CARRITO Y TOTALES CON USD (Sobrescritura segura)
   ========================================================================== */

// ✅ Sobrescribir renderCart
window.renderCart = function() {
  var container = document.getElementById('ticket-items-list');
  var btnCheckout = document.getElementById('btn-checkout');
  if (!container) return;
  
  if (currentCart.length === 0) {
    container.innerHTML = '<div class="empty-cart"><i class="fa-solid fa-basket-shopping"></i><p>El ticket esta vacio</p><small>Haz clic en un producto</small></div>';
    if (btnCheckout) btnCheckout.disabled = true;
    updateTicketTotals(0);
    return;
  }
  
  if (btnCheckout) btnCheckout.disabled = false;
  
  var infoTasa = getTasaCambio();
  var subtotal = 0;
  var html = '';
  
  currentCart.forEach(function(item, index) {
    var itemSubtotal = item.unitPrice * item.qty;
    subtotal += itemSubtotal;
    
    // ✅ NUEVO: Modificadores (formato nuevo)
    var optParts = [];
    var mods = (item.options && item.options.modificadores) || [];
    mods.forEach(function(m) {
      var precioTxt = m.precio > 0 ? ' (+BsF ' + parseFloat(m.precio).toFixed(2) + ')' : '';
      optParts.push(m.opcion + precioTxt);
    });
    if (item.options && item.options.instructions) {
      optParts.push('Nota: ' + item.options.instructions);
    }
    var optionsStr = optParts.length > 0 ? optParts.join(' · ') : '';
    
    var precioSubtotal = '';
    var precioUnitario = '';
    
    if (infoTasa.activo && infoTasa.tasa > 0) {
      var subtotalUSD = itemSubtotal / infoTasa.tasa;
      var unitarioUSD = item.unitPrice / infoTasa.tasa;
      precioSubtotal = '<span class="cart-item-subtotal">$' + subtotalUSD.toFixed(2) + ' <small style="color:#9ca3af; font-weight:normal;">(Bs. ' + itemSubtotal.toFixed(2) + ')</small></span>';
      precioUnitario = 'BsF ' + unitarioUSD.toFixed(2) + ' c/u (Bs. ' + item.unitPrice.toFixed(2) + ')';
    } else {
      precioSubtotal = '<span class="cart-item-subtotal">$' + itemSubtotal.toFixed(2) + '</span>';
      precioUnitario = 'BsF ' + item.unitPrice.toFixed(2) + ' c/u';
    }
    
    html += '<div class="cart-item">';
    html += '<div class="cart-item-header"><span>' + (item.icon || 'C') + ' ' + item.name + '</span>' + precioSubtotal + '</div>';
    if (optionsStr) html += '<div class="cart-item-mods">' + optionsStr + '</div>';
    html += '<div class="cart-item-controls">';
    html += '<div class="qty-btn-group">';
    html += '<button class="qty-btn" onclick="updateCartQty(' + index + ', -1)">-</button>';
    html += '<span class="qty-val">' + item.qty + '</span>';
    html += '<button class="qty-btn" onclick="updateCartQty(' + index + ', 1)">+</button>';
    html += '</div>';
    html += '<small class="text-muted">' + precioUnitario + '</small>';
    html += '</div></div>';
  });
  
  container.innerHTML = html;
  updateTicketTotals(subtotal);
};

// ✅ Sobrescribir updateTicketTotals
window.updateTicketTotals = function(subtotal) {
  var applyTaxEl = document.getElementById('apply-tax');
  var discountEl = document.getElementById('summary-discount');
  var applyTax = applyTaxEl ? applyTaxEl.checked : false;
  var discountVal = discountEl ? parseFloat(discountEl.value || 0) : 0;
  
  var tax = applyTax ? subtotal * 0.16 : 0;
  var total = Math.max(0, subtotal + tax - discountVal);
  
  var infoTasa = getTasaCambio();
  
  var el1 = document.getElementById('summary-subtotal');
  var el2 = document.getElementById('summary-tax');
  var el3 = document.getElementById('summary-total');
  
  if (infoTasa.activo && infoTasa.tasa > 0) {
    var subtotalUSD = subtotal / infoTasa.tasa;
    var taxUSD = tax / infoTasa.tasa;
    var totalUSD = total / infoTasa.tasa;
    
    if (el1) el1.innerHTML = 'BsF ' + subtotalUSD.toFixed(2) + ' <small style="color:#9ca3af; font-weight:normal; font-size:0.8rem;">(Bs. ' + subtotal.toFixed(2) + ')</small>';
    if (el2) el2.innerHTML = 'BsF ' + taxUSD.toFixed(2) + ' <small style="color:#9ca3af; font-weight:normal; font-size:0.8rem;">(Bs. ' + tax.toFixed(2) + ')</small>';
    if (el3) el3.innerHTML = 'BsF ' + totalUSD.toFixed(2) + ' <small style="color:#9ca3af; font-weight:normal; font-size:0.8rem;">(Bs. ' + total.toFixed(2) + ')</small>';
  } else {
    if (el1) el1.textContent = 'BsF ' + subtotal.toFixed(2);
    if (el2) el2.textContent = 'BsF ' + tax.toFixed(2);
    if (el3) el3.textContent = 'BsF ' + total.toFixed(2);
  }
};

console.log('OK - Carrito y totales con USD cargados');



/* ==========================================================================
   TICKET CON DOBLE MONEDA (Sobrescritura segura)
   ========================================================================== */

// ✅ Sobrescribir renderReceiptPreview
window.renderReceiptPreview = function(subtotal, tax, discount, total) {
  var now = new Date();
  var ticketId = '#ORD-' + Math.floor(1000 + Math.random() * 9000);
  var el1 = document.getElementById('rec-datetime');
  var el2 = document.getElementById('rec-ticket-id');
  var el3 = document.getElementById('rec-cashier-name');
  if (el1) el1.textContent = now.toLocaleString('es-MX');
  if (el2) el2.textContent = 'Folio: ' + ticketId;
  if (el3) el3.textContent = 'Atendio: ' + (currentUser ? currentUser.name : 'Cajero');
  
  var infoTasa = getTasaCambio();
  
  var itemsHtml = '';
  currentCart.forEach(function(item) {
    var opts = [];
    if (item.options.size && item.options.size !== 'Chico') opts.push(item.options.size);
    if (item.options.milk) opts.push(item.options.milk);
    var optText = opts.length > 0 ? ' (' + opts.join(', ') + ')' : '';
    var itemSubtotal = item.unitPrice * item.qty;
    var precioTxt = '';
    if (infoTasa.activo && infoTasa.tasa > 0) {
      var usd = itemSubtotal / infoTasa.tasa;
      precioTxt = 'BsF ' + usd.toFixed(2) + ' (Bs. ' + itemSubtotal.toFixed(2) + ')';
    } else {
      precioTxt = 'BsF ' + itemSubtotal.toFixed(2);
    }
    itemsHtml += '<div class="rec-row"><span>' + item.qty + 'x ' + item.name + optText + '</span><span>' + precioTxt + '</span></div>';
  });
  var recItems = document.getElementById('rec-items-list');
  if (recItems) recItems.innerHTML = itemsHtml;
  
  if (infoTasa.activo && infoTasa.tasa > 0) {
    if (document.getElementById('rec-subtotal')) document.getElementById('rec-subtotal').innerHTML = 'BsF ' + (subtotal/infoTasa.tasa).toFixed(2) + ' (Bs. ' + subtotal.toFixed(2) + ')';
    if (document.getElementById('rec-tax')) document.getElementById('rec-tax').innerHTML = 'BsF ' + (tax/infoTasa.tasa).toFixed(2) + ' (Bs. ' + tax.toFixed(2) + ')';
    if (document.getElementById('rec-discount')) document.getElementById('rec-discount').innerHTML = '-$' + (discount/infoTasa.tasa).toFixed(2) + ' (Bs. ' + discount.toFixed(2) + ')';
    if (document.getElementById('rec-total')) document.getElementById('rec-total').innerHTML = 'BsF ' + (total/infoTasa.tasa).toFixed(2) + ' (Bs. ' + total.toFixed(2) + ')';
  } else {
    if (document.getElementById('rec-subtotal')) document.getElementById('rec-subtotal').textContent = 'BsF ' + subtotal.toFixed(2);
    if (document.getElementById('rec-tax')) document.getElementById('rec-tax').textContent = 'BsF ' + tax.toFixed(2);
    if (document.getElementById('rec-discount')) document.getElementById('rec-discount').textContent = '-$' + discount.toFixed(2);
    if (document.getElementById('rec-total')) document.getElementById('rec-total').textContent = 'BsF ' + total.toFixed(2);
  }
  
  var activeMethod = document.querySelector('.pay-method-btn.active');
  if (document.getElementById('rec-method')) document.getElementById('rec-method').textContent = activeMethod ? activeMethod.dataset.method : 'Efectivo';
};

// ✅ Sobrescribir imprimirTicketTermicoV2 (el que genera el PDF del ticket)
var _imprimirV2ConMoneda = window.imprimirTicketTermicoV2;
window.imprimirTicketTermicoV2 = function(items, datos) {
  var infoTasa = getTasaCambio();
  
  // Guardar datos de tasa para usarlos en el ticket
  datos.tasa = infoTasa.tasa;
  datos.modoDivisa = infoTasa.activo;
  
  if (_imprimirV2ConMoneda) {
    _imprimirV2ConMoneda(items, datos);
  }
};

console.log('OK - Ticket con doble moneda cargado');



/* ==========================================================================
   TICKET IMPRESO CON DOBLE MONEDA (Sobrescritura de imprimirTicketTermico)
   ========================================================================== */

window.imprimirTicketTermico = function() {
  var folio = document.getElementById('rec-ticket-id') ? document.getElementById('rec-ticket-id').textContent : '';
  var datetime = document.getElementById('rec-datetime') ? document.getElementById('rec-datetime').textContent : '';
  var cashier = document.getElementById('rec-cashier-name') ? document.getElementById('rec-cashier-name').textContent : '';
  
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Cafe Control';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var logoEmpresa = empresa.logo || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';
  
  var infoTasa = getTasaCambio();
  var mostrarUSD = infoTasa.activo && infoTasa.tasa > 0;
  
  var subtotal = 0;
  currentCart.forEach(function(i) { subtotal += i.unitPrice * i.qty; });
  var applyTaxEl = document.getElementById('apply-tax');
  var applyTax = applyTaxEl ? applyTaxEl.checked : false;
  var discountEl = document.getElementById('summary-discount');
  var discount = discountEl ? (parseFloat(discountEl.value) || 0) : 0;
    var tax = applyTax ? subtotal * 0.16 : 0;
  
  // ✅ NUEVO: Servicio 10%
  var applyServiceEl = document.getElementById('apply-service');
  var applyService = applyServiceEl ? applyServiceEl.checked : false;
  var servicio = applyService ? subtotal * 0.10 : 0;
  
  var total = Math.max(0, subtotal + tax + servicio - discount);
  
  var activeMethod = document.querySelector('.pay-method-btn.active');
  var method = activeMethod ? activeMethod.dataset.method : 'Efectivo';
  var given = 0, change = 0;
  if (method === 'Efectivo') {
    var givenEl = document.getElementById('cash-given');
    given = givenEl ? (parseFloat(givenEl.value) || 0) : 0;
    change = Math.max(0, given - total);
  }
  
  var ventana = window.open('', 'ImprimirTicket', 'width=400,height=650');
  if (!ventana) { alert('Permite ventanas emergentes'); return; }
  
  function formatoPrecio(bs) {
    if (mostrarUSD) {
      var usd = bs / infoTasa.tasa;
      return 'BsF ' + usd.toFixed(2) + ' <span style="font-size:9px; color:#666;">(Bs. ' + bs.toFixed(2) + ')</span>';
    }
    return 'BsF ' + bs.toFixed(2);
  }
  
  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket ' + folio + '</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}.ticket{width:76mm;padding:2mm;margin:0 auto;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:15px;margin:2px 0;}.header p{font-size:10px;margin:1px 0;}.header img{max-height:45px;max-width:100px;margin-bottom:4px;}.info{font-size:10px;margin:4px 0;}.info div{margin:1px 0;}.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}.items{font-size:11px;margin:4px 0;}.row{display:flex;justify-content:space-between;margin:1px 0;}.row-item{margin:3px 0;}.row-item .name{font-weight:bold;}.row-item .opts{font-size:9px;padding-left:8px;color:#333;}.totals{font-size:11px;margin-top:4px;}.totals .row{margin:2px 0;}.total-final{font-size:13px;font-weight:bold;border-top:1px solid #000;border-bottom:1px solid #000;padding:4px 0;margin:4px 0;}.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}.footer .big{font-size:12px;font-weight:bold;}.tasa-info{text-align:center;font-size:9px;color:#666;margin:2px 0;}</style>';
  h += '</head><body><div class="ticket">';
  
  h += '<div class="header">';
  if (logoEmpresa) h += '<img src="' + logoEmpresa + '">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';
  
  if (mostrarUSD) {
    h += '<div class="tasa-info">Tasa del dia: Bs. ' + infoTasa.tasa.toFixed(2) + ' por $1</div>';
  }
  
  h += '<div class="info">';
  h += '<div>' + folio + '</div>';
  h += '<div>' + datetime + '</div>';
  h += '<div>' + cashier + '</div>';
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  
  h += '<div class="items">';
  currentCart.forEach(function(item) {
    var itemSubtotal = item.unitPrice * item.qty;
    h += '<div class="row-item">';
    h += '<div class="row"><span class="name">' + item.qty + 'x ' + item.name + '</span><span>' + formatoPrecio(itemSubtotal) + '</span></div>';
    var optParts = [];
    if (item.options.size && item.options.size !== 'Chico') optParts.push('Tam: ' + item.options.size);
    if (item.options.milk) optParts.push('Leche: ' + item.options.milk);
    if (optParts.length > 0) h += '<div class="opts">' + optParts.join(' | ') + '</div>';
    h += '</div>';
  });
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  
  h += '<div class="totals">';
  h += '<div class="row"><span>Subtotal:</span><span>' + formatoPrecio(subtotal) + '</span></div>';
  if (applyTax) h += '<div class="row"><span>IVA (16%):</span><span>' + formatoPrecio(tax) + '</span></div>';
  if (discount > 0) h += '<div class="row"><span>Descuento:</span><span>-' + formatoPrecio(discount) + '</span></div>';
  h += '<div class="row total-final"><span>TOTAL:</span><span>' + formatoPrecio(total) + '</span></div>';
  h += '<div class="row"><span>Metodo:</span><span>' + method + '</span></div>';
  if (method === 'Efectivo') {
    h += '<div class="row"><span>Recibido:</span><span>' + formatoPrecio(given) + '</span></div>';
    h += '<div class="row"><span>Cambio:</span><span>' + formatoPrecio(change) + '</span></div>';
  }
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="footer"><p class="big">' + mensajeEmpresa + '</p><p>*** Conserve su ticket ***</p></div>';
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  
  ventana.document.write(h);
  ventana.document.close();
};

console.log('OK - Ticket impreso con doble moneda cargado');



/* ==========================================================================
   IMPRIMIR TICKET V2 CON DOBLE MONEDA (Sobrescritura de V2)
   ========================================================================== */

window.imprimirTicketTermicoV2 = function(items, datos) {
  if (!items || items.length === 0) {
    alert('No hay productos en el ticket');
    return;
  }
  
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Restaurante';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var logoEmpresa = empresa.logo || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';
  
  var infoTasa = getTasaCambio();
  var mostrarUSD = infoTasa.activo && infoTasa.tasa > 0;
  
  var ventana = window.open('', 'ImprimirTicket', 'width=400,height=650');
  if (!ventana) { alert('Permite ventanas emergentes'); return; }
  
  function formatoPrecio(bs) {
    if (mostrarUSD) {
      var usd = bs / infoTasa.tasa;
      return 'BsF ' + usd.toFixed(2) + ' <span style="font-size:9px; color:#666;">(Bs. ' + bs.toFixed(2) + ')</span>';
    }
    return 'BsF ' + bs.toFixed(2);
  }
  
  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket ' + datos.ticketId + '</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}.ticket{width:76mm;padding:2mm;margin:0 auto;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:15px;margin:2px 0;}.header p{font-size:10px;margin:1px 0;}.header img{max-height:45px;max-width:100px;margin-bottom:4px;}.tasa-info{text-align:center;font-size:9px;color:#666;margin:2px 0;}.info{font-size:10px;margin:4px 0;}.info div{margin:1px 0;}.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}.items{font-size:11px;margin:4px 0;}.row{display:flex;justify-content:space-between;margin:1px 0;}.row-item{margin:3px 0;}.row-item .name{font-weight:bold;}.row-item .opts{font-size:9px;padding-left:8px;color:#333;}.totals{font-size:11px;margin-top:4px;}.totals .row{margin:2px 0;}.total-final{font-size:13px;font-weight:bold;border-top:1px solid #000;border-bottom:1px solid #000;padding:4px 0;margin:4px 0;}.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}.footer .big{font-size:12px;font-weight:bold;}</style>';
  h += '</head><body><div class="ticket">';
  
  h += '<div class="header">';
  if (logoEmpresa) h += '<img src="' + logoEmpresa + '">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';
  
  if (mostrarUSD) {
    h += '<div class="tasa-info">Tasa del dia: Bs. ' + infoTasa.tasa.toFixed(2) + ' por $1</div>';
  }
  
  h += '<div class="info">';
  h += '<div>Folio: ' + datos.ticketId + '</div>';
  h += '<div>' + new Date().toLocaleString('es-MX') + '</div>';
  h += '<div>Atendio: ' + datos.cashier + '</div>';
  h += '<div>Cliente: ' + datos.customer + '</div>';
  if (datos.mesa) h += '<div>Mesa: ' + datos.mesa + '</div>';
  if (datos.mesero) h += '<div>Mesero: ' + datos.mesero + '</div>';
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  
  h += '<div class="items">';
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  
  h += '<div class="items">';
  items.forEach(function(item) {
    var itemSubtotal = item.unitPrice * item.qty;
    h += '<div class="row-item">';
    h += '<div class="row"><span class="name">' + item.qty + 'x ' + item.name + '</span><span>' + formatoPrecio(itemSubtotal) + '</span></div>';
    var optParts = [];
    var mods = (item.options && item.options.modificadores) || []; mods.forEach(function(m) { optParts.push(m.opcion); }); if (item.options && item.options.size && item.options.size !== 'Chico') optParts.push('Tam: ' + item.options.size);
    if (item.options && item.options.milk) optParts.push('Leche: ' + item.options.milk);
    if (optParts.length > 0) h += '<div class="opts">' + optParts.join(' | ') + '</div>';
    h += '</div>';
  });
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  
  h += '<div class="totals">';
  h += '<div class="row"><span>Subtotal:</span><span>' + formatoPrecio(datos.subtotal) + '</span></div>';
  if (datos.tax > 0) h += '<div class="row"><span>IVA (16%):</span><span>' + formatoPrecio(datos.tax) + '</span></div>';
  if (datos.discount > 0) h += '<div class="row"><span>Descuento:</span><span>-' + formatoPrecio(datos.discount) + '</span></div>';
  h += '<div class="row total-final"><span>TOTAL:</span><span>' + formatoPrecio(datos.total) + '</span></div>';
  h += '<div class="row"><span>Metodo:</span><span>' + datos.method + '</span></div>';
  if (datos.method === 'Efectivo') {
    h += '<div class="row"><span>Recibido:</span><span>' + formatoPrecio(datos.given) + '</span></div>';
    h += '<div class="row"><span>Cambio:</span><span>' + formatoPrecio(datos.change) + '</span></div>';
  }
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="footer"><p class="big">' + mensajeEmpresa + '</p><p>*** Conserve su ticket ***</p></div>';
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  
  ventana.document.write(h);
  ventana.document.close();
};

console.log('OK - imprimirTicketTermicoV2 con doble moneda cargado');



/* ==========================================================================
   TICKET SOLO EN BOLIVARES (Bs.)
   ========================================================================== */

window.imprimirTicketTermicoV2 = function(items, datos) {
  if (!items || items.length === 0) {
    alert('No hay productos en el ticket');
    return;
  }
  
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Restaurante';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var logoEmpresa = empresa.logo || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';
  
  var infoTasa = getTasaCambio();
  
  var ventana = window.open('', 'ImprimirTicket', 'width=400,height=650');
  if (!ventana) { alert('Permite ventanas emergentes'); return; }
  
  // ✅ FORMATEO: Solo Bolívares
  function formatoPrecio(bs) {
    return 'Bs. ' + parseFloat(bs).toFixed(2);
  }
  
  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket ' + datos.ticketId + '</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}.ticket{width:76mm;padding:2mm;margin:0 auto;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:15px;margin:2px 0;}.header p{font-size:10px;margin:1px 0;}.header img{max-height:45px;max-width:100px;margin-bottom:4px;}.tasa-info{text-align:center;font-size:9px;color:#666;margin:2px 0;}.info{font-size:10px;margin:4px 0;}.info div{margin:1px 0;}.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}.items{font-size:11px;margin:4px 0;}.row{display:flex;justify-content:space-between;margin:1px 0;}.row-item{margin:3px 0;}.row-item .name{font-weight:bold;}.row-item .opts{font-size:9px;padding-left:8px;color:#333;}.totals{font-size:11px;margin-top:4px;}.totals .row{margin:2px 0;}.total-final{font-size:13px;font-weight:bold;border-top:1px solid #000;border-bottom:1px solid #000;padding:4px 0;margin:4px 0;}.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}.footer .big{font-size:12px;font-weight:bold;}</style>';
  h += '</head><body><div class="ticket">';
  
  h += '<div class="header">';
  if (logoEmpresa) h += '<img src="' + logoEmpresa + '">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';
  
  // ✅ Info de tasa si está activa
  if (infoTasa.activo && infoTasa.tasa > 0) {
    h += '<div class="tasa-info">Tasa del dia: Bs. ' + infoTasa.tasa.toFixed(2) + ' por $1</div>';
  }
  
  h += '<div class="info">';
  h += '<div>Folio: ' + datos.ticketId + '</div>';
  h += '<div>' + new Date().toLocaleString('es-MX') + '</div>';
  h += '<div>Atendio: ' + datos.cashier + '</div>';
  h += '<div>Cliente: ' + datos.customer + '</div>';
  if (datos.mesa) h += '<div>Mesa: ' + datos.mesa + '</div>';
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  
  h += '<div class="items">';
  items.forEach(function(item) {
    var itemSubtotal = item.unitPrice * item.qty;
    h += '<div class="row-item">';
    h += '<div class="row"><span class="name">' + item.qty + 'x ' + item.name + '</span><span>' + formatoPrecio(itemSubtotal) + '</span></div>';
    var optParts = [];
    var mods = (item.options && item.options.modificadores) || []; mods.forEach(function(m) { optParts.push(m.opcion); }); if (item.options && item.options.size && item.options.size !== 'Chico') optParts.push('Tam: ' + item.options.size);
    if (item.options && item.options.milk) optParts.push('Leche: ' + item.options.milk);
    if (optParts.length > 0) h += '<div class="opts">' + optParts.join(' | ') + '</div>';
    h += '</div>';
  });
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  
  h += '<div class="totals">';
  h += '<div class="row"><span>Subtotal:</span><span>' + formatoPrecio(datos.subtotal) + '</span></div>';
  if (datos.tax > 0) h += '<div class="row"><span>IVA (16%):</span><span>' + formatoPrecio(datos.tax) + '</span></div>';
  if (datos.discount > 0) h += '<div class="row"><span>Descuento:</span><span>-' + formatoPrecio(datos.discount) + '</span></div>';
  h += '<div class="row total-final"><span>TOTAL:</span><span>' + formatoPrecio(datos.total) + '</span></div>';
  h += '<div class="row"><span>Metodo:</span><span>' + datos.method + '</span></div>';
  if (datos.method === 'Efectivo') {
    h += '<div class="row"><span>Recibido:</span><span>' + formatoPrecio(datos.given) + '</span></div>';
    h += '<div class="row"><span>Cambio:</span><span>' + formatoPrecio(datos.change) + '</span></div>';
  }
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="footer"><p class="big">' + mensajeEmpresa + '</p><p>*** Conserve su ticket ***</p></div>';
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  
  ventana.document.write(h);
  ventana.document.close();
};

// ✅ También actualizar el botón "Imprimir Ticket" del modal de cobro
window.imprimirTicketTermico = function() {
  var itemsActuales = JSON.parse(JSON.stringify(currentCart));
  var customerEl = document.getElementById('customer-name');
  var customer = customerEl ? (customerEl.value.trim() || 'Cliente General') : 'Cliente General';
  var ticketEl = document.getElementById('rec-ticket-id');
  var ticketId = ticketEl ? ticketEl.textContent.replace('Folio: ', '') : '#ORD-0000';
  var applyTaxEl = document.getElementById('apply-tax');
  var applyTax = applyTaxEl ? applyTaxEl.checked : false;
  var discountEl = document.getElementById('summary-discount');
  var discount = discountEl ? (parseFloat(discountEl.value) || 0) : 0;
  var subtotal = 0;
  itemsActuales.forEach(function(i) { subtotal += i.unitPrice * i.qty; });
  var tax = applyTax ? subtotal * 0.16 : 0;
  var total = Math.max(0, subtotal + tax - discount);
  var activeMethod = document.querySelector('.pay-method-btn.active');
  var method = activeMethod ? activeMethod.dataset.method : 'Efectivo';
  var givenEl = document.getElementById('cash-given');
  var given = givenEl ? (parseFloat(givenEl.value) || 0) : 0;
  var change = Math.max(0, given - total);
  
  var datos = {
    ticketId: ticketId,
    customer: customer,
    subtotal: subtotal,
    tax: tax,
    discount: discount,
    total: total,
    method: method,
    given: given,
    change: change,
    cashier: currentUser ? currentUser.name : 'Cajero',
    mesa: window.mesaActual ? window.mesaActual.nombre : null
  };
  
  imprimirTicketTermicoV2(itemsActuales, datos);
};

console.log('OK - Ticket SOLO en Bolivares (Bs.) cargado');




/* ==========================================================================
   SERVICIO 10% + COMANDAS (Cocina) - Restaurantes
   ========================================================================== */

var NEGOCIOS_CON_SERVICIO = ['restaurante', 'cafeteria', 'panaderia', 'pizzeria', 'heladeria'];

// ==========================================================================
// MOSTRAR/OCULTAR SEGÚN TIPO DE NEGOCIO
// ==========================================================================
function actualizarVisibilidadServicioYComanda() {
  var tipo = localStorage.getItem('CAFE_CONTROL_TIPO_NEGOCIO');
  var aplica = NEGOCIOS_CON_SERVICIO.indexOf(tipo) !== -1;
  
  // Checkbox de servicio
  var rowService = document.getElementById('row-service');
  if (rowService) {
    rowService.style.display = aplica ? '' : 'none';
  }
  
  // Botón de cocina
  var btnCocina = document.getElementById('btn-send-kitchen');
  if (btnCocina) {
    btnCocina.style.display = aplica ? 'inline-flex' : 'none';
  }
  
  console.log('Servicio y Comanda:', aplica ? 'ACTIVOS' : 'INACTIVOS', '- Tipo:', tipo);
}

// ==========================================================================
// SOBRESCRIBIR updateTicketTotals (IVA + Servicio + Doble Moneda)
// ==========================================================================
window.updateTicketTotals = function(subtotal) {
  var applyTaxEl = document.getElementById('apply-tax');
  var applyServiceEl = document.getElementById('apply-service');
  var discountEl = document.getElementById('summary-discount');
  
  var applyTax = applyTaxEl ? applyTaxEl.checked : false;
  var applyService = applyServiceEl ? applyServiceEl.checked : false;
  var discountVal = discountEl ? parseFloat(discountEl.value || 0) : 0;
  
  // ✅ NUEVO: Domicilio
  var orderTypeEl = document.querySelector('input[name="order-type"]:checked');
  var esDomicilio = orderTypeEl && orderTypeEl.value === 'Domicilio';
  var checkCobrarDom = document.getElementById('cobrar-domicilio');
  var inputPrecioDom = document.getElementById('precio-domicilio');
  var cobrarDomicilio = checkCobrarDom ? checkCobrarDom.checked : false;
  var precioDomicilio = 0;
  
  if (esDomicilio && cobrarDomicilio && inputPrecioDom) {
    precioDomicilio = parseFloat(inputPrecioDom.value) || 0;
  }
  
  var tax = applyTax ? subtotal * 0.16 : 0;
  var service = applyService ? subtotal * 0.10 : 0;
  var total = Math.max(0, subtotal + tax + service + precioDomicilio - discountVal);
  
  var infoTasa = getTasaCambio();
  var el1 = document.getElementById('summary-subtotal');
  var el2 = document.getElementById('summary-tax');
  var elService = document.getElementById('summary-service');
  var el3 = document.getElementById('summary-total');
  
  // ✅ NUEVO: Mostrar fila del domicilio
  var rowDomicilio = document.getElementById('summary-row-domicilio');
  var elDomicilio = document.getElementById('summary-domicilio');
  
  if (esDomicilio && precioDomicilio > 0) {
    // Crear fila si no existe
    if (!rowDomicilio) {
      var summaryContainer = el3 ? el3.closest('.ticket-summary') : null;
      if (summaryContainer) {
        var totalRow = el3 ? el3.closest('.summary-row') : null;
        if (totalRow) {
          var newRow = document.createElement('div');
          newRow.className = 'summary-row';
          newRow.id = 'summary-row-domicilio';
          newRow.innerHTML = '<span><i class="fa-solid fa-motorcycle"></i> Domicilio:</span><strong id="summary-domicilio">BsF 0.00</strong>';
          totalRow.parentNode.insertBefore(newRow, totalRow);
          rowDomicilio = newRow;
          elDomicilio = document.getElementById('summary-domicilio');
        }
      }
    } else {
      rowDomicilio.style.display = '';
    }
    
    // Actualizar valor
    if (elDomicilio) {
      if (infoTasa.activo && infoTasa.tasa > 0) {
        var domUSD = precioDomicilio / infoTasa.tasa;
        elDomicilio.innerHTML = 'BsF ' + domUSD.toFixed(2) + ' <small style="color:#9ca3af; font-weight:normal; font-size:0.8rem;">(Bs. ' + precioDomicilio.toFixed(2) + ')</small>';
      } else {
        elDomicilio.textContent = 'BsF ' + precioDomicilio.toFixed(2);
      }
    }
  } else {
    // Ocultar fila si no aplica
    if (rowDomicilio) {
      rowDomicilio.style.display = 'none';
    }
  }
  
  // Actualizar valores
  if (infoTasa.activo && infoTasa.tasa > 0) {
    var subtotalUSD = subtotal / infoTasa.tasa;
    var taxUSD = tax / infoTasa.tasa;
    var serviceUSD = service / infoTasa.tasa;
    var totalUSD = total / infoTasa.tasa;
    if (el1) el1.innerHTML = 'BsF ' + subtotalUSD.toFixed(2) + ' <small style="color:#9ca3af; font-weight:normal; font-size:0.8rem;">(Bs. ' + subtotal.toFixed(2) + ')</small>';
    if (el2) el2.innerHTML = 'BsF ' + taxUSD.toFixed(2) + ' <small style="color:#9ca3af; font-weight:normal; font-size:0.8rem;">(Bs. ' + tax.toFixed(2) + ')</small>';
    if (elService) elService.innerHTML = 'BsF ' + serviceUSD.toFixed(2) + ' <small style="color:#9ca3af; font-weight:normal; font-size:0.8rem;">(Bs. ' + service.toFixed(2) + ')</small>';
    if (el3) el3.innerHTML = 'BsF ' + totalUSD.toFixed(2) + ' <small style="color:#9ca3af; font-weight:normal; font-size:0.8rem;">(Bs. ' + total.toFixed(2) + ')</small>';
  } else {
    if (el1) el1.textContent = 'BsF ' + subtotal.toFixed(2);
    if (el2) el2.textContent = 'BsF ' + tax.toFixed(2);
    if (elService) elService.textContent = 'BsF ' + service.toFixed(2);
    if (el3) el3.textContent = 'BsF ' + total.toFixed(2);
  }
};
// ==========================================================================
// SOBRESCRIBIR renderReceiptPreview (con servicio)
// ==========================================================================
window.renderReceiptPreview = function(subtotal, tax, discount, total, service) {
  var applyServiceEl = document.getElementById('apply-service');
  var applyService = applyServiceEl ? applyServiceEl.checked : false;
  if (service === undefined) {
    service = applyService ? subtotal * 0.10 : 0;
  }
  
  var now = new Date();
  var ticketId = '#ORD-' + Math.floor(1000 + Math.random() * 9000);
  var el1 = document.getElementById('rec-datetime');
  var el2 = document.getElementById('rec-ticket-id');
  var el3 = document.getElementById('rec-cashier-name');
  if (el1) el1.textContent = now.toLocaleString('es-MX');
  if (el2) el2.textContent = 'Folio: ' + ticketId;
  if (el3) el3.textContent = 'Atendio: ' + (currentUser ? currentUser.name : 'Cajero');
  
  var infoTasa = getTasaCambio();
  var itemsHtml = '';
  currentCart.forEach(function(item) {
    var opts = [];
    if (item.options.size && item.options.size !== 'Chico') opts.push(item.options.size);
    if (item.options.milk) opts.push(item.options.milk);
    var optText = opts.length > 0 ? ' (' + opts.join(', ') + ')' : '';
    var itemSubtotal = item.unitPrice * item.qty;
    var precioTxt = '';
    if (infoTasa.activo && infoTasa.tasa > 0) {
      var usd = itemSubtotal / infoTasa.tasa;
      precioTxt = 'BsF ' + usd.toFixed(2) + ' (Bs. ' + itemSubtotal.toFixed(2) + ')';
    } else {
      precioTxt = 'BsF ' + itemSubtotal.toFixed(2);
    }
    itemsHtml += '<div class="rec-row"><span>' + item.qty + 'x ' + item.name + optText + '</span><span>' + precioTxt + '</span></div>';
  });
  var recItems = document.getElementById('rec-items-list');
  if (recItems) recItems.innerHTML = itemsHtml;
  
  if (infoTasa.activo && infoTasa.tasa > 0) {
    if (document.getElementById('rec-subtotal')) document.getElementById('rec-subtotal').innerHTML = 'BsF ' + (subtotal/infoTasa.tasa).toFixed(2) + ' (Bs. ' + subtotal.toFixed(2) + ')';
    if (document.getElementById('rec-tax')) document.getElementById('rec-tax').innerHTML = 'BsF ' + (tax/infoTasa.tasa).toFixed(2) + ' (Bs. ' + tax.toFixed(2) + ')';
    if (document.getElementById('rec-discount')) document.getElementById('rec-discount').innerHTML = '-$' + (discount/infoTasa.tasa).toFixed(2) + ' (Bs. ' + discount.toFixed(2) + ')';
    if (document.getElementById('rec-total')) document.getElementById('rec-total').innerHTML = 'BsF ' + (total/infoTasa.tasa).toFixed(2) + ' (Bs. ' + total.toFixed(2) + ')';
  } else {
    if (document.getElementById('rec-subtotal')) document.getElementById('rec-subtotal').textContent = 'BsF ' + subtotal.toFixed(2);
    if (document.getElementById('rec-tax')) document.getElementById('rec-tax').textContent = 'BsF ' + tax.toFixed(2);
    if (document.getElementById('rec-discount')) document.getElementById('rec-discount').textContent = '-$' + discount.toFixed(2);
    if (document.getElementById('rec-total')) document.getElementById('rec-total').textContent = 'BsF ' + total.toFixed(2);
  }
  
  var recRowService = document.getElementById('rec-row-service');
  var recService = document.getElementById('rec-service');
  if (applyService && service > 0) {
    if (recRowService) recRowService.style.display = 'flex';
    if (recService) {
      if (infoTasa.activo && infoTasa.tasa > 0) {
        recService.innerHTML = 'BsF ' + (service/infoTasa.tasa).toFixed(2) + ' (Bs. ' + service.toFixed(2) + ')';
      } else {
        recService.textContent = 'BsF ' + service.toFixed(2);
      }
    }
  } else {
    if (recRowService) recRowService.style.display = 'none';
  }
  
  var activeMethod = document.querySelector('.pay-method-btn.active');
  if (document.getElementById('rec-method')) document.getElementById('rec-method').textContent = activeMethod ? activeMethod.dataset.method : 'Efectivo';
};

// ==========================================================================
// SOBRESCRIBIR imprimirTicketTermicoV2 (con servicio y solo Bs.)
// ==========================================================================
window.imprimirTicketTermicoV2 = function(items, datos) {
  if (!items || items.length === 0) { alert('No hay productos'); return; }
  
  // ✅ FIX: Recuperar mesero de variables persistentes
  if (!datos.mesero && window._ultimoMesero) {
    datos.mesero = window._ultimoMesero;
  }
  if (!datos.mesa && window._ultimaMesa) {
    datos.mesa = window._ultimaMesa;
  }
  // Fallback: mesa actual (si aún vive)
  if (!datos.mesero && window.mesaActual && window.mesaActual.meseroNombre) {
    datos.mesero = window.mesaActual.meseroNombre;
  }
  if (!datos.mesa && window.mesaActual && window.mesaActual.nombre) {
    datos.mesa = window.mesaActual.nombre;
  }
  // Fallback final: historial
  if (!datos.mesero && appState.salesHistory && appState.salesHistory[0]) {
    datos.mesero = appState.salesHistory[0].mesero || null;
  }
  
  // ... resto del código original  
  var applyServiceEl = document.getElementById('apply-service');
  var applyService = applyServiceEl ? applyServiceEl.checked : false;
  if (datos.service === undefined) {
    datos.service = applyService ? datos.subtotal * 0.10 : 0;
  }
  datos.total = datos.subtotal + (datos.tax || 0) + (datos.service || 0) - (datos.discount || 0);
  
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Restaurante';
  var nitEmpresa = empresa.nit || '';
  var telEmpresa = empresa.telefono || '';
  var dirEmpresa = empresa.direccion || '';
  var logoEmpresa = empresa.logo || '';
  var mensajeEmpresa = empresa.mensaje || 'Gracias por su compra!';
  
  var infoTasa = getTasaCambio();
  
  var ventana = window.open('', 'ImprimirTicket', 'width=400,height=650');
  if (!ventana) { alert('Permite ventanas emergentes'); return; }
  
  function fp(bs) { return 'Bs. ' + parseFloat(bs).toFixed(2); }
  
  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket ' + datos.ticketId + '</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}.ticket{width:76mm;padding:2mm;margin:0 auto;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:15px;margin:2px 0;}.header p{font-size:10px;margin:1px 0;}.header img{max-height:45px;max-width:100px;margin-bottom:4px;}.tasa-info{text-align:center;font-size:9px;color:#666;margin:2px 0;}.info{font-size:10px;margin:4px 0;}.info div{margin:1px 0;}.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}.items{font-size:11px;margin:4px 0;}.row{display:flex;justify-content:space-between;margin:1px 0;}.row-item{margin:3px 0;}.row-item .name{font-weight:bold;}.row-item .opts{font-size:9px;padding-left:8px;color:#333;}.totals{font-size:11px;margin-top:4px;}.totals .row{margin:2px 0;}.total-final{font-size:13px;font-weight:bold;border-top:1px solid #000;border-bottom:1px solid #000;padding:4px 0;margin:4px 0;}.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}.footer .big{font-size:12px;font-weight:bold;}</style>';
  h += '</head><body><div class="ticket">';
  h += '<div class="header">';
  if (logoEmpresa) h += '<img src="' + logoEmpresa + '">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  if (telEmpresa) h += '<p>Tel: ' + telEmpresa + '</p>';
  if (dirEmpresa) h += '<p>' + dirEmpresa + '</p>';
  h += '</div>';
  
  if (infoTasa.activo && infoTasa.tasa > 0) {
    h += '<div class="tasa-info">Tasa del dia: Bs. ' + infoTasa.tasa.toFixed(2) + ' por $1</div>';
  }
  
  h += '<div class="info">';
  h += '<div>Folio: ' + datos.ticketId + '</div>';
  h += '<div>' + new Date().toLocaleString('es-MX') + '</div>';
  h += '<div>Atendio: ' + datos.cashier + '</div>';
  h += '<div>Cliente: ' + datos.customer + '</div>';
  if (datos.mesa) h += '<div>Mesa: ' + datos.mesa + '</div>';
  if (datos.mesero) h += '<div>Mesero: ' + datos.mesero + '</div>';
  if (datos.orderType === 'Domicilio' || datos.repartidorNombre) {
    h += '<div>Tipo: DOMICILIO</div>';
    if (datos.repartidorNombre) h += '<div>Repartidor: ' + datos.repartidorNombre + '</div>';
  }
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="items">';
  items.forEach(function(item) {
    var sub = item.unitPrice * item.qty;
    h += '<div class="row-item"><div class="row"><span class="name">' + item.qty + 'x ' + item.name + '</span><span>' + fp(sub) + '</span></div>';
    var optParts = [];
    var mods = (item.options && item.options.modificadores) || []; mods.forEach(function(m) { optParts.push(m.opcion); }); if (item.options && item.options.size && item.options.size !== 'Chico') optParts.push('Tam: ' + item.options.size);
    if (item.options && item.options.milk) optParts.push('Leche: ' + item.options.milk);
    if (optParts.length > 0) h += '<div class="opts">' + optParts.join(' | ') + '</div>';
    h += '</div>';
  });
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="totals">';
  h += '<div class="row"><span>Subtotal:</span><span>' + fp(datos.subtotal) + '</span></div>';
  if (datos.tax > 0) h += '<div class="row"><span>IVA (16%):</span><span>' + fp(datos.tax) + '</span></div>';
  if (datos.service > 0) h += '<div class="row"><span>Servicio (10%):</span><span>' + fp(datos.service) + '</span></div>';
  if (datos.domicilioPrecio > 0) h += '<div class="row"><span>Domicilio:</span><span>' + fp(datos.domicilioPrecio) + '</span></div>';
  if (datos.discount > 0) h += '<div class="row"><span>Descuento:</span><span>-' + fp(datos.discount) + '</span></div>';
  h += '<div class="row total-final"><span>TOTAL:</span><span>' + fp(datos.total) + '</span></div>';
  h += '<div class="row"><span>Metodo:</span><span>' + datos.method + '</span></div>';
  if (datos.method === 'Efectivo') {
    h += '<div class="row"><span>Recibido:</span><span>' + fp(datos.given) + '</span></div>';
    h += '<div class="row"><span>Cambio:</span><span>' + fp(datos.change) + '</span></div>';
  }
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="footer"><p class="big">' + mensajeEmpresa + '</p><p>*** Conserve su ticket ***</p></div>';
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  
  ventana.document.write(h);
  ventana.document.close();
};

// ==========================================================================
// SOBRESCRIBIR el botón Imprimir Ticket
// ==========================================================================
window.imprimirTicketTermico = function() {
  var itemsActuales = JSON.parse(JSON.stringify(currentCart));
  var customerEl = document.getElementById('customer-name');
  var customer = customerEl ? (customerEl.value.trim() || 'Cliente General') : 'Cliente General';
  var ticketEl = document.getElementById('rec-ticket-id');
  var ticketId = ticketEl ? ticketEl.textContent.replace('Folio: ', '') : '#ORD-0000';
  var applyTax = document.getElementById('apply-tax').checked;
  var applyServiceEl = document.getElementById('apply-service');
  var applyService = applyServiceEl ? applyServiceEl.checked : false;
  var discount = parseFloat(document.getElementById('summary-discount').value || 0);
  var subtotal = 0;
  itemsActuales.forEach(function(i) { subtotal += i.unitPrice * i.qty; });
  var tax = applyTax ? subtotal * 0.16 : 0;
  var service = applyService ? subtotal * 0.10 : 0;
  var total = Math.max(0, subtotal + tax + service - discount);
  var activeMethod = document.querySelector('.pay-method-btn.active');
  var method = activeMethod ? activeMethod.dataset.method : 'Efectivo';
  var givenEl = document.getElementById('cash-given');
  var given = givenEl ? (parseFloat(givenEl.value) || 0) : 0;
  var change = Math.max(0, given - total);
  
  var datos = {
    ticketId: ticketId, customer: customer, subtotal: subtotal, tax: tax,
    service: service, discount: discount, total: total, method: method,
    given: given, change: change,
    cashier: currentUser ? currentUser.name : 'Cajero',
    mesa: window.mesaActual ? window.mesaActual.nombre : null
  };
  
  imprimirTicketTermicoV2(itemsActuales, datos);
};

// ==========================================================================
// SOBRESCRIBIR el botón "Cobrar Ticket"
// ==========================================================================
setTimeout(function() {
  var btnOld = document.getElementById('btn-checkout');
  if (!btnOld) return;
  var btnNew = btnOld.cloneNode(true);
  btnOld.parentNode.replaceChild(btnNew, btnOld);
  
  btnNew.addEventListener('click', function() {
    if (currentCart.length === 0) return;
    var applyTax = document.getElementById('apply-tax').checked;
    var applyServiceEl = document.getElementById('apply-service');
    var applyService = applyServiceEl ? applyServiceEl.checked : false;
    var discount = parseFloat(document.getElementById('summary-discount').value || 0);
    var subtotal = 0;
    currentCart.forEach(function(i) { subtotal += i.unitPrice * i.qty; });
    var tax = applyTax ? subtotal * 0.16 : 0;
    var service = applyService ? subtotal * 0.10 : 0;
    var total = Math.max(0, subtotal + tax + service - discount);
    
    document.getElementById('checkout-total-amount').textContent = 'BsF ' + total.toFixed(2);
    document.getElementById('cash-given').value = '';
    document.getElementById('checkout-change-amount').textContent = '$0.00';
    
    renderReceiptPreview(subtotal, tax, discount, total, service);
    openModal('modal-checkout');
  });
}, 3000);

// ==========================================================================
// FUNCIÓN ENVIAR COMANDA A COCINA
// ==========================================================================
window.enviarComanda = function() {
  if (currentCart.length === 0) {
    alert('No hay productos en el pedido');
    return;
  }
  
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Restaurante';
  
  var mesa = window.mesaActual ? window.mesaActual.nombre : 'SIN MESA';
  var clienteEl = document.getElementById('customer-name');
  var cliente = clienteEl ? (clienteEl.value.trim() || '') : '';
  var orderTypeEl = document.querySelector('input[name="order-type"]:checked');
  var tipo = orderTypeEl ? orderTypeEl.value : 'Mesa';
  var mesero = (window.mesaActual && window.mesaActual.meseroNombre) 
  ? window.mesaActual.meseroNombre 
  : (currentUser ? currentUser.name : 'Cajero');
  
  var now = new Date();
  var hora = now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  var fecha = now.toLocaleDateString('es-MX');
  var comandaId = '#COM-' + Math.floor(1000 + Math.random() * 9000);
  
  var ventana = window.open('', 'Comanda', 'width=400,height=650');
  if (!ventana) { alert('Permite ventanas emergentes'); return; }
  
  var h = '';
  h += '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Comanda Cocina</title>';
  h += '<style>';
  h += '@page{size:80mm auto;margin:0;}';
  h += 'body{margin:0;padding:0;font-family:"Courier New",monospace;font-size:12px;background:#fff;color:#000;}';
  h += '.ticket{width:76mm;padding:3mm;margin:0 auto;}';
  h += '.titulo{text-align:center;background:#000;color:#fff;padding:6px;font-size:16px;font-weight:bold;margin-bottom:6px;}';
  h += '.header{text-align:center;border-bottom:2px solid #000;padding-bottom:4px;margin-bottom:6px;}';
  h += '.header h1{font-size:14px;margin:2px 0;}';
  h += '.header .comanda-id{font-size:11px;color:#333;}';
  h += '.info-box{background:#f0f0f0;padding:8px;margin:6px 0;border:1px solid #000;}';
  h += '.info-box .row{display:flex;justify-content:space-between;font-size:11px;margin:2px 0;}';
  h += '.info-box .row .label{font-weight:bold;}';
  h += '.divider{border-top:2px dashed #000;margin:6px 0;}';
  h += '.items{font-size:13px;margin:8px 0;}';
  h += '.item{margin:6px 0;padding:4px 0;border-bottom:1px dotted #999;}';
  h += '.item .cant{font-size:16px;font-weight:bold;background:#000;color:#fff;padding:2px 8px;margin-right:8px;}';
  h += '.item .nombre{font-size:14px;font-weight:bold;}';
  h += '.item .opts{font-size:10px;color:#333;padding-left:30px;font-style:italic;}';
  h += '.item .nota{font-size:10px;color:#c00;padding-left:30px;font-weight:bold;}';
  h += '.footer{text-align:center;font-size:11px;margin-top:10px;border-top:2px dashed #000;padding-top:6px;}';
  h += '.footer .total-items{font-size:14px;font-weight:bold;background:#000;color:#fff;padding:4px;}';
  h += '</style></head><body><div class="ticket">';
  
  h += '<div class="titulo">🍽️ COMANDA COCINA</div>';
  
  h += '<div class="header">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  h += '<div class="comanda-id">' + comandaId + '</div>';
  h += '</div>';
  
  h += '<div class="info-box">';
  h += '<div class="row"><span class="label">MESA:</span><span>' + mesa + '</span></div>';
  h += '<div class="row"><span class="label">Tipo:</span><span>' + tipo + '</span></div>';
  if (cliente) h += '<div class="row"><span class="label">Cliente:</span><span>' + cliente + '</span></div>';
  h += '<div class="row"><span class="label">Mesero:</span><span>' + mesero + '</span></div>';
  h += '<div class="row"><span class="label">Hora:</span><span>' + hora + '</span></div>';
  h += '<div class="row"><span class="label">Fecha:</span><span>' + fecha + '</span></div>';
  h += '</div>';
  
  h += '<div class="divider"></div>';
  
  h += '<div class="items">';
  currentCart.forEach(function(item) {
    h += '<div class="item">';
    h += '<span class="cant">' + item.qty + 'x</span>';
    h += '<span class="nombre">' + item.name.toUpperCase() + '</span>';
    
    var opts = [];
    if (item.options && item.options.size && item.options.size !== 'Chico') opts.push('Tamaño: ' + item.options.size);
    if (item.options && item.options.milk) opts.push('Leche: ' + item.options.milk);
    if (item.options && item.options.sugar && item.options.sugar !== 'Azucar Normal') opts.push(item.options.sugar);
    if (item.options && item.options.extras && item.options.extras.length > 0) opts.push('Extras: ' + item.options.extras.join(', '));
    
    if (opts.length > 0) {
      h += '<div class="opts">' + opts.join(' | ') + '</div>';
    }
    
    if (item.options && item.options.instructions) {
      h += '<div class="nota">⚠ ' + item.options.instructions + '</div>';
    }
    
    h += '</div>';
  });
  h += '</div>';
  
  
  var totalItems = currentCart.reduce(function(s, i) { return s + i.qty; }, 0);
  
  h += '<div class="divider"></div>';
  h += '<div class="footer">';
  h += '<p class="total-items">TOTAL: ' + totalItems + ' ITEMS</p>';
  h += '<p style="margin-top:6px;font-size:10px;">*** PREPARAR CON CUIDADO ***</p>';
  h += '</div>';
  
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  
  ventana.document.write(h);
  ventana.document.close();
    // ✅ NUEVO: Guardar en cola de comandas pendientes para agrupar
  if (!appState.comandasPendientes) appState.comandasPendientes = [];
  appState.comandasPendientes.push({
    id: comandaId,
    timestamp: new Date().toISOString(),  mesaId: window.mesaActual ? window.mesaActual.id : null,
    mesaNombre: mesa,
    meseroId: window.mesaActual ? window.mesaActual.meseroId : null,
    meseroNombre: mesero,
    items: JSON.parse(JSON.stringify(currentCart)),
    totalItems: currentCart.reduce(function(s, i) { return s + i.qty; }, 0),
    estado: 'pendiente' // pendiente | agrupada
  });
  saveData();
  console.log('📋 Comanda guardada en cola. Total pendientes:', appState.comandasPendientes.length);
  console.log('Comanda enviada a cocina:', comandaId);
};

// ==========================================================================
// INICIALIZAR
// ==========================================================================
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    actualizarVisibilidadServicioYComanda();
    
    // Checkbox de servicio
    var checkService = document.getElementById('apply-service');
    if (checkService && !checkService.dataset.init) {
      checkService.dataset.init = '1';
      checkService.addEventListener('change', function() {
        if (typeof renderCart === 'function') renderCart();
      });
    }
    
    // Botón de cocina
    var btnCocina = document.getElementById('btn-send-kitchen');
    if (btnCocina && !btnCocina.dataset.init) {
      btnCocina.dataset.init = '1';
      btnCocina.addEventListener('click', enviarComanda);
    }
    
    // Actualizar al cambiar de pestaña
    var posBtn = document.querySelector('.nav-btn[data-tab="pos"]');
    if (posBtn) {
      posBtn.addEventListener('click', function() {
        setTimeout(actualizarVisibilidadServicioYComanda, 200);
      });
    }
    
           // ============================================================
    // ✅ PARCHE: NO sobreescribir abrirMesa - solo hook
    // ============================================================
    // Solo interceptar el clic en el botón "Cocina"
    // NO tocar abrirMesa (deja que el modal del mesero funcione)
    
    console.log('✅ Parche de Comandas: respetando abrirMesa original');
    
  }, 3500);
});

console.log('OK - Modulo de Servicio 10% + Comandas cargado');

/* ==========================================================================
   PARCHE GLOBAL - CAMBIO DE MONEDA $ → BsF
   Agregar AL FINAL de app.js
   ========================================================================== */

// Configuración global de moneda
window.MONEDA = 'BsF';

// Función helper de formato
function fmtPrecio(valor) {
  return window.MONEDA + ' ' + Number(valor || 0).toFixed(2);
}

// ---------- 1. TABLA DE BASE DE DATOS ----------
var _renderDBProductsTableOrig = window.renderDBProductsTable;
window.renderDBProductsTable = function() {
  if (_renderDBProductsTableOrig) _renderDBProductsTableOrig();
  var tbody = document.getElementById('db-products-table');
  if (!tbody) return;
  // Recorrer cada fila y cambiar los $ de precio/costo
  tbody.querySelectorAll('tr').forEach(function(tr) {
    tr.querySelectorAll('strong').forEach(function(el) {
      if (el.textContent.indexOf('BsF ') === 0) {
        el.textContent = el.textContent.replace('BsF ', 'BsF ');
      }
    });
    tr.querySelectorAll('td').forEach(function(td) {
      if (td.textContent.trim().indexOf('BsF ') === 0 && td.querySelectorAll('*').length === 0) {
        td.textContent = td.textContent.replace('BsF ', 'BsF ');
      }
    });
  });
};

// ---------- 2. INVENTARIO ----------
var _renderInventoryTableOrig = window.renderInventoryTable;
window.renderInventoryTable = function() {
  if (_renderInventoryTableOrig) _renderInventoryTableOrig();
  var tbody = document.getElementById('inventory-table-body');
  if (!tbody) return;
  tbody.querySelectorAll('td').forEach(function(td) {
    if (td.textContent.trim().indexOf('BsF ') === 0) {
      td.textContent = td.textContent.replace('BsF ', 'BsF ');
    }
  });
};

// ---------- 3. HISTORIAL DE VENTAS ----------
var _renderSalesHistoryOrig = window.renderSalesHistory;
window.renderSalesHistory = function() {
  if (_renderSalesHistoryOrig) _renderSalesHistoryOrig();
  var tbody = document.getElementById('sales-history-table');
  if (!tbody) return;
  tbody.querySelectorAll('strong').forEach(function(el) {
    if (el.textContent.indexOf('BsF ') === 0) {
      el.textContent = el.textContent.replace('BsF ', 'BsF ');
    }
  });
};

// ---------- 4. MÉTRICAS ----------
var _updateStatsAndMetricsOrig = window.updateStatsAndMetrics;
window.updateStatsAndMetrics = function() {
  if (_updateStatsAndMetricsOrig) _updateStatsAndMetricsOrig();
  ['metric-total-sales', 'metric-avg-ticket'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el && el.textContent.indexOf('BsF ') === 0) {
      el.textContent = el.textContent.replace('BsF ', 'BsF ');
    }
  });
};

// ---------- 5. MESAS - STATS ----------
var _actualizarStatsMesasOrig = window.actualizarStatsMesas;
window.actualizarStatsMesas = function() {
  if (_actualizarStatsMesasOrig) _actualizarStatsMesasOrig();
  var el = document.getElementById('mesas-por-pagar');
  if (el && el.textContent.indexOf('BsF ') === 0) {
    el.textContent = el.textContent.replace('BsF ', 'BsF ');
  }
};

// ---------- 6. MESAS - CADA TARJETA ----------
var _renderMesaCardOrig = window.renderMesaCard;
window.renderMesaCard = function(mesa) {
  var html = _renderMesaCardOrig ? _renderMesaCardOrig(mesa) : '';
  return html.replace(/\$([\d,]+\.\d{2})/g, 'BsF $1');
};

// ---------- 7. CAJA - UI ----------
var _actualizarUICajaOrig = window.actualizarUICaja;
window.actualizarUICaja = function() {
  if (_actualizarUICajaOrig) _actualizarUICajaOrig();
  var container = document.getElementById('caja-estado-container');
  if (container) {
    container.querySelectorAll('.caja-metrica-valor, .caja-desglose-item strong').forEach(function(el) {
      if (el.textContent.indexOf('BsF ') === 0) {
        el.textContent = el.textContent.replace('BsF ', 'BsF ');
      }
    });
  }
};

// ---------- 8. IMPRESIÓN DE TICKETS ----------
// Los tickets se generan con string templates, así que reemplazamos
// el texto generado antes de escribirlo a la ventana.
// Envolvemos las funciones de impresión para transformar el HTML.

function _replaceMonedaEnHTML(html) {
  // Reemplaza $XX.XX por BsF XX.XX solo en contextos de precios
  return html
    .replace(/<span>\$([\d,]+\.\d{2})<\/span>/g, '<span>BsF $1</span>')
    .replace(/<span class="name">([^<]*)<\/span><span>\$([\d,]+\.\d{2})<\/span>/g, '<span class="name">$1</span><span>BsF $2</span>')
    .replace(/Subtotal:<\/span><span>\$([\d,]+\.\d{2})/g, 'Subtotal:</span><span>BsF $1')
    .replace(/TOTAL:<\/span><span>\$([\d,]+\.\d{2})/g, 'TOTAL:</span><span>BsF $1')
    .replace(/IVA[^<]*<\/span><span>\$([\d,]+\.\d{2})/g, function(m) { return m.replace('BsF ', 'BsF '); })
    .replace(/Descuento:<\/span><span>-\$([\d,]+\.\d{2})/g, 'Descuento:</span><span>-BsF $1')
    .replace(/Recibido:<\/span><span>\$([\d,]+\.\d{2})/g, 'Recibido:</span><span>BsF $1')
    .replace(/Cambio:<\/span><span>\$([\d,]+\.\d{2})/g, 'Cambio:</span><span>BsF $1');
}



// ============================================================
// ✅ SISTEMA DE MESEROS EN MESAS
// ============================================================

// Función que abre el modal para asignar mesero
window.abrirModalAsignarMesero = function(mesa) {
  document.getElementById('mesero-mesa-id').value = mesa.id;
  document.getElementById('mesero-mesa-nombre').textContent = mesa.nombre;
  
  var select = document.getElementById('mesero-select-mesa');
  var meseros = (appState.meseros || []).filter(function(m) { return m.activo !== false; });
  
  var html = '<option value="">Seleccionar mesero...</option>';
  meseros.forEach(function(m) {
    var turnosNombres = '';
    if (m.turnos && m.turnos.length > 0) {
      var nombres = [];
      m.turnos.forEach(function(tid) {
        var turno = null;
        for (var j = 0; j < (appState.turnos || []).length; j++) {
          if (appState.turnos[j].id === tid) { turno = appState.turnos[j]; break; }
        }
        if (turno) nombres.push((turno.emoji || '') + ' ' + turno.nombre);
      });
      if (nombres.length > 0) turnosNombres = ' — ' + nombres.join(', ');
    }
    html += '<option value="' + m.id + '">' + m.nombre + ' ' + m.apellido + turnosNombres + '</option>';
  });
  
  if (meseros.length === 0) {
    html = '<option value="">⚠️ No hay meseros activos. Andá a Configuración → Meseros</option>';
  }
  
  select.innerHTML = html;
  
  openModal('modal-asignar-mesero');
  
  console.log('✅ Modal de asignar mesero abierto para:', mesa.nombre);
};

// Función que confirma la asignación
window.confirmarAsignarMesero = function() {
  var mesaId = document.getElementById('mesero-mesa-id').value;
  var meseroId = document.getElementById('mesero-select-mesa').value;
  
  if (!meseroId) {
    alert('Seleccioná un mesero');
    return;
  }
  
  var mesa = null;
  for (var i = 0; i < appState.mesas.length; i++) {
    if (appState.mesas[i].id === mesaId) {
      mesa = appState.mesas[i];
      break;
    }
  }
  
  if (!mesa) return;
  
  var mesero = null;
  for (var j = 0; j < (appState.meseros || []).length; j++) {
    if (appState.meseros[j].id === meseroId) {
      mesero = appState.meseros[j];
      break;
    }
  }
  
  if (!mesero) {
    alert('Mesero no encontrado');
    return;
  }
  
  // Guardar mesero en la mesa
  mesa.meseroId = mesero.id;
  mesa.meseroNombre = mesero.nombre + ' ' + mesero.apellido;
  mesa.estado = 'ocupada';
  mesa.fechaApertura = new Date().toISOString();
  
  if (typeof saveData === 'function') saveData();
  
  cerrarModal('modal-asignar-mesero');
  
  if (typeof actualizarVistaMesas === 'function') actualizarVistaMesas();
  
  console.log('✅ Mesero asignado:', mesero.nombre, mesero.apellido, '→', mesa.nombre);
  
  // Si existe la función continuarAbriendoMesa, usarla
  if (typeof window.continuarAbriendoMesa === 'function') {
    setTimeout(function() {
      window.continuarAbriendoMesa(mesa);
    }, 300);
  }
};

// Función que continúa abriendo la mesa después de asignar el mesero
window.continuarAbriendoMesa = function(mesa) {
  console.log('▶️ continuarAbriendoMesa:', mesa.nombre, '| Mesero:', mesa.meseroNombre);
  
  // Guardar en variable global
  window.mesaActual = mesa;
  
  // ✅ GUARDAR EN VARIABLES PERSISTENTES (para el ticket)
  window._ultimoMesero = mesa.meseroNombre || null;
  window._ultimaMesa = mesa.nombre || null;
  
  // Ir al POS
  document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
  document.querySelectorAll('.tab-pane').forEach(function(p) { p.classList.remove('active'); });
  
  var posBtn = document.querySelector('.nav-btn[data-tab="pos"]');
  var posPane = document.getElementById('tab-pos');
  if (posBtn) posBtn.classList.add('active');
  if (posPane) posPane.classList.add('active');
  
  // Cargar la orden de la mesa en el carrito
  if (mesa.orden && mesa.orden.length > 0) {
    currentCart = JSON.parse(JSON.stringify(mesa.orden));
  } else {
    currentCart = [];
  }
  
  // Mostrar banner de mesa actual
  if (typeof window.mostrarBannerMesa === 'function') {
    window.mostrarBannerMesa(mesa);
  }
  
  // Renderizar carrito
  if (typeof window.renderCart === 'function') {
    window.renderCart();
  }
  
  console.log('✅ Mesa abierta y POS activado');
};
// Función que muestra el banner de la mesa actual en el POS
window.mostrarBannerMesa = function(mesa) {
  // Quitar banner anterior
  var anterior = document.getElementById('mesa-banner');
  if (anterior) anterior.remove();
  
  var banner = document.createElement('div');
  banner.id = 'mesa-banner';
  banner.style.cssText = 'background:linear-gradient(90deg,#ef4444,#dc2626); color:#fff; padding:10px 20px; display:flex; align-items:center; justify-content:space-between; margin-bottom:15px; border-radius:10px; font-weight:600; box-shadow:0 4px 15px rgba(239,68,68,0.3);';
  
  var infoMesero = mesa.meseroNombre 
    ? '<small style="opacity:0.9;">👤 ' + mesa.meseroNombre + '</small>'
    : '<small style="opacity:0.9;">⚠️ Sin mesero asignado</small>';
  
  banner.innerHTML = 
    '<div style="display:flex; align-items:center; gap:10px;">' +
      '<i class="fa-solid fa-chair" style="font-size:1.3rem;"></i>' +
      '<div>' +
        '<div style="font-size:1.05rem;">' + mesa.nombre + '</div>' +
        infoMesero +
      '</div>' +
    '</div>' +
    '<button onclick="cerrarMesaActual()" style="background:rgba(255,255,255,0.2); border:none; color:#fff; padding:8px 15px; border-radius:8px; cursor:pointer; font-weight:600;">' +
      '<i class="fa-solid fa-times"></i> Cerrar Mesa' +
    '</button>';
  
  var posCatalog = document.querySelector('.pos-catalog');
  if (posCatalog) {
    posCatalog.insertBefore(banner, posCatalog.firstChild);
  }
  
  console.log('✅ Banner mostrado para:', mesa.nombre);
};

console.log('✅ Función continuarAbriendoMesa cargada');

/* ==========================================================================
   MODULO B: HISTORIAL DE MESAS POR MESERO
   ========================================================================== */

window.verHistorialMesero = function(meseroId) {
  var ventas = obtenerVentasDelRango().filter(function(v) {
    return v.meseroId === meseroId;
  });
  
  if (ventas.length === 0) {
    alert('Este mesero no tiene ventas en el período seleccionado');
    return;
  }
  
  ventas.sort(function(a, b) {
    return new Date(b.fechaISO || b.date) - new Date(a.fechaISO || a.date);
  });
  
  var meseroNombre = ventas[0].meseroNombre || 'Mesero';
  var totalVentas = 0;
  var totalServicio = 0;
  ventas.forEach(function(v) {
    totalVentas += parseFloat(v.total) || 0;
    totalServicio += parseFloat(v.servicioMonto) || 0;
  });
  
  var html = '<div class="modal-backdrop active" id="modal-historial-mesero" style="z-index:999999;">';
  html += '<div class="modal-box" style="max-width:900px; max-height:85vh; display:flex; flex-direction:column;">';
  html += '<div class="modal-header">';
  html += '<h3><i class="fa-solid fa-list"></i> Historial de ' + meseroNombre + '</h3>';
  html += '<button class="modal-close" onclick="cerrarHistorialMesero()">&times;</button>';
  html += '</div>';
  
  html += '<div class="modal-body" style="overflow-y:auto; flex:1;">';
  
  html += '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:10px; margin-bottom:20px;">';
  html += '<div style="background:rgba(59,130,246,0.1); border:1px solid rgba(59,130,246,0.3); border-radius:10px; padding:12px; text-align:center;">';
  html += '<div style="font-size:0.75rem; color:#9ca3af; text-transform:uppercase;">Mesas</div>';
  html += '<div style="font-size:1.5rem; font-weight:bold; color:#3b82f6;">' + ventas.length + '</div>';
  html += '</div>';
  html += '<div style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3); border-radius:10px; padding:12px; text-align:center;">';
  html += '<div style="font-size:0.75rem; color:#9ca3af; text-transform:uppercase;">Ventas</div>';
  html += '<div style="font-size:1.5rem; font-weight:bold; color:#10b981;">BsF ' + totalVentas.toFixed(2) + '</div>';
  html += '</div>';
  html += '<div style="background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.3); border-radius:10px; padding:12px; text-align:center;">';
  html += '<div style="font-size:0.75rem; color:#9ca3af; text-transform:uppercase;">Servicio</div>';
  html += '<div style="font-size:1.5rem; font-weight:bold; color:#f59e0b;">BsF ' + totalServicio.toFixed(2) + '</div>';
  html += '</div>';
  html += '</div>';
  
  html += '<table style="width:100%; border-collapse:collapse; font-size:0.9rem;">';
  html += '<thead><tr style="background:rgba(245,158,11,0.15);">';
  html += '<th style="padding:10px; text-align:left;">Folio</th>';
  html += '<th style="padding:10px; text-align:left;">Mesa</th>';
  html += '<th style="padding:10px; text-align:left;">Fecha</th>';
  html += '<th style="padding:10px; text-align:center;">Items</th>';
  html += '<th style="padding:10px; text-align:right;">Total</th>';
  html += '<th style="padding:10px; text-align:right;">Servicio</th>';
  html += '<th style="padding:10px; text-align:center;">Acción</th>';
  html += '</tr></thead><tbody>';
  
  ventas.forEach(function(v) {
    var fecha = new Date(v.fechaISO || v.date);
    var fechaStr = isNaN(fecha.getTime()) ? v.date : fecha.toLocaleString('es-MX', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    
    html += '<tr style="border-bottom:1px solid rgba(255,255,255,0.08);">';
    html += '<td style="padding:10px;"><strong>' + v.ticketId + '</strong></td>';
    html += '<td style="padding:10px;">' + (v.mesaNombre || '-') + '</td>';
    html += '<td style="padding:10px; color:#9ca3af; font-size:0.85rem;">' + fechaStr + '</td>';
    html += '<td style="padding:10px; text-align:center;">' + (v.itemsCount || 0) + '</td>';
    html += '<td style="padding:10px; text-align:right; color:#10b981; font-weight:bold;">BsF ' + parseFloat(v.total || 0).toFixed(2) + '</td>';
    html += '<td style="padding:10px; text-align:right; color:#f59e0b;">BsF ' + parseFloat(v.servicioMonto || 0).toFixed(2) + '</td>';
    html += '<td style="padding:10px; text-align:center;">';
    html += '<button onclick="verDetalleVentaMesero(\'' + v.ticketId + '\')" style="padding:5px 10px; background:rgba(59,130,246,0.2); border:1px solid #3b82f6; color:#3b82f6; border-radius:6px; cursor:pointer; font-size:0.75rem;"><i class="fa-solid fa-eye"></i></button>';
    html += '</td>';
    html += '</tr>';
  });
  
  html += '</tbody></table>';
  html += '</div>';
  
  html += '<div class="modal-footer" style="padding:15px; border-top:1px solid rgba(255,255,255,0.08); display:flex; justify-content:space-between; gap:10px;">';
  html += '<div style="color:#f59e0b; font-weight:bold;">Total: BsF ' + totalVentas.toFixed(2) + '</div>';
  html += '<div style="display:flex; gap:10px;">';
  html += '<button class="btn btn-secondary" onclick="exportarHistorialMesero(\'' + meseroId + '\')"><i class="fa-solid fa-file-csv"></i> Exportar CSV</button>';
  html += '<button class="btn btn-secondary" onclick="cerrarHistorialMesero()">Cerrar</button>';
  html += '</div>';
  html += '</div>';
  
  html += '</div></div>';
  
  var div = document.createElement('div');
  div.innerHTML = html;
  document.body.appendChild(div.firstChild);
};

window.cerrarHistorialMesero = function() {
  var m = document.getElementById('modal-historial-mesero');
  if (m) m.remove();
};

window.verDetalleVentaMesero = function(ticketId) {
  var venta = null;
  for (var i = 0; i < appState.salesHistory.length; i++) {
    if (appState.salesHistory[i].ticketId === ticketId) {
      venta = appState.salesHistory[i];
      break;
    }
  }
  if (!venta) { alert('Venta no encontrada'); return; }
  
  var html = '<div class="modal-backdrop active" id="modal-detalle-venta" style="z-index:1000000;">';
  html += '<div class="modal-box" style="max-width:500px;">';
  html += '<div class="modal-header">';
  html += '<h3><i class="fa-solid fa-receipt"></i> Detalle ' + venta.ticketId + '</h3>';
  html += '<button class="modal-close" onclick="document.getElementById(\'modal-detalle-venta\').remove()">&times;</button>';
  html += '</div>';
  html += '<div class="modal-body">';
  html += '<div style="margin-bottom:15px; padding:12px; background:rgba(0,0,0,0.3); border-radius:10px;">';
  html += '<div style="display:flex; justify-content:space-between; margin-bottom:5px;"><span style="color:#9ca3af;">Mesa:</span><strong>' + (venta.mesaNombre || '-') + '</strong></div>';
  html += '<div style="display:flex; justify-content:space-between; margin-bottom:5px;"><span style="color:#9ca3af;">Mesero:</span><strong>' + (venta.meseroNombre || '-') + '</strong></div>';
  html += '<div style="display:flex; justify-content:space-between; margin-bottom:5px;"><span style="color:#9ca3af;">Fecha:</span><span>' + venta.date + '</span></div>';
  html += '<div style="display:flex; justify-content:space-between;"><span style="color:#9ca3af;">Método:</span><span>' + venta.method + '</span></div>';
  html += '</div>';
  
  html += '<h4 style="color:#f59e0b; margin-bottom:10px;"><i class="fa-solid fa-list"></i> Productos</h4>';
  html += '<table style="width:100%; border-collapse:collapse; font-size:0.85rem;">';
  if (venta.items && venta.items.length > 0) {
    venta.items.forEach(function(item) {
      html += '<tr style="border-bottom:1px solid rgba(255,255,255,0.05);">';
      html += '<td style="padding:8px;">' + item.qty + 'x ' + item.name + '</td>';
      html += '<td style="padding:8px; text-align:right; color:#10b981;">BsF ' + ((item.unitPrice * item.qty).toFixed(2)) + '</td>';
      html += '</tr>';
    });
  }
  html += '</table>';
  
  html += '<div style="margin-top:15px; padding-top:15px; border-top:2px solid rgba(245,158,11,0.3);">';
  html += '<div style="display:flex; justify-content:space-between; margin-bottom:6px;"><span>Subtotal:</span><span>BsF ' + parseFloat(venta.subtotal || 0).toFixed(2) + '</span></div>';
  if (venta.tax > 0) html += '<div style="display:flex; justify-content:space-between; margin-bottom:6px;"><span>IVA:</span><span>BsF ' + parseFloat(venta.tax).toFixed(2) + '</span></div>';
  if (venta.servicioMonto > 0) html += '<div style="display:flex; justify-content:space-between; margin-bottom:6px; color:#f59e0b;"><span>Servicio:</span><span>BsF ' + parseFloat(venta.servicioMonto).toFixed(2) + '</span></div>';
  html += '<div style="display:flex; justify-content:space-between; font-size:1.2rem; font-weight:bold; color:#10b981; margin-top:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.1);"><span>TOTAL:</span><span>BsF ' + parseFloat(venta.total).toFixed(2) + '</span></div>';
  html += '</div>';
  
  html += '</div></div></div>';
  
  var div = document.createElement('div');
  div.innerHTML = html;
  document.body.appendChild(div.firstChild);
};
window.verServicioMesero = function(meseroId) {
  // Obtener todas las ventas del mesero en el período actual
  var ventas = obtenerVentasDelRango().filter(function(v) {
    return v.meseroId === meseroId && parseFloat(v.servicioMonto) > 0;
  });
  
  // Info del mesero
  var meseroNombre = 'Mesero';
  if (appState.meseros) {
    for (var i = 0; i < appState.meseros.length; i++) {
      if (appState.meseros[i].id === meseroId) {
        meseroNombre = appState.meseros[i].nombre + ' ' + appState.meseros[i].apellido;
        break;
      }
    }
  }
  
  // Info del período
  var rangoTxt = '';
  if (window.meserosFiltroRango === 'hoy') rangoTxt = 'Hoy (' + new Date().toLocaleDateString('es-MX') + ')';
  else if (window.meserosFiltroRango === 'semana') rangoTxt = 'Esta Semana';
  else if (window.meserosFiltroRango === 'mes') rangoTxt = 'Este Mes';
  else if (window.meserosFiltroRango === 'personalizado') {
    rangoTxt = 'Del ' + (window.meserosFechaDesde ? window.meserosFechaDesde.toLocaleDateString('es-MX') : '') + ' al ' + (window.meserosFechaHasta ? window.meserosFechaHasta.toLocaleDateString('es-MX') : '');
  }
  
  // Si no hay servicio generado
  if (ventas.length === 0) {
    var htmlVacio = '<div class="modal-backdrop active" id="modal-servicio-mesero" style="z-index:999999;">';
    htmlVacio += '<div class="modal-box" style="max-width:500px;">';
    htmlVacio += '<div class="modal-header">';
    htmlVacio += '<h3><i class="fa-solid fa-money-bill-wave"></i> Servicio de ' + meseroNombre + '</h3>';
    htmlVacio += '<button class="modal-close" onclick="cerrarServicioMesero()">&times;</button>';
    htmlVacio += '</div>';
    htmlVacio += '<div class="modal-body" style="text-align:center; padding:40px 20px;">';
    htmlVacio += '<i class="fa-solid fa-circle-info" style="font-size:3rem; color:#9ca3af; margin-bottom:15px;"></i>';
    htmlVacio += '<h3 style="color:#e5e7eb;">Sin servicio generado</h3>';
    htmlVacio += '<p style="color:#9ca3af;">' + meseroNombre + ' no tiene ventas con servicio 10% en este período.</p>';
    htmlVacio += '<p style="color:#9ca3af; font-size:0.85rem; margin-top:8px;">Período: ' + rangoTxt + '</p>';
    htmlVacio += '</div>';
    htmlVacio += '<div class="modal-footer" style="padding:15px; text-align:right;">';
    htmlVacio += '<button class="btn btn-secondary" onclick="cerrarServicioMesero()">Cerrar</button>';
    htmlVacio += '</div></div></div>';
    
    var divV = document.createElement('div');
    divV.innerHTML = htmlVacio;
    document.body.appendChild(divV.firstChild);
    return;
  }
  
  // Calcular totales
  var totalServicio = 0;
  ventas.forEach(function(v) {
    totalServicio += parseFloat(v.servicioMonto) || 0;
  });
  var promedio = ventas.length > 0 ? (totalServicio / ventas.length) : 0;
  
  // Ordenar ventas por fecha descendente
  ventas.sort(function(a, b) {
    return new Date(b.fechaISO || b.date) - new Date(a.fechaISO || a.date);
  });
  
  // Construir HTML
  var html = '<div class="modal-backdrop active" id="modal-servicio-mesero" style="z-index:999999;">';
  html += '<div class="modal-box" style="max-width:550px;">';
  html += '<div class="modal-header">';
  html += '<h3><i class="fa-solid fa-money-bill-wave"></i> Servicio de ' + meseroNombre + '</h3>';
  html += '<button class="modal-close" onclick="cerrarServicioMesero()">&times;</button>';
  html += '</div>';
  
  html += '<div class="modal-body">';
  
  // Info período
  html += '<div style="background:rgba(59,130,246,0.1); border:1px solid rgba(59,130,246,0.3); border-radius:10px; padding:10px 15px; margin-bottom:15px; text-align:center; font-size:0.85rem; color:#93c5fd;">';
  html += '<i class="fa-solid fa-calendar"></i> ' + rangoTxt;
  html += '</div>';
  
  // Resumen grande
  html += '<div style="background:linear-gradient(135deg, rgba(16,185,129,0.15), rgba(16,185,129,0.05)); border:2px solid #10b981; border-radius:14px; padding:20px; text-align:center; margin-bottom:20px;">';
  html += '<div style="color:#9ca3af; font-size:0.8rem; text-transform:uppercase; letter-spacing:1px;">Servicio a pagar</div>';
  html += '<div style="color:#10b981; font-size:2.5rem; font-weight:bold; margin:8px 0;">BsF ' + totalServicio.toFixed(2) + '</div>';
  html += '<div style="color:#9ca3af; font-size:0.8rem;">' + ventas.length + ' mesa' + (ventas.length !== 1 ? 's' : '') + ' con servicio</div>';
  html += '</div>';
  
  // Métricas
  html += '<div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:20px;">';
  html += '<div style="background:rgba(0,0,0,0.3); border-radius:10px; padding:12px; text-align:center;">';
  html += '<div style="font-size:0.7rem; color:#9ca3af; text-transform:uppercase;">Promedio por mesa</div>';
  html += '<div style="font-size:1.3rem; font-weight:bold; color:#f59e0b; margin-top:4px;">BsF ' + promedio.toFixed(2) + '</div>';
  html += '</div>';
  html += '<div style="background:rgba(0,0,0,0.3); border-radius:10px; padding:12px; text-align:center;">';
  html += '<div style="font-size:0.7rem; color:#9ca3af; text-transform:uppercase;">Mesas totales</div>';
  html += '<div style="font-size:1.3rem; font-weight:bold; color:#3b82f6; margin-top:4px;">' + ventas.length + '</div>';
  html += '</div>';
  html += '</div>';
  
  // Detalle tabla
  html += '<h4 style="color:#f59e0b; font-size:0.9rem; margin-bottom:10px;"><i class="fa-solid fa-list"></i> Detalle por mesa</h4>';
  html += '<table style="width:100%; border-collapse:collapse; font-size:0.85rem;">';
  html += '<thead><tr style="background:rgba(245,158,11,0.15);">';
  html += '<th style="padding:8px; text-align:left;">Mesa</th>';
  html += '<th style="padding:8px; text-align:left;">Folio</th>';
  html += '<th style="padding:8px; text-align:right;">Cuenta</th>';
  html += '<th style="padding:8px; text-align:right;">Servicio</th>';
  html += '</tr></thead><tbody>';
  
  ventas.forEach(function(v) {
    html += '<tr style="border-bottom:1px solid rgba(255,255,255,0.05);">';
    html += '<td style="padding:8px;"><strong>' + (v.mesaNombre || '-') + '</strong></td>';
    html += '<td style="padding:8px; color:#9ca3af; font-size:0.8rem;">' + v.ticketId + '</td>';
    html += '<td style="padding:8px; text-align:right;">BsF ' + parseFloat(v.total || 0).toFixed(2) + '</td>';
    html += '<td style="padding:8px; text-align:right; color:#10b981; font-weight:bold;">BsF ' + parseFloat(v.servicioMonto || 0).toFixed(2) + '</td>';
    html += '</tr>';
  });
  
  html += '</tbody></table>';
  html += '</div>';
  
  html += '<div class="modal-footer" style="padding:15px; border-top:1px solid rgba(255,255,255,0.08); display:flex; justify-content:space-between; gap:10px;">';
  html += '<div style="color:#10b981; font-weight:bold; font-size:1.1rem;">Total: BsF ' + totalServicio.toFixed(2) + '</div>';
  html += '<div style="display:flex; gap:10px;">';
  html += '<button class="btn btn-primary" onclick="imprimirComprobanteServicio(\'' + meseroId + '\')"><i class="fa-solid fa-print"></i> Imprimir</button>';
  html += '<button class="btn btn-secondary" onclick="cerrarServicioMesero()">Cerrar</button>';
  html += '</div>';
  html += '</div>';
  
  html += '</div></div>';
  
  var div = document.createElement('div');
  div.innerHTML = html;
  document.body.appendChild(div.firstChild);
};

window.cerrarServicioMesero = function() {
  var m = document.getElementById('modal-servicio-mesero');
  if (m) m.remove();
};

window.imprimirComprobanteServicio = function(meseroId) {
  // Obtener ventas del mesero
  var ventas = obtenerVentasDelRango().filter(function(v) {
    return v.meseroId === meseroId && parseFloat(v.servicioMonto) > 0;
  });
  
  if (ventas.length === 0) {
    alert('Sin servicio generado');
    return;
  }
  
  // Nombre del mesero
  var meseroNombre = 'Mesero';
  if (appState.meseros) {
    for (var i = 0; i < appState.meseros.length; i++) {
      if (appState.meseros[i].id === meseroId) {
        meseroNombre = appState.meseros[i].nombre + ' ' + appState.meseros[i].apellido;
        break;
      }
    }
  }
  
  // Total
  var totalServicio = 0;
  ventas.forEach(function(v) {
    totalServicio += parseFloat(v.servicioMonto) || 0;
  });
  
  // Info período
  var rangoTxt = '';
  if (window.meserosFiltroRango === 'hoy') rangoTxt = 'Hoy - ' + new Date().toLocaleDateString('es-MX');
  else if (window.meserosFiltroRango === 'semana') rangoTxt = 'Semana actual';
  else if (window.meserosFiltroRango === 'mes') rangoTxt = 'Mes actual';
  else rangoTxt = (window.meserosFechaDesde ? window.meserosFechaDesde.toLocaleDateString('es-MX') : '') + ' al ' + (window.meserosFechaHasta ? window.meserosFechaHasta.toLocaleDateString('es-MX') : '');
  
  // Datos de empresa
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Restaurante';
  var nitEmpresa = empresa.nit || '';
  
  // Abrir ventana de impresión
  var v = window.open('', 'ComprobanteServicio', 'width=400,height=650');
  if (!v) { alert('Permite ventanas emergentes'); return; }
  
  var h = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Comprobante de Servicio</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:Courier New,monospace;font-size:11px;background:#fff;color:#000;}.ticket{width:76mm;padding:2mm;margin:0 auto;}.header{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:15px;margin:2px 0;}.header p{font-size:10px;margin:1px 0;}.divider{border-top:1px dashed #000;margin:4px 0;text-align:center;}.row{display:flex;justify-content:space-between;margin:2px 0;font-size:11px;}.row.big{font-size:13px;font-weight:bold;}.total-final{font-size:15px;font-weight:bold;border-top:2px solid #000;border-bottom:2px solid #000;padding:6px 0;margin:6px 0;text-align:center;}.footer{text-align:center;font-size:10px;margin-top:8px;border-top:1px dashed #000;padding-top:4px;}.firma{margin-top:30px;padding-top:10px;text-align:center;font-size:10px;}</style>';
  h += '</head><body><div class="ticket">';
  
  h += '<div class="header">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p>NIT: ' + nitEmpresa + '</p>';
  h += '</div>';
  
  h += '<div style="text-align:center;font-weight:bold;font-size:13px;margin:6px 0;">*** COMPROBANTE DE SERVICIO ***</div>';
  
  h += '<div style="margin:8px 0;">';
  h += '<div><strong>Mesero:</strong> ' + meseroNombre + '</div>';
  h += '<div><strong>Período:</strong> ' + rangoTxt + '</div>';
  h += '<div><strong>Fecha impresión:</strong> ' + new Date().toLocaleString('es-MX') + '</div>';
  h += '</div>';
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div style="font-weight:bold;margin:4px 0;">DETALLE:</div>';
  
  ventas.forEach(function(v) {
    h += '<div class="row"><span>' + (v.mesaNombre || '-') + ' (' + v.ticketId + ')</span><span>BsF ' + parseFloat(v.servicioMonto).toFixed(2) + '</span></div>';
  });
  
  h += '<div class="divider">--------------------------------</div>';
  h += '<div class="total-final">TOTAL A PAGAR: BsF ' + totalServicio.toFixed(2) + '</div>';
  h += '<div style="text-align:center;font-size:11px;">' + ventas.length + ' mesa' + (ventas.length !== 1 ? 's' : '') + ' con servicio</div>';
  
  h += '<div class="firma">';
  h += '<div>_____________________________</div>';
  h += '<div>Firma de recibido</div>';
  h += '<div style="margin-top:15px;">' + meseroNombre + '</div>';
  h += '</div>';
  
  h += '<div class="footer">';
  h += '<p>*** Comprobante interno ***</p>';
  h += '</div>';
  
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  
  v.document.write(h);
  v.document.close();
  cerrarServicioMesero();
};


window.exportarHistorialMesero = function(meseroId) {  
 var ventas = obtenerVentasDelRango().filter(function(v) { return v.meseroId === meseroId; });
  if (ventas.length === 0) return;
  
  var csv = 'Folio,Mesa,Fecha,Items,Total,Servicio,Metodo\n';
  ventas.forEach(function(v) {
    csv += '"' + v.ticketId + '","' + (v.mesaNombre || '') + '","' + v.date + '",' + v.itemsCount + ',' + parseFloat(v.total).toFixed(2) + ',' + parseFloat(v.servicioMonto || 0).toFixed(2) + ',"' + v.method + '"\n';
  });
  
  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'Historial_' + ventas[0].meseroNombre.replace(/\s+/g, '_') + '.csv';
  a.click();
  URL.revokeObjectURL(url);
};

console.log('✅ Módulo de asignación de mesero cargado');

/* ==========================================================================
   MODULO A: REPORTES DE MESEROS
   ========================================================================== */

// Filtro actual
window.meserosFiltroRango = 'hoy';
window.meserosFechaDesde = null;
window.meserosFechaHasta = null;

// Cambiar filtro
window.cambiarFiltroMeseros = function(rango, boton) {
  window.meserosFiltroRango = rango;
  
  document.querySelectorAll('.mesero-filtro-btn').forEach(function(b) {
    b.classList.remove('active');
  });
  if (boton) boton.classList.add('active');
  
  var divRango = document.getElementById('meseros-rango-personalizado');
  if (divRango) {
    divRango.style.display = rango === 'personalizado' ? 'block' : 'none';
  }
  
  if (rango !== 'personalizado') {
    renderMeserosPanel();
  }
};

// Aplicar rango personalizado
window.aplicarRangoPersonalizadoMeseros = function() {
  var desde = document.getElementById('meseros-fecha-desde').value;
  var hasta = document.getElementById('meseros-fecha-hasta').value;
  
  if (!desde || !hasta) {
    alert('Seleccioná fecha desde y hasta');
    return;
  }
  
  window.meserosFechaDesde = new Date(desde + 'T00:00:00');
  window.meserosFechaHasta = new Date(hasta + 'T23:59:59');
  
  renderMeserosPanel();
};

// Obtener rango de fechas según filtro
window.obtenerRangoFechas = function() {
  var ahora = new Date();
  var inicio, fin;
  
  if (window.meserosFiltroRango === 'hoy') {
    inicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 0, 0, 0);
    fin = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59);
  } else if (window.meserosFiltroRango === 'semana') {
    var diaSemana = ahora.getDay();
    var diasDesdeLunes = diaSemana === 0 ? 6 : diaSemana - 1;
    inicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - diasDesdeLunes, 0, 0, 0);
    fin = new Date(inicio);
    fin.setDate(fin.getDate() + 7);
    fin.setSeconds(-1);
  } else if (window.meserosFiltroRango === 'mes') {
    inicio = new Date(ahora.getFullYear(), ahora.getMonth(), 1, 0, 0, 0);
    fin = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0, 23, 59, 59);
  } else if (window.meserosFiltroRango === 'personalizado') {
    inicio = window.meserosFechaDesde || new Date(0);
    fin = window.meserosFechaHasta || new Date();
  } else {
    inicio = new Date(0);
    fin = new Date();
  }
  
  return { inicio: inicio, fin: fin };
};

// Filtrar ventas por rango
window.obtenerVentasDelRango = function() {
  var rango = obtenerRangoFechas();
  var ventas = [];
  
  if (!appState.salesHistory) return ventas;
  
  appState.salesHistory.forEach(function(venta) {
    var fechaVenta = new Date(venta.fechaISO || venta.date);
    if (isNaN(fechaVenta.getTime())) return;
    
    if (fechaVenta >= rango.inicio && fechaVenta <= rango.fin) {
      ventas.push(venta);
    }
  });
  
  return ventas;
};

// Render principal
window.renderMeserosPanel = function() {
  var contResumen = document.getElementById('meseros-resumen');
  var contLista = document.getElementById('meseros-lista');
  if (!contResumen || !contLista) {
    console.log('Contenedores no encontrados');
    return;
  }
  
  var ventas = obtenerVentasDelRango();
  var meseros = appState.meseros || [];
  var ventasConMesero = ventas.filter(function(v) { return v.meseroId; });
  
  var totalVentas = 0;
  var totalServicio = 0;
  var totalMesas = ventasConMesero.length;
  
  ventasConMesero.forEach(function(v) {
    totalVentas += parseFloat(v.total) || 0;
    totalServicio += parseFloat(v.servicioMonto) || 0;
  });
  
  var htmlResumen = '';
  htmlResumen += '<div class="meseros-resumen-card azul"><div class="label">Mesas Atendidas</div><div class="valor">' + totalMesas + '</div></div>';
  htmlResumen += '<div class="meseros-resumen-card verde"><div class="label">Ventas Totales</div><div class="valor">BsF ' + totalVentas.toFixed(2) + '</div></div>';
  htmlResumen += '<div class="meseros-resumen-card amarillo"><div class="label">Servicio Generado</div><div class="valor">BsF ' + totalServicio.toFixed(2) + '</div></div>';
  htmlResumen += '<div class="meseros-resumen-card morado"><div class="label">Ticket Promedio</div><div class="valor">BsF ' + (totalMesas > 0 ? (totalVentas / totalMesas).toFixed(2) : '0.00') + '</div></div>';
  
  contResumen.innerHTML = htmlResumen;
  
  // Agrupar por mesero
  var porMesero = {};
  
  meseros.forEach(function(m) {
    porMesero[m.id] = {
      id: m.id,
      nombre: m.nombre + ' ' + m.apellido,
      ventas: 0,
      servicio: 0,
      mesas: 0,
      tickets: []
    };
  });
  
  ventasConMesero.forEach(function(v) {
    var mid = v.meseroId;
    if (!porMesero[mid]) {
      porMesero[mid] = {
        id: mid,
        nombre: v.meseroNombre || 'Sin nombre',
        ventas: 0,
        servicio: 0,
        mesas: 0,
        tickets: []
      };
    }
    porMesero[mid].ventas += parseFloat(v.total) || 0;
    porMesero[mid].servicio += parseFloat(v.servicioMonto) || 0;
    porMesero[mid].mesas++;
    porMesero[mid].tickets.push(v);
  });
  
  var lista = Object.values(porMesero).sort(function(a, b) {
    return b.ventas - a.ventas;
  });
  
  if (lista.length === 0 || totalMesas === 0) {
    contLista.innerHTML = '<div class="meseros-vacio"><i class="fa-solid fa-user-tie"></i><h3>Sin actividad en este período</h3><p>No hay ventas registradas con mesero en el rango seleccionado.</p></div>';
    return;
  }
  
  var htmlLista = '';
  lista.forEach(function(m) {
    var inicial = m.nombre.charAt(0).toUpperCase();
    var promedio = m.mesas > 0 ? (m.ventas / m.mesas) : 0;
    
    htmlLista += '<div class="mesero-card">';
    htmlLista += '<div class="mesero-card-header">';
    htmlLista += '<div class="mesero-avatar">' + inicial + '</div>';
    htmlLista += '<div class="mesero-info">';
    htmlLista += '<h3>' + m.nombre + '</h3>';
    htmlLista += '<small>' + m.mesas + ' mesa' + (m.mesas !== 1 ? 's' : '') + ' atendida' + (m.mesas !== 1 ? 's' : '') + '</small>';
    htmlLista += '</div>';
    htmlLista += '</div>';
    
    htmlLista += '<div class="mesero-metricas">';
    htmlLista += '<div class="mesero-metrica"><span class="label">Ventas</span><span class="valor verde">BsF ' + m.ventas.toFixed(2) + '</span></div>';
    htmlLista += '<div class="mesero-metrica"><span class="label">Servicio 10%</span><span class="valor amarillo">BsF ' + m.servicio.toFixed(2) + '</span></div>';
    htmlLista += '<div class="mesero-metrica"><span class="label">Ticket Prom.</span><span class="valor azul">BsF ' + promedio.toFixed(2) + '</span></div>';
    htmlLista += '<div class="mesero-metrica"><span class="label">Mesas</span><span class="valor">' + m.mesas + '</span></div>';
    htmlLista += '</div>';
    
    htmlLista += '<div class="mesero-card-acciones">';
    htmlLista += '<button class="btn-ver-historial" onclick="verHistorialMesero(\'' + m.id + '\')"><i class="fa-solid fa-list"></i> Ver Historial</button>';
    htmlLista += '<button class="btn-ver-servicio" onclick="verServicioMesero(\'' + m.id + '\')"><i class="fa-solid fa-money-bill-wave"></i> Ver Servicio</button>';
    htmlLista += '</div>';
    
    htmlLista += '</div>';
  });
  
  contLista.innerHTML = htmlLista;
};

// Exportar a CSV
window.exportarReporteMeseros = function() {
  var ventas = obtenerVentasDelRango().filter(function(v) { return v.meseroId; });
  if (ventas.length === 0) { alert('No hay datos para exportar'); return; }
  
  var porMesero = {};
  ventas.forEach(function(v) {
    var mid = v.meseroId;
    if (!porMesero[mid]) porMesero[mid] = { nombre: v.meseroNombre, mesas: 0, ventas: 0, servicio: 0 };
    porMesero[mid].mesas++;
    porMesero[mid].ventas += parseFloat(v.total) || 0;
    porMesero[mid].servicio += parseFloat(v.servicioMonto) || 0;
  });
  
  var csv = 'Mesero,Mesas,Ventas,Servicio\n';
  Object.values(porMesero).forEach(function(m) {
    csv += '"' + m.nombre + '",' + m.mesas + ',' + m.ventas.toFixed(2) + ',' + m.servicio.toFixed(2) + '\n';
  });
  
  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'Reporte_Meseros_' + new Date().toISOString().slice(0, 10) + '.csv';
  a.click();
  URL.revokeObjectURL(url);
};

// Placeholder servicio (se reemplaza en Módulo C)
if (typeof window.verServicioMesero !== 'function') {
  window.verServicioMesero = function(meseroId) {
    alert('Próximamente: servicio acumulado de ' + meseroId);
  };
}

// Cargar al abrir la pestaña
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    var btnMeseros = document.querySelector('.nav-btn[data-tab="meseros"]');
    if (btnMeseros) {
      btnMeseros.addEventListener('click', function() {
        setTimeout(renderMeserosPanel, 200);
      });
    }
  }, 2000);
});

console.log('OK - Módulo de Reportes de Meseros cargado');

/* ==========================================================================
   SISTEMA DE COMANDAS AGRUPADAS
   ========================================================================== */

// Actualizar contador del botón flotante
window.actualizarContadorComandas = function() {
  var btn = document.getElementById('btn-comandas-flotante');
  var contador = document.getElementById('comandas-contador');
  if (!btn || !contador) return;
  
  var pendientes = (appState.comandasPendientes || []).filter(function(c) {
    return c.estado === 'pendiente';
  });
  
  contador.textContent = pendientes.length;
  
  // Mostrar solo si hay comandas pendientes
  btn.style.display = pendientes.length > 0 ? 'flex' : 'none';
};

// Abrir modal
window.abrirModalComandas = function() {
  var modal = document.getElementById('modal-comandas');
  if (!modal) return;
  
  renderListaComandas();
  openModal('modal-comandas');
};

// Cerrar modal
window.cerrarModalComandas = function() {
  closeModal('modal-comandas');
};

// Renderizar lista de comandas
window.renderListaComandas = function() {
  var cont = document.getElementById('comandas-lista');
  if (!cont) return;
  
  var pendientes = (appState.comandasPendientes || []).filter(function(c) {
    return c.estado === 'pendiente';
  });
  
  if (pendientes.length === 0) {
    cont.innerHTML = '<div style="text-align:center; padding:40px; color:#9ca3af;"><i class="fa-solid fa-check-circle" style="font-size:3rem; margin-bottom:10px; opacity:0.4;"></i><h3 style="color:#e5e7eb;">Sin comandas pendientes</h3><p style="font-size:0.9rem;">Todas las comandas fueron impresas.</p></div>';
    actualizarSeleccionadasTxt();
    return;
  }
  
  // Ordenar por más antiguas primero
  pendientes.sort(function(a, b) {
    return new Date(a.timestamp) - new Date(b.timestamp);
  });
  
  var html = '';
  pendientes.forEach(function(c) {
    var hora = new Date(c.timestamp).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    var minutosAtras = Math.floor((Date.now() - new Date(c.timestamp).getTime()) / 60000);
    var tiempoTxt = minutosAtras < 1 ? 'Ahora' : (minutosAtras + ' min');
    var urgente = minutosAtras > 10;
    
    html += '<div class="comanda-item" data-id="' + c.id + '" style="background:linear-gradient(135deg, rgba(30,30,40,0.9), rgba(20,20,30,0.9)); border:1px solid ' + (urgente ? '#ef4444' : 'rgba(255,255,255,0.08)') + '; border-radius:12px; padding:15px; margin-bottom:12px;">';
    
    // Header
    html += '<div style="display:flex; align-items:center; gap:12px; margin-bottom:10px; flex-wrap:wrap;">';
    html += '<input type="checkbox" class="comanda-check" data-id="' + c.id + '" onchange="actualizarSeleccionadasTxt()" style="width:20px; height:20px; cursor:pointer; accent-color:#f59e0b;">';
    html += '<div style="flex:1;">';
    html += '<div style="font-weight:700; color:#fff; font-size:1rem;">' + (c.mesaNombre || 'SIN MESA') + '</div>';
    html += '<div style="font-size:0.8rem; color:#9ca3af;"><i class="fa-solid fa-user"></i> ' + (c.meseroNombre || 'Sin mesero') + ' · <i class="fa-solid fa-clock"></i> ' + hora + ' (' + tiempoTxt + ')</div>';
    html += '</div>';
    html += '<div style="background:rgba(245,158,11,0.15); color:#f59e0b; padding:4px 10px; border-radius:6px; font-size:0.75rem; font-weight:700;">' + (c.totalItems || 0) + ' items</div>';
    html += '</div>';
    
    // Items
    html += '<div style="padding-left:32px;">';
    (c.items || []).forEach(function(item) {
      html += '<div style="display:flex; justify-content:space-between; font-size:0.85rem; padding:3px 0; color:#d1d5db;">';
      html += '<span>' + item.qty + 'x ' + item.name + '</span>';
      html += '</div>';
      // Opciones
      var opts = [];
      if (item.options && item.options.size && item.options.size !== 'Chico') opts.push('Tam: ' + item.options.size);
      if (item.options && item.options.milk) opts.push('Leche: ' + item.options.milk);
      if (item.options && item.options.instructions) opts.push('Nota: ' + item.options.instructions);
      if (opts.length > 0) {
        html += '<div style="font-size:0.75rem; color:#9ca3af; padding-left:15px; font-style:italic;">' + opts.join(' | ') + '</div>';
      }
    });
    html += '</div>';
    
    html += '</div>';
  });
  
  cont.innerHTML = html;
  actualizarSeleccionadasTxt();
};

// Actualizar texto de seleccionadas
window.actualizarSeleccionadasTxt = function() {
  var checks = document.querySelectorAll('.comanda-check:checked');
  var el = document.getElementById('comandas-seleccionadas-txt');
  if (el) el.textContent = checks.length;
};

// Seleccionar todas
window.seleccionarTodasComandas = function() {
  document.querySelectorAll('.comanda-check').forEach(function(c) { c.checked = true; });
  actualizarSeleccionadasTxt();
};

// Deseleccionar todas
window.deseleccionarTodasComandas = function() {
  document.querySelectorAll('.comanda-check').forEach(function(c) { c.checked = false; });
  actualizarSeleccionadasTxt();
};

// Limpiar todas las comandas pendientes
window.limpiarComandasPendientes = function() {
  if (!confirm('⚠️ ¿Borrar TODAS las comandas pendientes?\n\nEsta acción no se puede deshacer.')) return;
  
  appState.comandasPendientes = [];
  saveData();
  renderListaComandas();
  actualizarContadorComandas();
};

// IMPRIMIR COMANDA AGRUPADA (la joya)
window.imprimirComandaAgrupada = function() {
  var checks = document.querySelectorAll('.comanda-check:checked');
  if (checks.length === 0) {
    alert('Seleccioná al menos una comanda');
    return;
  }
  
  var idsSeleccionados = [];
  checks.forEach(function(c) { idsSeleccionados.push(c.dataset.id); });
  
  // Obtener las comandas seleccionadas
  var comandasSel = appState.comandasPendientes.filter(function(c) {
    return idsSeleccionados.indexOf(c.id) > -1;
  });
  
  if (comandasSel.length === 0) return;
  
  // AGRUPAR POR PRODUCTO
  var productosAgrupados = {};
  
  comandasSel.forEach(function(comanda) {
    (comanda.items || []).forEach(function(item) {
      // Clave única: nombre + opciones
      var optsKey = JSON.stringify(item.options || {});
      var key = item.name + '|' + optsKey;
      
      if (!productosAgrupados[key]) {
        productosAgrupados[key] = {
          name: item.name,
          qty: 0,
          options: item.options || {},
          comandas: []  // lista de {mesa, mesero}
        };
      }
      
      productosAgrupados[key].qty += item.qty;
      
      // Agregar referencia de mesa/mesero (sin duplicar si ya está)
      var refTxt = (comanda.mesaNombre || '-') + ' · ' + (comanda.meseroNombre || '-');
      if (productosAgrupados[key].comandas.indexOf(refTxt) === -1) {
        productosAgrupados[key].comandas.push(refTxt);
      }
    });
  });
  
  // Convertir a array
  var productos = Object.values(productosAgrupados);
  
  // Ordenar por cantidad (mayor a menor)
  productos.sort(function(a, b) { return b.qty - a.qty; });
  
  // Datos de empresa
  var config = {};
  try { config = JSON.parse(localStorage.getItem('CAFE_CONTROL_CONFIG') || '{}'); } catch (e) {}
  var empresa = config.empresa || {};
  var nombreEmpresa = empresa.nombre || 'Restaurante';
  var nitEmpresa = empresa.nit || '';
  
  // Abrir ventana
  var v = window.open('', 'ComandaAgrupada', 'width=400,height=700');
  if (!v) { alert('Permite ventanas emergentes'); return; }
  
  var h = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Comanda Agrupada</title>';
  h += '<style>@page{size:80mm auto;margin:0;}body{margin:0;padding:0;font-family:"Courier New",monospace;font-size:12px;background:#fff;color:#000;}.ticket{width:76mm;padding:3mm;margin:0 auto;}.titulo{text-align:center;background:#000;color:#fff;padding:8px;font-size:16px;font-weight:bold;margin-bottom:8px;}.header{text-align:center;border-bottom:2px solid #000;padding-bottom:4px;margin-bottom:6px;}.header h1{font-size:14px;margin:2px 0;}.header .fecha{font-size:10px;color:#333;}.divider{border-top:2px dashed #000;margin:6px 0;}.producto{margin:10px 0;padding:8px 0;border-bottom:1px dotted #999;}.producto .header-prod{display:flex;align-items:center;margin-bottom:5px;}.producto .cant{font-size:20px;font-weight:bold;background:#000;color:#fff;padding:3px 12px;margin-right:10px;}.producto .nombre{font-size:15px;font-weight:bold;flex:1;}.producto .mesas{font-size:10px;color:#333;padding-left:5px;line-height:1.4;}.producto .opts{font-size:10px;color:#666;font-style:italic;padding-left:5px;margin-top:3px;}.footer{text-align:center;font-size:11px;margin-top:10px;border-top:2px dashed #000;padding-top:6px;}.footer .total{font-size:14px;font-weight:bold;background:#000;color:#fff;padding:4px;}</style>';
  h += '</head><body><div class="ticket">';
  
  h += '<div class="titulo">🔥 COMANDA COCINA</div>';
  
  h += '<div class="header">';
  h += '<h1>' + nombreEmpresa + '</h1>';
  if (nitEmpresa) h += '<p style="font-size:10px; margin:2px 0;">NIT: ' + nitEmpresa + '</p>';
  h += '<div class="fecha">' + new Date().toLocaleString('es-MX') + '</div>';
  h += '</div>';
  
  h += '<div style="text-align:center; font-size:11px; margin:4px 0;">';
  h += 'Comandas agrupadas: <strong>' + comandasSel.length + '</strong> · Productos distintos: <strong>' + productos.length + '</strong>';
  h += '</div>';
  
  h += '<div class="divider"></div>';
  
  // Productos agrupados
  productos.forEach(function(p) {
    h += '<div class="producto">';
    h += '<div class="header-prod">';
    h += '<span class="cant">' + p.qty + 'x</span>';
    h += '<span class="nombre">' + p.name.toUpperCase() + '</span>';
    h += '</div>';
    
    // Opciones
    var opts = [];
    if (p.options && p.options.size && p.options.size !== 'Chico') opts.push('Tamaño: ' + p.options.size);
    if (p.options && p.options.milk) opts.push('Leche: ' + p.options.milk);
    if (p.options && p.options.sugar && p.options.sugar !== 'Azucar Normal') opts.push(p.options.sugar);
    if (p.options && p.options.extras && p.options.extras.length > 0) opts.push('Extras: ' + p.options.extras.join(', '));
    if (opts.length > 0) {
      h += '<div class="opts">' + opts.join(' | ') + '</div>';
    }
    if (p.options && p.options.instructions) {
      h += '<div class="opts" style="color:#c00; font-weight:bold;">⚠ ' + p.options.instructions + '</div>';
    }
    
    // Mesas y meseros
    h += '<div class="mesas">';
    p.comandas.forEach(function(ref) {
      h += '· ' + ref + '<br>';
    });
    h += '</div>';
    
    h += '</div>';
  });
  
  var totalItems = 0;
  productos.forEach(function(p) { totalItems += p.qty; });
  
  h += '<div class="divider"></div>';
  h += '<div class="footer">';
  h += '<p class="total">TOTAL: ' + totalItems + ' ITEMS</p>';
  h += '<p style="margin-top:6px; font-size:10px;">*** PREPARAR CON CUIDADO ***</p>';
  h += '</div>';
  
  h += '</div>';
  h += '<script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>';
  h += '</body></html>';
  
  v.document.write(h);
  v.document.close();
  
  // Marcar como agrupadas
  setTimeout(function() {
    comandasSel.forEach(function(c) {
      c.estado = 'agrupada';
    });
    saveData();
    renderListaComandas();
    actualizarContadorComandas();
    console.log('✅ Comanda agrupada impresa. ' + comandasSel.length + ' comandas marcadas como agrupadas');
  }, 800);
};

// Auto-refresh del contador cada 5 segundos
setTimeout(function() {
  actualizarContadorComandas();
  setInterval(actualizarContadorComandas, 5000);
  console.log('✅ Sistema de Comandas Agrupadas activo');
}, 3000);



/* ==========================================================================
   BOTÓN DE COMANDAS ARRASTRABLE
   ========================================================================== */

(function() {
  var btn = null;
  var arrastrando = false;
  var offsetX = 0;
  var offsetY = 0;
  var CLICK_MAX_MOVIMIENTO = 5; // si se mueve menos de 5px, cuenta como clic
  var movimientoTotal = 0;

  // Iniciar arrastre
  window.iniciarArrastreComanda = function(e) {
    btn = document.getElementById('btn-comandas-flotante');
    if (!btn) return;
    
    arrastrando = true;
    movimientoTotal = 0;
    btn.style.cursor = 'grabbing';
    btn.style.transition = 'none';
    
    // Obtener posición del mouse/touch
    var clientX = e.touches ? e.touches[0].clientX : e.clientX;
    var clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    // Calcular offset respecto a la posición del botón
    var rect = btn.getBoundingClientRect();
    offsetX = clientX - rect.left;
    offsetY = clientY - rect.top;
    
    // Prevenir comportamiento por defecto (evita selección)
    e.preventDefault();
  };

  // Mover
  function mover(e) {
    if (!arrastrando || !btn) return;
    
    var clientX = e.touches ? e.touches[0].clientX : e.clientX;
    var clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    // Calcular nueva posición
    var nuevaX = clientX - offsetX;
    var nuevaY = clientY - offsetY;
    
    // Limitar a los bordes de la pantalla
    var maxX = window.innerWidth - btn.offsetWidth;
    var maxY = window.innerHeight - btn.offsetHeight;
    
    if (nuevaX < 0) nuevaX = 0;
    if (nuevaY < 0) nuevaY = 0;
    if (nuevaX > maxX) nuevaX = maxX;
    if (nuevaY > maxY) nuevaY = maxY;
    
    // Acumular movimiento total
    movimientoTotal += Math.abs(nuevaX - btn.offsetLeft) + Math.abs(nuevaY - btn.offsetTop);
    
    // Aplicar posición (cambiar de bottom/right a top/left)
    btn.style.bottom = 'auto';
    btn.style.right = 'auto';
    btn.style.left = nuevaX + 'px';
    btn.style.top = nuevaY + 'px';
    
    e.preventDefault();
  }

  // Terminar arrastre
  function soltar(e) {
    if (!arrastrando || !btn) return;
    arrastrando = false;
    btn.style.cursor = 'grab';
    btn.style.transition = '';
    
    // Si casi no se movió, es un clic → abrir el modal
    if (movimientoTotal < CLICK_MAX_MOVIMIENTO) {
      if (typeof window.abrirModalComandas === 'function') {
        window.abrirModalComandas();
      }
      return;
    }
    
    // Guardar posición en localStorage
    var pos = {
      left: btn.offsetLeft,
      top: btn.offsetTop
    };
    try {
      localStorage.setItem('CAFE_CONTROL_BTN_COMANDAS_POS', JSON.stringify(pos));
    } catch (e) {}
  }

  // Registrar listeners globales
  document.addEventListener('mousemove', mover);
  document.addEventListener('mouseup', soltar);
  document.addEventListener('touchmove', mover, { passive: false });
  document.addEventListener('touchend', soltar);

  // Restaurar posición guardada al cargar
  window.restaurarPosicionBotonComandas = function() {
    btn = document.getElementById('btn-comandas-flotante');
    if (!btn) return;
    
    try {
      var pos = JSON.parse(localStorage.getItem('CAFE_CONTROL_BTN_COMANDAS_POS') || 'null');
      if (pos && typeof pos.left === 'number' && typeof pos.top === 'number') {
        // Validar que esté dentro de la pantalla
        var maxX = window.innerWidth - 50;
        var maxY = window.innerHeight - 50;
        if (pos.left >= 0 && pos.top >= 0 && pos.left < maxX && pos.top < maxY) {
          btn.style.bottom = 'auto';
          btn.style.right = 'auto';
          btn.style.left = pos.left + 'px';
          btn.style.top = pos.top + 'px';
          console.log('✅ Posición del botón Comandas restaurada:', pos);
        }
      }
    } catch (e) {}
  };

  // Restaurar al cargar
  setTimeout(restaurarPosicionBotonComandas, 2500);
  
  // Restaurar al redimensionar ventana (por si se sale de la pantalla)
  window.addEventListener('resize', function() {
    if (!btn) return;
    var rect = btn.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      btn.style.left = (window.innerWidth - btn.offsetWidth - 20) + 'px';
    }
    if (rect.bottom > window.innerHeight) {
      btn.style.top = (window.innerHeight - btn.offsetHeight - 20) + 'px';
    }
  });

  console.log('✅ Botón de Comandas arrastrable activo');
})();

/* ==========================================================================
   MODULO DE DOMICILIOS Y REPARTIDORES
   ========================================================================== */

// Estructura de repartidores
if (!appState.repartidores) {
  appState.repartidores = [];
}

// Ir a la pestaña Mesas
window.irAPestanaMesas = function() {
  // ✅ Ocultar campo del repartidor
  var rowRepartidor = document.getElementById('row-repartidor');
  if (rowRepartidor) {
    rowRepartidor.style.display = 'none';
  }
  
  // ✅ Limpiar repartidor y precio
  var selectRep = document.getElementById('repartidor-select');
  if (selectRep) selectRep.value = '';
  
  var checkCobrar = document.getElementById('cobrar-domicilio');
  if (checkCobrar) checkCobrar.checked = true;
  
  var inputPrecio = document.getElementById('precio-domicilio');
  if (inputPrecio) {
    inputPrecio.value = 0;
    inputPrecio.disabled = false;
    inputPrecio.style.opacity = '1';
  }
  
  // Navegar a pestaña Mesas
  document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
  document.querySelectorAll('.tab-pane').forEach(function(p) { p.classList.remove('active'); });
  
  var mesasBtn = document.querySelector('.nav-btn[data-tab="mesas"]');
  var mesasPane = document.getElementById('tab-mesas');
  if (mesasBtn) mesasBtn.classList.add('active');
  if (mesasPane) mesasPane.classList.add('active');
  
  // Actualizar totales (quitar el domicilio del total)
  if (typeof renderCart === 'function') renderCart();
  
  if (typeof actualizarVistaMesas === 'function') {
    setTimeout(actualizarVistaMesas, 200);
  }
  
  console.log('✅ Redirigido a Mesas - Domicilio desactivado');
};

// Activar modo domicilio
window.activarModoDomicilio = function() {
  var rowRepartidor = document.getElementById('row-repartidor');
  if (rowRepartidor) {
    rowRepartidor.style.display = 'block';
  }
  
  // Cargar repartidores en el dropdown
  cargarRepartidoresDropdown();
  
  // Resetear checkbox y precio
  var checkCobrar = document.getElementById('cobrar-domicilio');
  var inputPrecio = document.getElementById('precio-domicilio');
  if (checkCobrar) checkCobrar.checked = true;
  if (inputPrecio) inputPrecio.value = 0;
  
  console.log('✅ Modo Domicilio activado');
};

// Cargar repartidores en el dropdown
window.cargarRepartidoresDropdown = function() {
  var select = document.getElementById('repartidor-select');
  if (!select) return;
  
  var repartidores = (appState.repartidores || []).filter(function(r) {
    return r.activo !== false;
  });
  
  var html = '<option value="">Seleccionar repartidor...</option>';
  repartidores.forEach(function(r) {
    html += '<option value="' + r.id + '">' + r.nombre + ' ' + r.apellido + (r.vehiculo ? ' - ' + r.vehiculo : '') + '</option>';
  });
  
  if (repartidores.length === 0) {
    html = '<option value="">⚠️ No hay repartidores. Andá a Domicilios → Repartidores</option>';
  }
  
  select.innerHTML = html;
};

// Actualizar totales cuando cambia el domicilio
window.actualizarTotalesDomicilio = function() {
  if (typeof renderCart === 'function') {
    renderCart();
  }
};

// Detectar cambios en el checkbox y precio del domicilio
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    // Escuchar cambios en el checkbox de cobrar domicilio
    var checkCobrar = document.getElementById('cobrar-domicilio');
    if (checkCobrar) {
      checkCobrar.addEventListener('change', function() {
        var inputPrecio = document.getElementById('precio-domicilio');
        if (inputPrecio) {
          inputPrecio.disabled = !this.checked;
          inputPrecio.style.opacity = this.checked ? '1' : '0.4';
        }
        actualizarTotalesDomicilio();
      });
    }
    
    // Escuchar cambios en el precio del domicilio
    var inputPrecio = document.getElementById('precio-domicilio');
    if (inputPrecio) {
      inputPrecio.addEventListener('input', actualizarTotalesDomicilio);
    }
    
    // Escuchar cambios en el dropdown de repartidor
    var selectRep = document.getElementById('repartidor-select');
    if (selectRep) {
      selectRep.addEventListener('change', actualizarTotalesDomicilio);
    }
  }, 2000);
});

// CRUD de Repartidores
window.abrirModalRepartidores = function() {
  renderListaRepartidores();
  openModal('modal-repartidores');
};

window.renderListaRepartidores = function() {
  // Renderizar en el panel de Domicilios
  var contPanel = document.getElementById('repartidores-lista-panel');
  if (contPanel) {
    renderRepartidoresEnContenedor(contPanel);
  }
  
  // Renderizar en el modal (si existe)
  var contModal = document.getElementById('repartidores-lista');
  if (contModal) {
    renderRepartidoresEnContenedor(contModal);
  }
};

// Función auxiliar que renderiza en cualquier contenedor
function renderRepartidoresEnContenedor(cont) {
  var repartidores = appState.repartidores || [];
  
  if (repartidores.length === 0) {
    cont.innerHTML = '<div style="text-align:center; padding:40px; background:rgba(0,0,0,0.2); border-radius:12px; color:#9ca3af;"><i class="fa-solid fa-motorcycle" style="font-size:3rem; margin-bottom:10px; opacity:0.4;"></i><h3 style="color:#e5e7eb; margin:10px 0;">Sin repartidores</h3><p style="font-size:0.9rem;">Agregá tu primer repartidor para empezar a hacer domicilios.</p></div>';
    return;
  }
  
  var html = '<div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:12px;">';
  repartidores.forEach(function(r) {
    var estadoTxt = r.activo !== false ? 'Activo' : 'Inactivo';
    var estadoColor = r.activo !== false ? '#10b981' : '#ef4444';
    var inicial = (r.nombre || 'R').charAt(0).toUpperCase();
    
    html += '<div style="background:linear-gradient(135deg, rgba(30,30,40,0.9), rgba(20,20,30,0.9)); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:15px; display:flex; flex-direction:column; gap:10px;">';
    
    // Header
    html += '<div style="display:flex; align-items:center; gap:12px;">';
    html += '<div style="width:45px; height:45px; border-radius:50%; background:linear-gradient(135deg,#3b82f6,#2563eb); display:flex; align-items:center; justify-content:center; font-size:1.2rem; font-weight:700; color:#fff;">';
    html += inicial;
    html += '</div>';
    html += '<div style="flex:1; min-width:0;">';
    html += '<div style="font-weight:700; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + r.nombre + ' ' + r.apellido + '</div>';
    html += '<div style="font-size:0.75rem; color:' + estadoColor + '; font-weight:600;">' + estadoTxt + '</div>';
    html += '</div>';
    html += '</div>';
    
    // Info
    if (r.telefono || r.vehiculo) {
      html += '<div style="font-size:0.8rem; color:#9ca3af; display:flex; gap:12px; flex-wrap:wrap;">';
      if (r.telefono) html += '<span><i class="fa-solid fa-phone"></i> ' + r.telefono + '</span>';
      if (r.vehiculo) html += '<span><i class="fa-solid fa-motorcycle"></i> ' + r.vehiculo + '</span>';
      html += '</div>';
    }
    
    // Botones
    html += '<div style="display:flex; gap:8px; margin-top:auto;">';
    html += '<button onclick="editarRepartidor(\'' + r.id + '\')" style="flex:1; background:rgba(59,130,246,0.15); border:1px solid #3b82f6; color:#3b82f6; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:0.8rem;"><i class="fa-solid fa-pen"></i> Editar</button>';
    html += '<button onclick="eliminarRepartidor(\'' + r.id + '\')" style="background:rgba(239,68,68,0.15); border:1px solid #ef4444; color:#ef4444; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:0.8rem;"><i class="fa-solid fa-trash"></i></button>';
    html += '</div>';
    
    html += '</div>';
  });
  html += '</div>';
  
  cont.innerHTML = html;
}
 

window.abrirFormRepartidor = function(id) {
  var rep = null;
  if (id) {
    for (var i = 0; i < appState.repartidores.length; i++) {
      if (appState.repartidores[i].id === id) { rep = appState.repartidores[i]; break; }
    }
  }
  
  var titulo = rep ? 'Editar Repartidor' : 'Nuevo Repartidor';
  var nombre = rep ? rep.nombre : '';
  var apellido = rep ? rep.apellido : '';
  var telefono = rep ? (rep.telefono || '') : '';
  var vehiculo = rep ? (rep.vehiculo || 'Moto') : 'Moto';
  var activo = rep ? (rep.activo !== false) : true;
  
  var html = '<div class="modal-backdrop active" id="modal-form-repartidor" style="z-index:1000001;">';
  html += '<div class="modal-box" style="max-width:450px;">';
  html += '<div class="modal-header">';
  html += '<h3><i class="fa-solid fa-motorcycle"></i> ' + titulo + '</h3>';
  html += '<button class="modal-close" onclick="cerrarModalFormRepartidor()">&times;</button>';
  html += '</div>';
  html += '<div class="modal-body">';
  html += '<input type="hidden" id="rep-id" value="' + (id || '') + '">';
  html += '<div style="margin-bottom:12px;">';
  html += '<label style="font-size:0.8rem; color:#9ca3af; display:block; margin-bottom:4px;">Nombre *</label>';
  html += '<input type="text" id="rep-nombre" value="' + nombre + '" style="width:100%; padding:10px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:8px; color:#fff;">';
  html += '</div>';
  html += '<div style="margin-bottom:12px;">';
  html += '<label style="font-size:0.8rem; color:#9ca3af; display:block; margin-bottom:4px;">Apellido *</label>';
  html += '<input type="text" id="rep-apellido" value="' + apellido + '" style="width:100%; padding:10px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:8px; color:#fff;">';
  html += '</div>';
  html += '<div style="margin-bottom:12px;">';
  html += '<label style="font-size:0.8rem; color:#9ca3af; display:block; margin-bottom:4px;">Teléfono</label>';
  html += '<input type="text" id="rep-telefono" value="' + telefono + '" style="width:100%; padding:10px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:8px; color:#fff;">';
  html += '</div>';
  html += '<div style="margin-bottom:12px;">';
  html += '<label style="font-size:0.8rem; color:#9ca3af; display:block; margin-bottom:4px;">Vehículo</label>';
  html += '<select id="rep-vehiculo" style="width:100%; padding:10px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:8px; color:#fff;">';
  html += '<option value="Moto"' + (vehiculo === 'Moto' ? ' selected' : '') + '>🛵 Moto</option>';
  html += '<option value="Carro"' + (vehiculo === 'Carro' ? ' selected' : '') + '>🚗 Carro</option>';
  html += '<option value="Bici"' + (vehiculo === 'Bici' ? ' selected' : '') + '>🚲 Bicicleta</option>';
  html += '<option value="A pie"' + (vehiculo === 'A pie' ? ' selected' : '') + '>🚶 A pie</option>';
  html += '</select>';
  html += '</div>';
  html += '<div style="margin-bottom:12px;">';
  html += '<label style="display:flex; align-items:center; gap:8px; cursor:pointer; color:#fff;">';
  html += '<input type="checkbox" id="rep-activo" ' + (activo ? 'checked' : '') + ' style="width:18px; height:18px; accent-color:#10b981;">';
  html += 'Activo (aparece en el dropdown de domicilios)';
  html += '</label>';
  html += '</div>';
  html += '</div>';
  html += '<div class="modal-footer" style="padding:15px; border-top:1px solid rgba(255,255,255,0.08); display:flex; justify-content:flex-end; gap:10px;">';
  html += '<button class="btn btn-secondary" onclick="cerrarModalFormRepartidor()">Cancelar</button>';
  html += '<button class="btn btn-success" onclick="guardarRepartidor()"><i class="fa-solid fa-floppy-disk"></i> Guardar</button>';
  html += '</div>';
  html += '</div></div>';
  
  
  var div = document.createElement('div');
  div.innerHTML = html;
  document.body.appendChild(div.firstChild);
};  

window.cerrarModalFormRepartidor = function() {
  var m = document.getElementById('modal-form-repartidor');
  if (m) m.remove();
};

window.guardarRepartidor = function() {
  var id = document.getElementById('rep-id').value;
  var nombre = document.getElementById('rep-nombre').value.trim();
  var apellido = document.getElementById('rep-apellido').value.trim();
  var telefono = document.getElementById('rep-telefono').value.trim();
  var vehiculo = document.getElementById('rep-vehiculo').value;
  var activo = document.getElementById('rep-activo').checked;
  
  if (!nombre || !apellido) {
    alert('Nombre y apellido son obligatorios');
    return;
  }
  
  if (id) {
    // Editar
    for (var i = 0; i < appState.repartidores.length; i++) {
      if (appState.repartidores[i].id === id) {
        appState.repartidores[i].nombre = nombre;
        appState.repartidores[i].apellido = apellido;
        appState.repartidores[i].telefono = telefono;
        appState.repartidores[i].vehiculo = vehiculo;
        appState.repartidores[i].activo = activo;
        break;
      }
    }
  } else {
    // Nuevo
    appState.repartidores.push({
      id: 'rep_' + Date.now(),
      nombre: nombre,
      apellido: apellido,
      telefono: telefono,
      vehiculo: vehiculo,
      activo: activo
    });
  }
  
  saveData();
  cerrarModalFormRepartidor();
  renderListaRepartidores();
  cargarRepartidoresDropdown();
  alert('✅ Repartidor guardado');
};

window.editarRepartidor = function(id) {
  abrirFormRepartidor(id);
};

window.eliminarRepartidor = function(id) {
  var rep = null;
  for (var i = 0; i < appState.repartidores.length; i++) {
    if (appState.repartidores[i].id === id) { rep = appState.repartidores[i]; break; }
  }
  if (!rep) return;
  
  if (!confirm('¿Eliminar a ' + rep.nombre + ' ' + rep.apellido + '?')) return;
  
  appState.repartidores = appState.repartidores.filter(function(r) { return r.id !== id; });
  saveData();
  renderListaRepartidores();
  cargarRepartidoresDropdown();
  alert('✅ Repartidor eliminado');
};

console.log('✅ Módulo de Domicilios y Repartidores cargado');

/* ==========================================================================
   LISTENERS DEL DOMICILIO EN EL POS
   ========================================================================== */
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    // Cuando cambia el tipo de orden (Mesa/Domicilio)
    document.querySelectorAll('input[name="order-type"]').forEach(function(radio) {
      radio.addEventListener('change', function() {
        if (typeof renderCart === 'function') renderCart();
      });
    });
    
    // Cuando cambia el checkbox "Cobrar domicilio"
    var checkCobrar = document.getElementById('cobrar-domicilio');
    if (checkCobrar) {
      checkCobrar.addEventListener('change', function() {
        var inputPrecio = document.getElementById('precio-domicilio');
        if (inputPrecio) {
          inputPrecio.disabled = !this.checked;
          inputPrecio.style.opacity = this.checked ? '1' : '0.4';
        }
        if (typeof renderCart === 'function') renderCart();
      });
    }
    
    // Cuando cambia el precio del domicilio
    var inputPrecio = document.getElementById('precio-domicilio');
    if (inputPrecio) {
      inputPrecio.addEventListener('input', function() {
        if (typeof renderCart === 'function') renderCart();
      });
    }
    
    console.log('✅ Listeners de Domicilio en POS activos');
  }, 2000);
});
/* ==========================================================================
   FIX: RENDERIZAR DOMICILIOS AL ABRIR LA PESTAÑA
   ========================================================================== */
(function() {
  document.addEventListener('click', function(e) {
    var btn = e.target.closest('.nav-btn[data-tab="domicilios"]');
    if (!btn) return;
    
    console.log('🎯 Clic en Domicilios detectado');
    
    setTimeout(function() {
      if (typeof renderListaRepartidores === 'function') {
        renderListaRepartidores();
        console.log('✅ Repartidores renderizados');
      }
      if (typeof renderHistorialDomicilios === 'function') {
        renderHistorialDomicilios();
      }
    }, 150);
  });
  
  console.log('✅ Fix de renderizado Domicilios activo');
})();

// ==========================================================================
// REPORTE DE COMPRAS EN HTML (IMPRIMIBLE)
// ==========================================================================
function imprimirReporteCompras() {
    if (!appState.compras || appState.compras.length === 0) {
        alert('No hay compras registradas para imprimir.');
        return;
    }

    var ventana = window.open('', 'ReporteCompras', 'width=900,height=800');
    if (!ventana) { alert('Permite ventanas emergentes'); return; }

    var html = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>Reporte de Compras - Café Control</title>
            <style>
                body { font-family: 'Arial', sans-serif; padding: 40px; color: #333; background: #fff; }
                .header { text-align: center; border-bottom: 2px solid #f59e0b; padding-bottom: 20px; margin-bottom: 30px; }
                .header h1 { color: #d97706; margin: 0; font-size: 28px; }
                .header p { margin: 5px 0; color: #64748b; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
                th { background: #f59e0b; color: #fff; padding: 10px; text-align: left; border: 1px solid #ddd; }
                td { padding: 8px; border: 1px solid #ddd; }
                tr:nth-child(even) { background: #fef3c7; }
                .total-row { font-weight: bold; background: #fde68a !important; border-top: 2px solid #f59e0b; }
                .text-right { text-align: right; }
                .footer { text-align: center; margin-top: 40px; font-size: 12px; color: #94a3b8; }
                @media print { body { padding: 0; } .no-print { display: none; } }
            </style>
        </head>
        <body>
            <div class="no-print" style="text-align: center; margin-bottom: 20px;">
                <button onclick="window.print()" style="padding: 10px 20px; background: #3b82f6; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px;">
                    🖨️ Imprimir Reporte
                </button>
            </div>
            <div class="header">
                <h1>🐾 Café Control</h1>
                <p>Sistema POS y Control de Accesos</p>
                <p>Reporte de Compras a Proveedores</p>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Fecha</th>
                        <th>Proveedor</th>
                        <th>RIF</th>
                        <th>Factura Nº</th>
                        <th class="text-right">Items</th>
                        <th class="text-right">Total BsF</th>
                    </tr>
                </thead>
                <tbody>
    `;

    var totalGeneral = 0;
    var itemsGeneral = 0;

    var comprasOrdenadas = [...appState.compras].sort(function(a, b) {
        return new Date(b.fecha) - new Date(a.fecha);
    });

    comprasOrdenadas.forEach(function(c) {
        // ✅ LEER EL TOTAL Y EL RIF CON LOS NOMBRES CORRECTOS
        var total = parseFloat(c.totalBsF) || 0;
        var items = c.items ? c.items.reduce(function(sum, item) { return sum + (parseInt(item.cantidad) || 0); }, 0) : 0;
        
        totalGeneral += total;
        itemsGeneral += items;

        html += `
            <tr>
                <td>${new Date(c.fecha).toLocaleDateString('es-MX')}</td>
                <td>${c.proveedor || '-'}</td>
                <td>${c.rif || '-'}</td>
                <td>${c.factura || '-'}</td>
                <td class="text-right">${items}</td>
                <td class="text-right"><strong>BsF ${total.toFixed(2)}</strong></td>
            </tr>
        `;
    });

    html += `
                <tr class="total-row">
                    <td colspan="4">TOTALES GENERALES (${appState.compras.length} compras)</td>
                    <td class="text-right">${itemsGeneral}</td>
                    <td class="text-right">BsF ${totalGeneral.toFixed(2)}</td>
                </tr>
                </tbody>
            </table>
            <div class="footer">
                <p>Generado por Café Control - ${new Date().toLocaleString('es-MX')}</p>
            </div>
        </body>
        </html>
    `;

    ventana.document.write(html);
    ventana.document.close();
}

// ==========================================================================
// MÓDULO DE CAJA (APERTURA Y CIERRE)
// ==========================================================================

function abrirModalAperturaCaja() {
    if (typeof turnoActual !== 'undefined' && turnoActual) {
        alert('Ya hay una caja abierta.');
        return;
    }
    
    var cajeroEl = document.getElementById('caja-cajero-apertura');
    if (cajeroEl) cajeroEl.value = currentUser ? currentUser.name : 'Cajero';
    
    var fechaEl = document.getElementById('caja-fecha-apertura');
    if (fechaEl) fechaEl.textContent = new Date().toLocaleString('es-MX');
    
    var montoEl = document.getElementById('caja-monto-inicial');
    if (montoEl) montoEl.value = 0;
    
    var obsEl = document.getElementById('caja-obs-apertura');
    if (obsEl) obsEl.value = '';
    
    var modal = document.getElementById('modal-apertura-caja');
    if (modal) modal.classList.add('active');
}

function confirmarAperturaCaja() {
    var montoEl = document.getElementById('caja-monto-inicial');
    var monto = parseFloat(montoEl ? montoEl.value : 0) || 0;
    
    if (monto < 0) { alert('El monto inicial no puede ser negativo'); return; }
    
    var obsEl = document.getElementById('caja-obs-apertura');
    var observaciones = obsEl ? obsEl.value.trim() : '';
    
    turnoActual = {
        id: 'turno_' + Date.now(),
        cajero: currentUser ? currentUser.name : 'Cajero',
        usuarioId: currentUser ? currentUser.id : null,
        fechaApertura: new Date().toISOString(),
        montoInicial: monto,
        observacionesApertura: observaciones,
        estado: 'abierto',
        fechaCierre: null,
        montoContado: 0,
        montoEsperado: 0,
        diferencia: 0,
        observacionesCierre: '',
        ventasTurno: null
    };
    
    if (!appState.turnos) appState.turnos = [];
    appState.turnos.unshift(turnoActual);
    saveData();
    
    cerrarModal('modal-apertura-caja');
    if (typeof actualizarUICaja === 'function') actualizarUICaja();
    
    alert('✅ Caja abierta correctamente\n\nCajero: ' + turnoActual.cajero + '\nMonto inicial: BsF ' + monto.toFixed(2));
}

function abrirModalCierreCaja() {
    if (!turnoActual) { alert('No hay caja abierta'); return; }
    
    if (typeof calcularVentasTurno === 'function') {
        var ventas = calcularVentasTurno();
        var esperado = turnoActual.montoInicial + ventas.efectivo;
        
        var resumen = document.getElementById('cierre-resumen');
        if (resumen) {
            var html = '<div class="cierre-linea"><span>Cajero</span><strong>' + turnoActual.cajero + '</strong></div>';
            html += '<div class="cierre-linea"><span>Fecha apertura</span><strong>' + new Date(turnoActual.fechaApertura).toLocaleString('es-MX') + '</strong></div>';
            html += '<div class="cierre-linea total"><span>ESPERADO EN CAJA</span><strong>BsF ' + esperado.toFixed(2) + '</strong></div>';
            resumen.innerHTML = html;
        }
        
        var contadoEl = document.getElementById('caja-monto-contado');
        if (contadoEl) contadoEl.value = esperado.toFixed(2);
    }
    
    var modal = document.getElementById('modal-cierre-caja');
    if (modal) modal.classList.add('active');
}

function confirmarCierreCaja() {
    if (!turnoActual) return;
    
    var contadoEl = document.getElementById('caja-monto-contado');
    var contado = parseFloat(contadoEl ? contadoEl.value : 0) || 0;
    
    var ventas = typeof calcularVentasTurno === 'function' ? calcularVentasTurno() : { efectivo: 0, tarjeta: 0, transferencia: 0, total: 0, cantidad: 0 };
    var esperado = turnoActual.montoInicial + ventas.efectivo;
    var diferencia = contado - esperado;
    
    turnoActual.estado = 'cerrado';
    turnoActual.fechaCierre = new Date().toISOString();
    turnoActual.montoContado = contado;
    turnoActual.montoEsperado = esperado;
    turnoActual.diferencia = diferencia;
    turnoActual.ventasTurno = ventas;
    
    saveData();
    turnoActual = null;
    
    cerrarModal('modal-cierre-caja');
    if (typeof actualizarUICaja === 'function') actualizarUICaja();
    
    alert('✅ Caja cerrada. Diferencia: BsF ' + diferencia.toFixed(2));
}

// ==========================================================================
// MÓDULO DE CLIENTES
// ==========================================================================
if (!appState.clientes) appState.clientes = [];

function toggleCampoCliente(tipo) {
    if (tipo === 'telefono') {
        var check = document.getElementById('check-telefono');
        var input = document.getElementById('customer-phone');
        if (check && input) input.style.display = check.checked ? 'block' : 'none';
    }
    if (tipo === 'direccion') {
        var check = document.getElementById('check-direccion');
        var input = document.getElementById('customer-address');
        if (check && input) input.style.display = check.checked ? 'block' : 'none';
    }
}

function guardarCliente(nombre, telefono, direccion) {
    if (!nombre || nombre.trim() === '') return;
    if (!appState.clientes) appState.clientes = [];
    var nombreLimpio = nombre.trim();
    var telefonoLimpio = telefono ? telefono.trim() : '';
    var direccionLimpia = direccion ? direccion.trim() : '';
    
    var clienteExistente = null;
    for (var i = 0; i < appState.clientes.length; i++) {
        if (appState.clientes[i].nombre.toLowerCase() === nombreLimpio.toLowerCase()) {
            clienteExistente = appState.clientes[i];
            break;
        }
    }
    
    if (clienteExistente) {
        if (telefonoLimpio) clienteExistente.telefono = telefonoLimpio;
        if (direccionLimpia) clienteExistente.direccion = direccionLimpia;
        clienteExistente.ultimaCompra = new Date().toISOString();
    } else {
        appState.clientes.push({
            id: 'cli_' + Date.now(),
            nombre: nombreLimpio,
            telefono: telefonoLimpio,
            direccion: direccionLimpia,
            fechaRegistro: new Date().toISOString(),
            ultimaCompra: new Date().toISOString()
        });
    }
    saveData();
}

function abrirModalClientes() {
    var modal = document.getElementById('modal-clientes');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-clientes';
        modal.className = 'modal-backdrop';
        modal.innerHTML = `
            <div class="modal-box" style="max-width: 600px;">
                <div class="modal-header">
                    <h3><i class="fa-solid fa-address-book"></i> Clientes Registrados</h3>
                    <button class="modal-close" onclick="cerrarModal('modal-clientes')">&times;</button>
                </div>
                <div class="modal-body" style="max-height: 60vh; overflow-y: auto;">
                    <div id="lista-clientes"></div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="cerrarModal('modal-clientes')">Cerrar</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    
    var contenedor = document.getElementById('lista-clientes');
    if (!contenedor) return;
    
    if (!appState.clientes || appState.clientes.length === 0) {
        contenedor.innerHTML = '<p style="text-align: center; color: #9ca3af; padding: 20px;">No hay clientes registrados aún.</p>';
    } else {
        var html = '';
        appState.clientes.forEach(function(c) {
            html += '<div style="display: flex; justify-content: space-between; align-items: center; padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.1);">';
            html += '<div>';
            html += '<strong>' + c.nombre + '</strong><br>';
            html += '<small style="color: #9ca3af;">' + (c.telefono || 'Sin teléfono') + ' | ' + (c.direccion || 'Sin dirección') + '</small>';
            html += '</div>';
            html += '<button class="btn btn-primary" style="padding: 5px 10px; font-size: 0.8rem;" onclick="seleccionarClientePOS(\'' + c.nombre + '\', \'' + (c.telefono || '') + '\', \'' + (c.direccion || '') + '\')">Seleccionar</button>';
            html += '</div>';
        });
        contenedor.innerHTML = html;
    }
    abrirModal('modal-clientes');
}

function seleccionarClientePOS(nombre, telefono, direccion) {
    var nameInput = document.getElementById('customer-name');
    if (nameInput) nameInput.value = nombre;
    
    var checkTel = document.getElementById('check-telefono');
    var phoneInput = document.getElementById('customer-phone');
    if (telefono && checkTel && phoneInput) {
        checkTel.checked = true;
        phoneInput.style.display = 'block';
        phoneInput.value = telefono;
    }
    
    var checkDir = document.getElementById('check-direccion');
    var addressInput = document.getElementById('customer-address');
    if (direccion && checkDir && addressInput) {
        checkDir.checked = true;
        addressInput.style.display = 'block';
        addressInput.value = direccion;
    }
    cerrarModal('modal-clientes');
}

// ==========================================================================
// PARCHE PARA EVITAR GRUPOS DUPLICADOS
// ==========================================================================

setTimeout(function() {
    var formGroup = document.getElementById('form-group');
    if (formGroup) {
        // Clonar el formulario para eliminar TODOS los eventos viejos
        var nuevoForm = formGroup.cloneNode(true);
        formGroup.parentNode.replaceChild(nuevoForm, formGroup);
        
        // Asignar un ÚNICO evento para guardar el grupo
        nuevoForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            var id = document.getElementById('group-id').value;
            var name = document.getElementById('group-name').value.trim();
            var icon = document.getElementById('group-icon').value.trim() || 'G';
            var color = document.getElementById('group-color').value;
            
            if (!name) { alert('El nombre es obligatorio'); return; }
            
            if (!appState.groups) appState.groups = [];
            
            if (id) {
                // Editar grupo existente
                for (var i = 0; i < appState.groups.length; i++) {
                    if (appState.groups[i].id === id) {
                        appState.groups[i].name = name;
                        appState.groups[i].icon = icon;
                        appState.groups[i].color = color;
                        break;
                    }
                }
            } else {
                // Crear nuevo grupo
                appState.groups.push({
                    id: 'g_' + Date.now(),
                    name: name,
                    icon: icon,
                    color: color
                });
            }
            
            saveData();
            if (typeof renderAllViews === 'function') renderAllViews();
            if (typeof cerrarModal === 'function') cerrarModal('modal-group');
            if (typeof closeModal === 'function') closeModal('modal-group');
            
            alert('✅ Grupo guardado');
        });
        
        console.log('✅ Parche de grupos aplicado. Formulario clonado.');
    }
}, 1500);

// ==========================================================================
// PARCHE PARA EVITAR DOBLE CLIC EN PRODUCTOS
// ==========================================================================

setTimeout(function() {
    // Buscar la grilla de productos del POS
    var grid = document.getElementById('pos-products-grid');
    if (grid) {
        // Clonar la grilla para eliminar TODOS los eventos viejos
        var nuevoGrid = grid.cloneNode(true);
        grid.parentNode.replaceChild(nuevoGrid, grid);
        
        // Asignar un ÚNICO evento de clic a cada tarjeta de producto
        nuevoGrid.addEventListener('click', function(e) {
            var card = e.target.closest('.product-card');
            if (!card) return;
            
            var prodId = card.dataset.id;
            if (!prodId) return;
            
            // Buscar el producto en el inventario
            var product = null;
            for (var i = 0; i < appState.products.length; i++) {
                if (appState.products[i].id === prodId) {
                    product = appState.products[i];
                    break;
                }
            }
            
            if (!product || product.stock <= 0 || product.status === 'Agotado') {
                return;
            }
            
            // Verificar si tiene modificadores
            var tieneModificadores = false;
            (appState.modificadores || []).forEach(function(mod) {
                if (!mod.activo) return;
                if (mod.aplicaA === 'todos') tieneModificadores = true;
                else if (mod.aplicaA === 'grupos' && (mod.grupos || []).indexOf(product.groupId) !== -1) tieneModificadores = true;
                else if (mod.aplicaA === 'productos' && (mod.productos || []).indexOf(product.id) !== -1) tieneModificadores = true;
            });
            
            if (tieneModificadores) {
                if (typeof openCustomizeModal === 'function') openCustomizeModal(product);
            } else {
                if (typeof addToCart === 'function') {
                    addToCart(product, { modificadores: [], extraPrice: 0, instructions: '' });
                }
            }
        });
        
        console.log('✅ Parche de productos aplicado. Grilla clonada.');
    }
}, 2000);


// ==========================================================================
// MÓDULO DE CONTABILIDAD (FASE 1: LIBRO DIARIO)
// ==========================================================================

function cambiarTabConta(tab) {
    document.querySelectorAll('.settings-tab-btn').forEach(function(btn) { btn.classList.remove('active'); });
    document.querySelectorAll('.conta-pane').forEach(function(pane) { pane.style.display = 'none'; });
    var btnActivo = document.querySelector('.settings-tab-btn[data-conta="' + tab + '"]');
    if (btnActivo) btnActivo.classList.add('active');
    var pane = document.getElementById('conta-' + tab);
    if (pane) pane.style.display = 'block';
}

function guardarMovimientoContable() {
    var tipo = document.getElementById('conta-tipo').value;
    var concepto = document.getElementById('conta-concepto').value.trim();
    var monto = parseFloat(document.getElementById('conta-monto').value);
    var fecha = document.getElementById('conta-fecha').value || new Date().toISOString().split('T')[0];
    if (!concepto || !monto || monto <= 0) { alert('El concepto y un monto mayor a 0 son obligatorios.'); return; }
    if (!appState.libroContable) appState.libroContable = [];
    appState.libroContable.push({ id: 'mov_' + Date.now(), fecha: fecha, tipo: tipo, concepto: concepto, monto: monto, usuario: currentUser ? currentUser.name : 'Admin', fechaRegistro: new Date().toISOString() });
    saveData();
    document.getElementById('conta-concepto').value = '';
    document.getElementById('conta-monto').value = '';
    renderLibroContable();
    alert('✅ Movimiento registrado.');
}

function renderLibroContable() {
    var tbody = document.getElementById('tabla-conta-body');
    if (!tbody) return;
    if (!appState.libroContable) appState.libroContable = [];
    var search = (document.getElementById('conta-search') ? document.getElementById('conta-search').value.toLowerCase() : '');
    var desde = document.getElementById('conta-filtro-desde') ? document.getElementById('conta-filtro-desde').value : '';
    var hasta = document.getElementById('conta-filtro-hasta') ? document.getElementById('conta-filtro-hasta').value : '';
    var filtered = appState.libroContable.filter(function(mov) {
        var m1 = mov.concepto.toLowerCase().indexOf(search) !== -1;
        var m2 = !desde || mov.fecha >= desde;
        var m3 = !hasta || mov.fecha <= hasta;
        return m1 && m2 && m3;
    });
    var totalIngresos = 0, totalEgresos = 0;
    filtered.forEach(function(mov) { if (mov.tipo === 'Ingreso') totalIngresos += mov.monto; else totalEgresos += mov.monto; });
    var balance = totalIngresos - totalEgresos;
    if (document.getElementById('conta-total-ingresos')) document.getElementById('conta-total-ingresos').textContent = 'BsF ' + totalIngresos.toFixed(2);
    if (document.getElementById('conta-total-egresos')) document.getElementById('conta-total-egresos').textContent = 'BsF ' + totalEgresos.toFixed(2);
    if (document.getElementById('conta-balance')) { document.getElementById('conta-balance').textContent = 'BsF ' + balance.toFixed(2); document.getElementById('conta-balance').style.color = balance >= 0 ? '#10b981' : '#ef4444'; }
    if (filtered.length === 0) { tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#9ca3af;">No hay movimientos</td></tr>'; return; }
    var html = '';
    filtered.sort(function(a, b) { return new Date(b.fecha) - new Date(a.fecha); });
    filtered.forEach(function(mov) {
        var color = mov.tipo === 'Ingreso' ? '#10b981' : '#ef4444';
        var signo = mov.tipo === 'Ingreso' ? '+' : '-';
        html += '<tr><td>' + mov.fecha + '</td><td><span style="color:' + color + ';font-weight:bold">' + mov.tipo + '</span></td><td>' + mov.concepto + '</td><td class="text-right" style="color:' + color + ';font-weight:bold">' + signo + ' BsF ' + mov.monto.toFixed(2) + '</td><td>' + mov.usuario + '</td><td><button class="btn btn-danger btn-icon" style="width:30px;height:30px" onclick="eliminarMovimientoContable(\'' + mov.id + '\')"><i class="fa-solid fa-trash"></i></button></td></tr>';
    });
    tbody.innerHTML = html;
}

function eliminarMovimientoContable(id) {
    if (!confirm('¿Eliminar este movimiento?')) return;
    appState.libroContable = appState.libroContable.filter(function(mov) { return mov.id !== id; });
    saveData();
    renderLibroContable();
}
// ✅ Función para copiar el ID del equipo al portapapeles
function copiarID() {
    var idText = document.getElementById('license-equipment-id').textContent;
    if (idText && idText !== '--') {
        navigator.clipboard.writeText(idText).then(function() {
            alert('✅ Código copiado: ' + idText + '\nCompártelo con tus cajeros o meseros.');
        }).catch(function() {
            alert('No se pudo copiar. Selecciona el texto manualmente.');
        });
    }
}

// ✅ Función para conectar una caja secundaria al Workspace del dueño
function unirseAWorkspace() {
    var codigoEl = document.getElementById('input-workspace-codigo');
    if (!codigoEl) return;
    
    var codigo = codigoEl.value.trim().toUpperCase();
    if (!codigo) {
        alert('Por favor, ingresa el código de la sucursal.');
        return;
    }
    
    if (codigo === 'DEFAULT_WORKSPACE') {
        alert('Código inválido. Debes ingresar el código de la PC principal.');
        return;
    }
    
    // Guardamos el nuevo ID en el navegador
    localStorage.setItem('CAFE_CONTROL_EQUIPMENT', codigo);
    
    alert('✅ Conectado a la sucursal: ' + codigo + '.\n\nEl sistema se reiniciará para cargar los datos compartidos.');
    
    // Recargamos la página para que use el nuevo ID
    window.location.reload();
}

function initGestionUsuarios() {
  var btn = document.getElementById('btn-manage-users');
  if (!btn) return;
  if (btn.dataset.gestionInit) return;
  btn.dataset.gestionInit = '1';
  btn.addEventListener('click', function() {
    if (!currentUser || currentUser.role !== 'admin') { alert('Solo admin'); return; }
    renderUsersManagementTable();
    openModal('modal-users-mgmt');
  });
  console.log('OK - Boton Gestionar Usuarios registrado');
}

// ==========================================================================
// 🔥 SOBRESCRITURA FINAL: TABLA DE USUARIOS CON BORRADO DIRECTO
// ==========================================================================
window.renderUsersManagementTable = function() {
    var tbody = document.getElementById('users-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    appState.users.forEach(function(u) {
        var tr = document.createElement('tr');
        
        // 1. Username
        var td1 = document.createElement('td');
        td1.innerHTML = '<strong>' + u.username + '</strong>';
        tr.appendChild(td1);
        
        // 2. Nombre
        var td2 = document.createElement('td');
        td2.textContent = u.name;
        tr.appendChild(td2);
        
        // 3. ROL
        var td3 = document.createElement('td');
        var roleLabel = 'Cajero';
        var roleClass = 'cashier';
        if (u.role === 'admin') { roleLabel = 'Admin'; roleClass = 'admin'; }
        else if (u.role === 'mesero' || u.role === 'waiter') { roleLabel = 'Mesero'; roleClass = 'mesero'; }
        td3.innerHTML = '<span class="role-pill ' + roleClass + '">' + roleLabel + '</span>';
        tr.appendChild(td3);
        
        // 4. PIN
        var td4 = document.createElement('td');
        var pinInput = document.createElement('input');
        pinInput.type = 'text';
        pinInput.value = u.pin;
        pinInput.style.cssText = 'width:80px; text-align:center; padding:6px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#fff;';
        pinInput.addEventListener('change', function() { updateUserPin(u.id, this.value); });
        td4.appendChild(pinInput);
        tr.appendChild(td4);
        
        // 5. Botones
        var td5 = document.createElement('td');
        td5.style.cssText = 'display:flex; gap:6px;';
        
        // Editar
        var btnEdit = document.createElement('button');
        btnEdit.className = 'btn btn-secondary btn-icon';
        btnEdit.style.cssText = 'width:30px; height:30px;';
        btnEdit.innerHTML = '<i class="fa-solid fa-pen"></i>';
        btnEdit.addEventListener('click', function() { editUserName(u.id); });
        td5.appendChild(btnEdit);
        
        // PIN
        var btnPin = document.createElement('button');
        btnPin.className = 'btn btn-warning btn-icon';
        btnPin.style.cssText = 'width:30px; height:30px;';
        btnPin.innerHTML = '<i class="fa-solid fa-key"></i>';
        btnPin.addEventListener('click', function() { changeUserPin(u.id); });
        td5.appendChild(btnPin);
        
        // 🔥 EL BOTÓN DE BORRAR (Lógica directa)
        if (u.id !== 'u_admin') {
            var btnDel = document.createElement('button');
            btnDel.className = 'btn btn-danger btn-icon';
            btnDel.style.cssText = 'width:30px; height:30px;';
            btnDel.innerHTML = '<i class="fa-solid fa-trash"></i>';
            
            btnDel.addEventListener('click', function() { 
                if (!confirm('¿Estás seguro de eliminar a "' + u.name + '"?')) return;
                
                // Filtramos la lista para quitar al usuario
                appState.users = appState.users.filter(function(user) { 
                    return user.id !== u.id; 
                });
                
                // Guardamos en la nube y refrescamos la tabla
                saveData().then(function() {
                    renderUsersManagementTable();
                    alert('✅ Usuario eliminado.');
                }).catch(function(e) {
                    alert('❌ Error al guardar en la nube.');
                    renderUsersManagementTable();
                });
            });
            
            td5.appendChild(btnDel);
        }
        
        tr.appendChild(td5);
        tbody.appendChild(tr);
    });
};

// Forzar la actualización al cargar
setTimeout(function() {
    if (typeof renderUsersManagementTable === 'function') {
        renderUsersManagementTable();
    }
}, 2000);

console.log("🔥 SOBRESCRITURA FINAL: Tabla de usuarios con borrado directo lista.");



// ==========================================================================
// 🔥 ESCUDO DE EVENTOS DEFINITIVO: BORRADO DE USUARIOS
// ==========================================================================
document.addEventListener('click', function(e) {
    // Buscamos si el clic fue en un botón con la clase "btn-danger" (basura)
    var btn = e.target.closest('.btn-danger');
    
    // Verificamos que sea el botón de la tabla de usuarios
    if (btn && btn.closest('#users-table-body')) {
        // Prevenimos el comportamiento por defecto
        e.preventDefault();
        e.stopPropagation();

        // Encontramos la fila y extraemos el nombre
        var row = btn.closest('tr');
        var nombreUsuario = row.querySelector('td:nth-child(2)').textContent.trim();
        var username = row.querySelector('td:nth-child(1)').textContent.trim();

        // Confirmar y borrar
        if (confirm('¿Estás seguro de eliminar a "' + nombreUsuario + '"?')) {
            
            // Buscamos el usuario en el estado global
            var userToDelete = appState.users.find(function(u) {
                return u.name === nombreUsuario || u.username === username;
            });

            if (userToDelete) {
                // Filtramos (borramos)
                appState.users = appState.users.filter(function(u) {
                    return u.id !== userToDelete.id;
                });

                // Guardamos en la nube y refrescamos
                saveData().then(function() {
                    if (typeof renderUsersManagementTable === 'function') {
                        renderUsersManagementTable();
                    }
                    alert('✅ Usuario eliminado correctamente.');
                }).catch(function(e) {
                    alert('❌ Error al guardar en la nube.');
                    if (typeof renderUsersManagementTable === 'function') {
                        renderUsersManagementTable();
                    }
                });
            } else {
                alert('No se encontró el usuario.');
            }
        }
    }
});
console.log("🔥 ESCUDO DE BORRADO CARGADO.");

// ==========================================================================
// 🚀 SOBRESCRITURA DEFINITIVA (IGNORA LAS 20 VERSIONES ANTERIORES)
// ==========================================================================
window.renderUsersManagementTable = function() {
    var tbody = document.getElementById('users-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    appState.users.forEach(function(u) {
        var tr = document.createElement('tr');
        
        // Creamos las celdas (td) de forma segura
        var td1 = document.createElement('td');
        td1.innerHTML = '<strong>' + u.username + '</strong>';
        tr.appendChild(td1);
        
        var td2 = document.createElement('td');
        td2.textContent = u.name;
        tr.appendChild(td2);
        
        var td3 = document.createElement('td');
        var roleLabel = 'Cajero';
        var roleClass = 'cashier';
        if (u.role === 'admin') { roleLabel = 'Admin'; roleClass = 'admin'; }
        else if (u.role === 'mesero' || u.role === 'waiter') { roleLabel = 'Mesero'; roleClass = 'mesero'; }
        td3.innerHTML = '<span class="role-pill ' + roleClass + '">' + roleLabel + '</span>';
        tr.appendChild(td3);
        
        var td4 = document.createElement('td');
        var pinInput = document.createElement('input');
        pinInput.type = 'text';
        pinInput.value = u.pin;
        pinInput.style.cssText = 'width:80px; text-align:center; padding:6px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#fff;';
        pinInput.addEventListener('change', function() { updateUserPin(u.id, this.value); });
        td4.appendChild(pinInput);
        tr.appendChild(td4);
        
        var td5 = document.createElement('td');
        td5.style.cssText = 'display:flex; gap:6px;';
        
        var btnEdit = document.createElement('button');
        btnEdit.className = 'btn btn-secondary btn-icon';
        btnEdit.style.cssText = 'width:30px; height:30px;';
        btnEdit.innerHTML = '<i class="fa-solid fa-pen"></i>';
        btnEdit.addEventListener('click', function() { editUserName(u.id); });
        td5.appendChild(btnEdit);
        
        var btnPin = document.createElement('button');
        btnPin.className = 'btn btn-warning btn-icon';
        btnPin.style.cssText = 'width:30px; height:30px;';
        btnPin.innerHTML = '<i class="fa-solid fa-key"></i>';
        btnPin.addEventListener('click', function() { changeUserPin(u.id); });
        td5.appendChild(btnPin);
        
        // 🔥 EL BOTÓN DE BORRAR (Directo con onclick global)
        if (u.id !== 'u_admin') {
            var btnDel = document.createElement('button');
            btnDel.className = 'btn btn-danger btn-icon';
            btnDel.style.cssText = 'width:30px; height:30px;';
            btnDel.innerHTML = '<i class="fa-solid fa-trash"></i>';
            
            // Usamos setAttribute para que los parches no lo bloqueen
            btnDel.setAttribute('onclick', 'window.borrarUsuarioDefinitivo("' + u.id + '", "' + u.name + '")');
            
            td5.appendChild(btnDel);
        }
        
        tr.appendChild(td5);
        tbody.appendChild(tr);
    });
};

// 🎯 FUNCIÓN GLOBAL DE BORRADO
window.borrarUsuarioDefinitivo = function(id, nombre) {
    if (!confirm('¿Estás seguro de eliminar a "' + nombre + '"?')) return;
    
    appState.users = appState.users.filter(function(user) { 
        return user.id !== id; 
    });
    
    saveData().then(function() {
        window.renderUsersManagementTable();
        alert('✅ ' + nombre + ' eliminado.');
    }).catch(function(e) {
        alert('❌ Error al guardar en la nube.');
        window.renderUsersManagementTable();
    });
};

console.log("🔥 SOBRESCRITURA DEFINITIVA DE LA TABLA DE USUARIOS CARGADA.");

// ==========================================================================
// 🛡️ ESCUDO DE HIERRO: BOTÓN DE MESAS SIEMPRE VISIBLE (Anti-F5)
// ==========================================================================
setInterval(function() {
    var navMesas = document.getElementById('nav-mesas');
    var navDomicilios = document.querySelector('.nav-btn[data-tab="domicilios"]');
    
    // Si hay un usuario logueado y es administrador
    if (typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'admin') {
        
        if (navMesas) {
            navMesas.style.display = 'block'; // Lo forzamos a mostrarse
            navMesas.style.visibility = 'visible';
            navMesas.style.opacity = '1';
        }
        
        if (navDomicilios) {
            navDomicilios.style.display = 'block';
        }
    }
}, 500); // Cada medio segundo se asegura de que el botón esté ahí

// ==========================================================================
// 🔥 SOBRESCRITURA FINAL DEFINITIVA: TABLA DE USUARIOS (Rápida y Limpia)
// ==========================================================================
window.renderUsersManagementTable = function() {
    var tbody = document.getElementById('users-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    if (!appState.users || appState.users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#9ca3af;">No hay usuarios registrados</td></tr>';
        return;
    }

    appState.users.forEach(function(u) {
        var tr = document.createElement('tr');
        
        // Usuario
        var td1 = document.createElement('td');
        td1.innerHTML = '<strong>' + u.username + '</strong>';
        tr.appendChild(td1);
        
        // Nombre
        var td2 = document.createElement('td');
        td2.textContent = u.name;
        tr.appendChild(td2);
        
        // Rol
        var td3 = document.createElement('td');
        var roleLabel = u.role === 'admin' ? 'Admin' : (u.role === 'mesero' ? 'Mesero' : 'Cajero');
        td3.innerHTML = '<span class="role-pill">' + roleLabel + '</span>';
        tr.appendChild(td3);
        
        // PIN
        var td4 = document.createElement('td');
        var pinInput = document.createElement('input');
        pinInput.type = 'text';
        pinInput.value = u.pin;
        pinInput.style.cssText = 'width:70px; text-align:center; padding:6px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#fff;';
        pinInput.onchange = function() { 
            u.pin = this.value; 
            saveData(); 
        };
        td4.appendChild(pinInput);
        tr.appendChild(td4);
        
        // Botones (Editar / Eliminar)
        var td5 = document.createElement('td');
        td5.style.cssText = 'display:flex; gap:6px;';
        
        var btnEdit = document.createElement('button');
        btnEdit.className = 'btn btn-secondary btn-icon';
        btnEdit.style.cssText = 'width:30px; height:30px;';
        btnEdit.innerHTML = '<i class="fa-solid fa-pen"></i>';
        btnEdit.onclick = function() { editUserName(u.id); };
        td5.appendChild(btnEdit);
        
        if (u.id !== 'u_admin') {
            var btnDel = document.createElement('button');
            btnDel.className = 'btn btn-danger btn-icon';
            btnDel.style.cssText = 'width:30px; height:30px;';
            btnDel.innerHTML = '<i class="fa-solid fa-trash"></i>';
            btnDel.onclick = function() { 
                if (confirm('¿Eliminar a ' + u.name + '?')) {
                    appState.users = appState.users.filter(function(user) { return user.id !== u.id; });
                    saveData();
                    renderUsersManagementTable();
                }
            };
            td5.appendChild(btnDel);
        }
        
        tr.appendChild(td5);
        tbody.appendChild(tr);
    });
};

// Forzar que se pinte la tabla al abrir el modal de usuarios
document.addEventListener('click', function(e) {
    if (e.target && e.target.id === 'btn-manage-users') {
        setTimeout(renderUsersManagementTable, 100);
    }
});

// ==========================================================================
// 🔥 SOBRESCRITURA FINAL: MODAL DE APERTURA DE CAJA (A prueba de parches)
// ==========================================================================
window.abrirModalAperturaCaja = function() {
    // Si ya hay una caja abierta, avisar
    if (typeof turnoActual !== 'undefined' && turnoActual) {
        alert('Ya hay una caja abierta.');
        return;
    }
    
    // 🔥 FORZAR QUE EL MODAL SE MUESTRE (quitar display: none)
    var modal = document.getElementById('modal-apertura-caja');
    if (modal) {
        modal.style.display = 'flex';   // ← La clave: forzar display
        modal.classList.add('active');
    }
    
    // Poner el nombre del cajero
    var cajeroEl = document.getElementById('caja-cajero-apertura');
    if (cajeroEl && typeof currentUser !== 'undefined' && currentUser) {
        cajeroEl.value = currentUser.name || currentUser.username || 'Cajero';
    }
    
    // Fecha de apertura
    var fechaEl = document.getElementById('caja-fecha-apertura');
    if (fechaEl) {
        fechaEl.textContent = new Date().toLocaleString('es-MX');
    }
    
    // Monto inicial a 0
    var montoEl = document.getElementById('caja-monto-inicial');
    if (montoEl) montoEl.value = '0';
    
    // Observaciones vacías
    var obsEl = document.getElementById('caja-obs-apertura');
    if (obsEl) obsEl.value = '';
    
    console.log('✅ Modal de apertura de caja abierto (forzado)');
};