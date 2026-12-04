// ==========================================================================
// PARCHE DE CLIENTES (Limpiar campos sin romper el botón)
// ==========================================================================

setTimeout(function() {
    // 1. Asegurar que la lista de clientes exista
    if (!appState.clientes) appState.clientes = [];

    // 2. Escuchar el clic en el botón (SIN clonarlo, solo escuchando)
    var btnFinish = document.getElementById('btn-finish-sale');
    if (btnFinish) {
        btnFinish.addEventListener('click', function() {
            // Esperamos medio segundo para que la venta se procese y se limpie
            setTimeout(function() {
                var name = document.getElementById('customer-name'); if (name) name.value = '';
                var phone = document.getElementById('customer-phone'); if (phone) { phone.value = ''; phone.style.display = 'none'; }
                var addr = document.getElementById('customer-address'); if (addr) { addr.value = ''; addr.style.display = 'none'; }
                var checkTel = document.getElementById('check-telefono'); if (checkTel) checkTel.checked = false;
                var checkDir = document.getElementById('check-direccion'); if (checkDir) checkDir.checked = false;
                console.log('✅ Campos de cliente limpiados (sin duplicar productos).');
            }, 500);
        });
    }

    console.log('✅ Parche de Clientes aplicado correctamente.');
}, 3000);

// Función para guardar el cliente (la llamaremos desde finalizarVenta)
function guardarClienteSeguro(nombre, telefono, direccion) {
    if (!nombre || nombre.trim() === '') return;
    if (!appState.clientes) appState.clientes = [];
    var nombreLimpio = nombre.trim();
    var telLimpio = telefono ? telefono.trim() : '';
    var dirLimpia = direccion ? direccion.trim() : '';
    var existente = null;
    for (var i = 0; i < appState.clientes.length; i++) {
        if (appState.clientes[i].nombre.toLowerCase() === nombreLimpio.toLowerCase()) {
            existente = appState.clientes[i]; break;
        }
    }
    if (existente) {
        if (telLimpio) existente.telefono = telLimpio;
        if (dirLimpia) existente.direccion = dirLimpia;
        existente.ultimaCompra = new Date().toISOString();
    } else {
        appState.clientes.push({ id: 'cli_' + Date.now(), nombre: nombreLimpio, telefono: telLimpio, direccion: dirLimpia, fechaRegistro: new Date().toISOString(), ultimaCompra: new Date().toISOString() });
    }
    saveData();
}