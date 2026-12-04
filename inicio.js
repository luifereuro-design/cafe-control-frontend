// ==========================================================================
// ARCHIVO DE ARRANQUE FINAL - SE EJECUTA AL FINAL DE TODO
// ==========================================================================

window.addEventListener('load', function() {
    console.log('🚀 Ejecutando arranque final...');
    
    // 1. Actualizar la visibilidad de los menús
    if (typeof actualizarMenuMesas === 'function') {
        actualizarMenuMesas();
    }
    
    var tipo = localStorage.getItem('CAFE_CONTROL_TIPO_NEGOCIO');
    var negociosConMeseros = ['restaurante', 'cafeteria', 'pizzeria', 'panaderia', 'heladeria'];
    
    // 2. Ocultar la pestaña de meseros en configuración si no es restaurante
    if (negociosConMeseros.indexOf(tipo) === -1) {
        var tabMeseros = document.getElementById('settings-tab-meseros');
        if (tabMeseros) tabMeseros.style.display = 'none';
    }
    
    // 3. ✅ ACTIVAR EL SELECTOR DE MESA/DOMICILIO EN EL POS PARA TODOS LOS NEGOCIOS
    var orderTypeSelector = document.querySelector('.order-type-selector');
    if (orderTypeSelector) {
        orderTypeSelector.style.display = 'grid'; // Mostrarlo siempre
        console.log('✅ Selector de Mesa/Domicilio activado en el POS');
    }
    
    // 4. ✅ SI EL NEGOCIO NO ES RESTAURANTE, OCULTAMOS LA OPCIÓN "EN MESA" (opcional)
    // (Esto es por si quieres que en ferretería solo salga "Domicilio")
    if (negociosConMeseros.indexOf(tipo) === -1) {
        var radioMesa = document.querySelector('input[name="order-type"][value="Mesa"]');
        if (radioMesa) {
            var parentLabel = radioMesa.closest('.radio-option');
            if (parentLabel) parentLabel.style.display = 'none';
        }
        
        // Y forzamos que la opción "Domicilio" esté seleccionada por defecto
        var radioDomicilio = document.querySelector('input[name="order-type"][value="Domicilio"]');
        if (radioDomicilio) {
            radioDomicilio.checked = true;
            // Simular el clic para que el sistema sepa que es domicilio
            if (typeof activarModoDomicilio === 'function') {
                activarModoDomicilio();
            }
        }
        console.log('✅ Negocio sin mesas: mostrando solo Domicilio');
    }
});