// ==========================================================================
// PARCHE DE CAJA (BsF a la fuerza)
// ==========================================================================

// 1. Función que cambia los $ por BsF
function forzarBsFEnCaja() {
    // Cambiar en el contenedor de la caja
    var caja = document.getElementById('caja-estado-container');
    if (caja) {
        caja.querySelectorAll('*').forEach(function(el) {
            if (el.children.length === 0 && el.textContent) {
                if (el.textContent.trim().startsWith('$')) {
                    el.textContent = el.textContent.replace('$', 'BsF ');
                }
            }
        });
    }
    
    // Cambiar en la tabla del historial
    var hist = document.getElementById('tabla-turnos-body');
    if (hist) {
        hist.querySelectorAll('td').forEach(function(td) {
            if (td.textContent.trim().startsWith('$')) {
                td.textContent = td.textContent.replace('$', 'BsF ');
            }
        });
    }
}

// 2. Ejecutar cada vez que se abre la pestaña de Caja
setTimeout(function() {
    var navCaja = document.querySelector('.nav-btn[data-tab="caja"]');
    if (navCaja) {
        navCaja.addEventListener('click', function() {
            setTimeout(forzarBsFEnCaja, 100);
            setTimeout(forzarBsFEnCaja, 500);
            setTimeout(forzarBsFEnCaja, 1000);
        });
    }
    
    // 3. Ejecutar al inicio
    forzarBsFEnCaja();
    
    // 4. ✅ EL CAZADOR: Ejecutar cada 500ms (para que no se escape ninguno)
    setInterval(forzarBsFEnCaja, 500);
    
    console.log('✅ Parche de Caja aplicado (Cazador activado).');
}, 3000);