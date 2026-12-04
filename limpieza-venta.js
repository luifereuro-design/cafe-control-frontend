// ==========================================================================
// LIMPIEZA AUTOMÁTICA DESPUÉS DE CADA VENTA
// ==========================================================================

(function() {
    // Esperar a que el sistema cargue
    setTimeout(function() {
        // Buscar el botón de "Finalizar Venta" (el del modal de cobro)
        var btnFinalizar = document.getElementById('btn-finish-sale');
        if (btnFinalizar) {
            // Clonar el botón para eliminar eventos viejos
            var nuevoBtn = btnFinalizar.cloneNode(true);
            btnFinalizar.parentNode.replaceChild(nuevoBtn, btnFinalizar);
            
            // Asignar un evento de clic que primero limpia y luego finaliza
            nuevoBtn.addEventListener('click', function(e) {
                // Dejar que la función original se ejecute (no interferir)
                // Solo limpiar los campos DESPUÉS de que termine la venta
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
                    
                    console.log('✅ Campos de cliente limpiados después de la venta');
                }, 1000); // Esperar 1 segundo a que la venta termine
            });
            
            console.log('✅ Limpieza post-venta conectada al botón Finalizar Venta');
        } else {
            console.warn('⚠️ No se encontró el botón btn-finish-sale');
        }
    }, 2500); // Esperar 2.5 segundos a que el sistema cargue
})();