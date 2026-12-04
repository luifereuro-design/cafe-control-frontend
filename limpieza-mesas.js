// ==========================================================================
// LIMPIEZA AUTOMÁTICA AL ABRIR UNA MESA
// ==========================================================================
(function() {
    // Esperar a que el sistema cargue
    setTimeout(function() {
        // Buscar todos los botones de mesas (que tienen onclick="abrirMesa")
        var mesasGrid = document.getElementById('mesas-grid');
        if (mesasGrid) {
            mesasGrid.addEventListener('click', function(e) {
                var mesaCard = e.target.closest('.mesa-card');
                if (mesaCard) {
                    // Limpiar campos del cliente después de un pequeño delay
                    setTimeout(function() {
                        var nameInput = document.getElementById('customer-name');
                        if (nameInput) nameInput.value = '';
                        
                        var phoneInput = document.getElementById('customer-phone');
                        if (phoneInput) { phoneInput.value = ''; phoneInput.style.display = 'none'; }
                        
                        var addressInput = document.getElementById('customer-address');
                        if (addressInput) { addressInput.value = ''; addressInput.style.display = 'none'; }
                        
                        var checkTel = document.getElementById('check-telefono');
                        if (checkTel) checkTel.checked = false;
                        
                        var checkDir = document.getElementById('check-direccion');
                        if (checkDir) checkDir.checked = false;
                        
                        console.log('✅ Campos de cliente limpiados al abrir mesa');
                    }, 100);
                }
            });
        }
    }, 2000); // Esperar 2 segundos a que el sistema cargue
})();