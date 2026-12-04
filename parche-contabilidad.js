// ==========================================================================
// MÓDULO DE CONTABILIDAD COMPLETO (VERSIÓN FINAL LIMPIA)
// ==========================================================================

// 1. Inicializar las listas si no existen
if (!appState.libroContable) appState.libroContable = [];
if (!appState.cuentasPorCobrar) appState.cuentasPorCobrar = [];
if (!appState.cuentasPorPagar) appState.cuentasPorPagar = [];

// 2. Inyectar el HTML de Contabilidad (solo si no existe)
window.addEventListener('datosListos', function() {
    // Crear el botón en el menú si no existe
   
    if (!document.querySelector('.nav-btn[data-tab="contabilidad"]')) {
        var navTabs = document.querySelector('.nav-tabs');
        if (navTabs) {
            var nuevoBtn = document.createElement('button');
            nuevoBtn.className = 'nav-btn admin-only';
            nuevoBtn.setAttribute('data-tab', 'contabilidad');
            nuevoBtn.innerHTML = '<i class="fa-solid fa-calculator"></i><span>Contabilidad</span>';
            navTabs.appendChild(nuevoBtn);
            
            nuevoBtn.addEventListener('click', function() {
                document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
                document.querySelectorAll('.tab-pane').forEach(function(p) { p.classList.remove('active'); });
                this.classList.add('active');
                var tabElement = document.getElementById('tab-contabilidad');
                if (tabElement) tabElement.classList.add('active');
            });
        }
    }

    // Inyectar la sección de Contabilidad si no existe
    if (!document.getElementById('tab-contabilidad')) {
        var mainContent = document.querySelector('.main-content') || document.body;
        var nuevaSeccion = document.createElement('section');
        nuevaSeccion.id = 'tab-contabilidad';
        nuevaSeccion.className = 'tab-pane';
        nuevaSeccion.innerHTML = `
            <div class="section-container">
                <div class="section-header"><h2><i class="fa-solid fa-calculator"></i> Contabilidad y Finanzas</h2></div>
                <div class="settings-tabs" style="margin-bottom: 20px;">
                    <button class="settings-tab-btn active" data-conta="libro">Libro Diario</button>
                    <button class="settings-tab-btn" data-conta="cobrar">Por Cobrar (AR)</button>
                    <button class="settings-tab-btn" data-conta="pagar">Por Pagar (AP)</button>
                    <button class="settings-tab-btn" data-conta="diagnostico">Diagnóstico</button>
                </div>
                
                <!-- LIBRO DIARIO -->
                <div id="conta-libro" class="conta-pane active">
                    <div class="card">
                        <div class="card-header"><h3>Registrar Movimiento</h3></div>
                        <div class="form-grid" style="grid-template-columns: 1fr 1fr 1fr 1fr auto; align-items: end;">
                            <div class="form-group"><label>Tipo</label><select id="conta-tipo" class="select-input"><option value="Ingreso">Ingreso</option><option value="Egreso">Egreso</option></select></div>
                            <div class="form-group"><label>Concepto *</label><input type="text" id="conta-concepto" placeholder="Ej: Pago de luz"></div>
                            <div class="form-group"><label>Monto (BsF) *</label><input type="number" id="conta-monto" step="0.01" placeholder="0.00"></div>
                            <div class="form-group"><label>Fecha</label><input type="date" id="conta-fecha"></div>
                            <div class="form-group"><button class="btn btn-success" onclick="guardarMovimientoContable()"><i class="fa-solid fa-floppy-disk"></i> Guardar</button></div>
                        </div>
                    </div>
                    <div class="card" style="margin-top: 20px;">
                        <div class="card-header"><h3>Historial de Movimientos</h3></div>
                        <div class="stats-grid" style="margin-bottom: 20px;">
                            <div class="stat-card stat-success"><div class="stat-info"><h3>Ingresos</h3><p class="stat-number" id="conta-total-ingresos">BsF 0.00</p></div></div>
                            <div class="stat-card" style="border-left-color:#ef4444;"><div class="stat-info"><h3>Egresos</h3><p class="stat-number" id="conta-total-egresos">BsF 0.00</p></div></div>
                            <div class="stat-card stat-info"><div class="stat-info"><h3>Balance</h3><p class="stat-number" id="conta-balance">BsF 0.00</p></div></div>
                        </div>
                        <div class="table-responsive"><table class="data-table"><thead><tr><th>Fecha</th><th>Tipo</th><th>Concepto</th><th class="text-right">Monto</th><th>Usuario</th><th>Acciones</th></tr></thead><tbody id="tabla-conta-body"></tbody></table></div>
                    </div>
                </div>

                <!-- CUENTAS POR COBRAR (AR) -->
                <div id="conta-cobrar" class="conta-pane" style="display:none;">
                    <div class="card">
                        <div class="card-header"><h3>Registrar Cuenta por Cobrar</h3></div>
                        <div class="form-grid" style="grid-template-columns: 1fr 1fr 1fr 1fr auto; align-items: end;">
                            <div class="form-group"><label>Cliente / Deudor *</label><input type="text" id="ar-cliente" placeholder="Ej: Restaurante El Perro"></div>
                            <div class="form-group"><label>Monto Total (BsF) *</label><input type="number" id="ar-monto-total" step="0.01" placeholder="0.00"></div>
                            <div class="form-group"><label>Abono Inicial (BsF)</label><input type="number" id="ar-abono-inicial" step="0.01" placeholder="0.00"></div>
                            <div class="form-group"><label>Vencimiento</label><input type="date" id="ar-vencimiento"></div>
                            <div class="form-group"><button class="btn btn-success" onclick="guardarCuentaCobrar()"><i class="fa-solid fa-floppy-disk"></i> Guardar</button></div>
                        </div>
                    </div>
                    <div class="card" style="margin-top: 20px;">
                        <div class="card-header flex-between"><h3>Cuentas por Cobrar Pendientes</h3><div class="stats-pills"><div class="stat-badge danger"><i class="fa-solid fa-exclamation-triangle"></i> <span id="ar-total-pendiente">BsF 0.00</span></div></div></div>
                        <div class="table-responsive">
                            <table class="data-table">
                                <thead><tr><th>Fecha</th><th>Cliente</th><th class="text-right">Monto Total</th><th class="text-right">Abonado</th><th class="text-right">Saldo</th><th>Vencimiento</th><th>Acciones</th></tr></thead>
                                <tbody id="tabla-ar-body"></tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- CUENTAS POR PAGAR (AP) -->
                <div id="conta-pagar" class="conta-pane" style="display:none;">
                    <div class="card">
                        <div class="card-header"><h3>Registrar Cuenta por Pagar</h3></div>
                        <div class="form-grid" style="grid-template-columns: 1fr 1fr 1fr auto; align-items: end;">
                            <div class="form-group"><label>Proveedor / Acreedor *</label><input type="text" id="ap-proveedor" placeholder="Ej: Distribuidora Vet"></div>
                            <div class="form-group"><label>Monto (BsF) *</label><input type="number" id="ap-monto" step="0.01" placeholder="0.00"></div>
                            <div class="form-group"><label>Vencimiento</label><input type="date" id="ap-vencimiento"></div>
                            <div class="form-group"><button class="btn btn-danger" onclick="guardarCuentaPagar()"><i class="fa-solid fa-floppy-disk"></i> Guardar</button></div>
                        </div>
                    </div>
                    <div class="card" style="margin-top: 20px;">
                        <div class="card-header flex-between"><h3>Cuentas por Pagar Pendientes</h3><div class="stats-pills"><div class="stat-badge danger"><i class="fa-solid fa-exclamation-triangle"></i> <span id="ap-total-pendiente">BsF 0.00</span></div></div></div>
                        <div class="table-responsive"><table class="data-table"><thead><tr><th>Fecha</th><th>Proveedor</th><th>Monto</th><th>Vencimiento</th><th>Estado</th><th>Acciones</th></tr></thead><tbody id="tabla-ap-body"></tbody></table></div>
                    </div>
                </div>

                                <!-- DIAGNÓSTICO -->
                <div id="conta-diagnostico" class="conta-pane" style="display:none;">
                    <div class="card">
                        <div class="card-header"><h3>Diagnóstico Financiero (Roger Fields)</h3></div>
                        <div style="margin-bottom: 15px; text-align: right;">
                        <button class="btn btn-primary" onclick="imprimirDiagnostico()">
                        <i class="fa-solid fa-print"></i> Imprimir Reporte
                        </button>
                        </div>
                        <div class="stats-grid" style="grid-template-columns: 1fr 1fr; gap: 20px;">
                            <div class="stat-card stat-success">
                                <div class="stat-info"><h3>Ingresos Totales</h3><p class="stat-number" id="diag-ingresos">BsF 0.00</p></div>
                            </div>
                            <div class="stat-card" style="border-left-color:#ef4444;">
                                <div class="stat-info"><h3>Costos Totales</h3><p class="stat-number" id="diag-costos">BsF 0.00</p></div>
                            </div>
                            <div class="stat-card stat-info">
                                <div class="stat-info"><h3>Utilidad Bruta</h3><p class="stat-number" id="diag-utilidad">BsF 0.00</p></div>
                            </div>
                            <div class="stat-card" style="border-left-color:#f59e0b;">
                                <div class="stat-info"><h3>Margen de Utilidad</h3><p class="stat-number" id="diag-margen">0.00%</p></div>
                            </div>
                        </div>
                        <div id="diag-alerta" style="margin-top:20px; padding:15px; border-radius:8px; display:none;"></div>
                        <div style="margin-top:20px; font-size:0.85rem; color:#9ca3af;">
                            <p><strong>Nota:</strong> Este diagnóstico se basa en los datos del Libro Diario y las ventas registradas en el sistema.</p>
                            <ul style="margin-top:10px; padding-left:20px;">
                                <li><strong>Ingresos Totales:</strong> Suma de todas las ventas + ingresos manuales.</li>
                                <li><strong>Costos Totales:</strong> Costo de los productos vendidos + egresos manuales.</li>
                                <li><strong>Utilidad Bruta:</strong> Ingresos - Costos.</li>
                                <li><strong>Margen:</strong> (Utilidad / Ingresos) * 100.</li>
                                </ul>
                        </div>      <!-- Cierra el div de la nota -->
                    </div>          <!-- Cierra el card -->
                </div>              <!-- Cierra el conta-diagnostico -->
            </div>                  <!-- Cierra el section-container -->
        `;
        
        mainContent.appendChild(nuevaSeccion);
    }
    // Conectar los botones de las sub-pestañas
    document.querySelectorAll('.settings-tab-btn[data-conta]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            var tab = this.dataset.conta;
            // Ocultar todos los paneles
            document.querySelectorAll('.conta-pane').forEach(function(p) { p.style.display = 'none'; });
            // Mostrar el panel correcto
            var panel = document.getElementById('conta-' + tab);
            if (panel) panel.style.display = 'block';
            // Actualizar botones
            document.querySelectorAll('.settings-tab-btn').forEach(function(b) { b.classList.remove('active'); });
            this.classList.add('active');
        });
    });

    // Establecer fecha de hoy
    var fechaInput = document.getElementById('conta-fecha');
    if (fechaInput) fechaInput.value = new Date().toISOString().split('T')[0];

    // Renderizar las tablas
    renderLibroContable();
    renderCuentasCobrar();
    renderCuentasPagar();

    console.log('✅ Módulo de Contabilidad cargado (versión limpia).');
}, 3000);

// ==========================================================================
// FUNCIONES DEL MÓDULO
// ==========================================================================

function renderLibroContable() {
    var tbody = document.getElementById('tabla-conta-body');
    if (!tbody) return;
    if (!appState.libroContable) appState.libroContable = [];
    var filtered = appState.libroContable;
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

function eliminarMovimientoContable(id) {
    if (!confirm('¿Eliminar este movimiento?')) return;
    appState.libroContable = appState.libroContable.filter(function(mov) { return mov.id !== id; });
    saveData();
    renderLibroContable();
}

function renderCuentasCobrar() {
    var tbody = document.getElementById('tabla-ar-body');
    if (!tbody) return;
    if (!appState.cuentasPorCobrar) appState.cuentasPorCobrar = [];
    var pendientes = appState.cuentasPorCobrar.filter(function(c) { return c.estado === 'Pendiente'; });
    var totalPendiente = 0;
    pendientes.forEach(function(c) { totalPendiente += c.saldo; });
    if (document.getElementById('ar-total-pendiente')) document.getElementById('ar-total-pendiente').textContent = 'BsF ' + totalPendiente.toFixed(2);
    if (pendientes.length === 0) { tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:20px; color:#9ca3af;">No hay cuentas por cobrar pendientes</td></tr>'; return; }
    var html = '';
    pendientes.forEach(function(c) {
        var vencida = c.vencimiento && new Date(c.vencimiento) < new Date();
        var color = vencida ? '#ef4444' : '#f59e0b';
        var texto = vencida ? 'Vencida' : 'Pendiente';
        html += '<tr><td>' + c.fecha + '</td><td><strong>' + c.cliente + '</strong></td><td class="text-right">BsF ' + c.montoTotal.toFixed(2) + '</td><td class="text-right" style="color:#10b981;">BsF ' + c.abonado.toFixed(2) + '</td><td class="text-right" style="color:#ef4444; font-weight:bold;">BsF ' + c.saldo.toFixed(2) + '</td><td>' + (c.vencimiento || '-') + '</td><td><button class="btn btn-success btn-icon" style="width:30px;height:30px;margin-right:5px" onclick="abonarCuenta(\'' + c.id + '\')" title="Abonar"><i class="fa-solid fa-money-bill"></i></button><button class="btn btn-info btn-icon" style="width:30px;height:30px" onclick="generarReporteCliente(\'' + c.cliente + '\')" title="Reporte"><i class="fa-solid fa-file-invoice"></i></button></td></tr>';
    });
    tbody.innerHTML = html;
}

function guardarCuentaCobrar() {
    if (!appState.cuentasPorCobrar) appState.cuentasPorCobrar = [];
    var cliente = document.getElementById('ar-cliente').value.trim();
    var montoTotal = parseFloat(document.getElementById('ar-monto-total').value);
    var abonoInicial = parseFloat(document.getElementById('ar-abono-inicial').value) || 0;
    var vencimiento = document.getElementById('ar-vencimiento').value;
    if (!cliente || !montoTotal || montoTotal <= 0) { alert('El cliente y un monto total mayor a 0 son obligatorios.'); return; }
    if (abonoInicial > montoTotal) { alert('El abono inicial no puede ser mayor que el monto total.'); return; }
    var saldo = montoTotal - abonoInicial;
    appState.cuentasPorCobrar.push({ id: 'ar_' + Date.now(), fecha: new Date().toISOString().split('T')[0], cliente: cliente, montoTotal: montoTotal, abonado: abonoInicial, saldo: saldo, vencimiento: vencimiento || '', estado: saldo === 0 ? 'Pagada' : 'Pendiente', fechaRegistro: new Date().toISOString() });
    if (abonoInicial > 0) {
        if (!appState.libroContable) appState.libroContable = [];
        appState.libroContable.push({ id: 'mov_' + Date.now(), fecha: new Date().toISOString().split('T')[0], tipo: 'Ingreso', concepto: 'Abono inicial: ' + cliente, monto: abonoInicial, usuario: currentUser ? currentUser.name : 'Admin', fechaRegistro: new Date().toISOString() });
    }
    saveData();
    document.getElementById('ar-cliente').value = '';
    document.getElementById('ar-monto-total').value = '';
    document.getElementById('ar-abono-inicial').value = '';
    document.getElementById('ar-vencimiento').value = '';
    renderCuentasCobrar();
    renderLibroContable();
    alert('✅ Cuenta por cobrar registrada. Saldo: BsF ' + saldo.toFixed(2));
}

function abonarCuenta(id) {
    var cuenta = null;
    for (var i = 0; i < appState.cuentasPorCobrar.length; i++) {
        if (appState.cuentasPorCobrar[i].id === id) { cuenta = appState.cuentasPorCobrar[i]; break; }
    }
    if (!cuenta) return;
    var monto = parseFloat(prompt('Monto del abono (Saldo actual: BsF ' + cuenta.saldo.toFixed(2) + '):', ''));
    if (isNaN(monto) || monto <= 0) { alert('Monto inválido.'); return; }
    if (monto > cuenta.saldo) { alert('El abono no puede ser mayor al saldo.'); return; }
    cuenta.abonado += monto;
    cuenta.saldo -= monto;
    if (cuenta.saldo === 0) { cuenta.estado = 'Pagada'; cuenta.fechaCobro = new Date().toISOString(); }
    if (!appState.libroContable) appState.libroContable = [];
    appState.libroContable.push({ id: 'mov_' + Date.now(), fecha: new Date().toISOString().split('T')[0], tipo: 'Ingreso', concepto: 'Abono: ' + cuenta.cliente, monto: monto, usuario: currentUser ? currentUser.name : 'Admin', fechaRegistro: new Date().toISOString() });
    saveData();
    renderCuentasCobrar();
    renderLibroContable();
    alert('✅ Abono registrado. Nuevo saldo: BsF ' + cuenta.saldo.toFixed(2));
}

function generarReporteCliente(clienteNombre) {
    if (!appState.cuentasPorCobrar) return;
    var cuentas = appState.cuentasPorCobrar.filter(function(c) { return c.cliente.toLowerCase() === clienteNombre.toLowerCase(); });
    if (cuentas.length === 0) { alert('No hay cuentas para este cliente.'); return; }
    var totalMonto = 0, totalAbonado = 0, totalSaldo = 0;
    cuentas.forEach(function(c) { totalMonto += c.montoTotal; totalAbonado += c.abonado; totalSaldo += c.saldo; });
    var ventana = window.open('', 'ReporteCliente', 'width=900,height=800');
    if (!ventana) { alert('Permite ventanas emergentes'); return; }
    var html = '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Reporte - ' + clienteNombre + '</title>';
    html += '<style>body{font-family:Arial,sans-serif;padding:40px;color:#333;background:#fff;}.header{text-align:center;border-bottom:2px solid #f59e0b;padding-bottom:20px;margin-bottom:30px;}.header h1{color:#d97706;margin:0;font-size:28px;}.header p{margin:5px 0;color:#64748b;}.resumen{display:flex;justify-content:space-between;gap:20px;margin-bottom:30px;}.resumen-card{flex:1;padding:15px;border-radius:8px;text-align:center;border:1px solid #ddd;}.resumen-card .label{font-size:12px;color:#666;text-transform:uppercase;}.resumen-card .valor{font-size:20px;font-weight:bold;margin-top:5px;}table{width:100%;border-collapse:collapse;margin-top:10px;font-size:12px;}th{background:#1f2937;color:#fff;padding:10px;text-align:left;}td{padding:8px;border-bottom:1px solid #ddd;}tr:nth-child(even){background:#f9f9f9;}.total-row{font-weight:bold;background:#fef3c7 !important;border-top:2px solid #f59e0b;}.text-right{text-align:right;}.text-success{color:#10b981;}.text-danger{color:#ef4444;}.footer{text-align:center;margin-top:40px;font-size:12px;color:#94a3b8;}@media print{body{padding:0;}.no-print{display:none;}}</style></head><body>';
    html += '<div class="no-print" style="text-align:center;margin-bottom:20px;"><button onclick="window.print()" style="padding:10px 20px;background:#3b82f6;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:16px;">🖨️ Imprimir</button></div>';
    html += '<div class="header"><h1>🐾 Café Control</h1><p>Reporte de Cuentas por Cobrar por Cliente</p><p><strong>Cliente:</strong> ' + clienteNombre + '</p><p><strong>Generado:</strong> ' + new Date().toLocaleString('es-MX') + '</p></div>';
    html += '<div class="resumen"><div class="resumen-card" style="background:#eff6ff;"><div class="label">Monto Total</div><div class="valor" style="color:#3b82f6;">BsF ' + totalMonto.toFixed(2) + '</div></div><div class="resumen-card" style="background:#f0fdf4;"><div class="label">Total Abonado</div><div class="valor" style="color:#10b981;">BsF ' + totalAbonado.toFixed(2) + '</div></div><div class="resumen-card" style="background:#fef2f2;"><div class="label">Saldo Pendiente</div><div class="valor" style="color:#ef4444;">BsF ' + totalSaldo.toFixed(2) + '</div></div></div>';
    html += '<h3 style="color:#333;border-bottom:2px solid #f59e0b;padding-bottom:5px;">Detalle de Cuentas</h3><table><thead><tr><th>Fecha</th><th class="text-right">Monto Total</th><th class="text-right">Abonado</th><th class="text-right">Saldo</th><th>Vencimiento</th><th>Estado</th></tr></thead><tbody>';
    cuentas.forEach(function(c) {
        var estadoColor = c.estado === 'Pagada' ? '#10b981' : (c.vencimiento && new Date(c.vencimiento) < new Date() ? '#ef4444' : '#f59e0b');
        var estadoTexto = c.estado === 'Pagada' ? 'Pagada' : (c.vencimiento && new Date(c.vencimiento) < new Date() ? 'Vencida' : 'Pendiente');
        html += '<tr><td>' + c.fecha + '</td><td class="text-right">BsF ' + c.montoTotal.toFixed(2) + '</td><td class="text-right text-success">BsF ' + c.abonado.toFixed(2) + '</td><td class="text-right text-danger">BsF ' + c.saldo.toFixed(2) + '</td><td>' + (c.vencimiento || '-') + '</td><td style="color:' + estadoColor + ';font-weight:bold;">' + estadoTexto + '</td></tr>';
    });
    html += '<tr class="total-row"><td>TOTALES</td><td class="text-right">BsF ' + totalMonto.toFixed(2) + '</td><td class="text-right text-success">BsF ' + totalAbonado.toFixed(2) + '</td><td class="text-right text-danger">BsF ' + totalSaldo.toFixed(2) + '</td><td colspan="2"></td></tr></tbody></table>';
    html += '<div class="footer"><p>Generado por Café Control - ' + new Date().toLocaleString('es-MX') + '</p></div></body></html>';
    ventana.document.write(html);
    ventana.document.close();
}

function renderCuentasPagar() {
    var tbody = document.getElementById('tabla-ap-body');
    if (!tbody) return;
    if (!appState.cuentasPorPagar) appState.cuentasPorPagar = [];
    var pendientes = appState.cuentasPorPagar.filter(function(c) { return c.estado === 'Pendiente'; });
    var totalPendiente = 0;
    pendientes.forEach(function(c) { totalPendiente += c.monto; });
    if (document.getElementById('ap-total-pendiente')) document.getElementById('ap-total-pendiente').textContent = 'BsF ' + totalPendiente.toFixed(2);
    if (pendientes.length === 0) { tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#9ca3af;">No hay cuentas por pagar pendientes</td></tr>'; return; }
    var html = '';
    pendientes.forEach(function(c) {
        var vencida = c.vencimiento && new Date(c.vencimiento) < new Date();
        var color = vencida ? '#ef4444' : '#f59e0b';
        var texto = vencida ? 'Vencida' : 'Pendiente';
        html += '<tr><td>' + c.fecha + '</td><td><strong>' + c.proveedor + '</strong></td><td>BsF ' + c.monto.toFixed(2) + '</td><td>' + (c.vencimiento || '-') + '</td><td><span style="color:' + color + ';font-weight:bold">' + texto + '</span></td><td><button class="btn btn-success btn-icon" style="width:30px;height:30px" onclick="marcarPagada(\'' + c.id + '\')"><i class="fa-solid fa-check"></i></button></td></tr>';
    });
    tbody.innerHTML = html;
}

function guardarCuentaPagar() {
    if (!appState.cuentasPorPagar) appState.cuentasPorPagar = [];
    var proveedor = document.getElementById('ap-proveedor').value.trim();
    var monto = parseFloat(document.getElementById('ap-monto').value);
    var vencimiento = document.getElementById('ap-vencimiento').value;
    if (!proveedor || !monto || monto <= 0) { alert('El proveedor y un monto mayor a 0 son obligatorios.'); return; }
    appState.cuentasPorPagar.push({ id: 'ap_' + Date.now(), fecha: new Date().toISOString().split('T')[0], proveedor: proveedor, monto: monto, vencimiento: vencimiento || '', estado: 'Pendiente', fechaRegistro: new Date().toISOString() });
    saveData();
    document.getElementById('ap-proveedor').value = '';
    document.getElementById('ap-monto').value = '';
    document.getElementById('ap-vencimiento').value = '';
    renderCuentasPagar();
    alert('✅ Cuenta por pagar registrada.');
}

function marcarPagada(id) {
    if (!confirm('¿Marcar esta cuenta como pagada?')) return;
    for (var i = 0; i < appState.cuentasPorPagar.length; i++) {
        if (appState.cuentasPorPagar[i].id === id) {
            appState.cuentasPorPagar[i].estado = 'Pagada';
            appState.cuentasPorPagar[i].fechaPago = new Date().toISOString();
            if (!appState.libroContable) appState.libroContable = [];
            appState.libroContable.push({ id: 'mov_' + Date.now(), fecha: new Date().toISOString().split('T')[0], tipo: 'Egreso', concepto: 'Pago: ' + appState.cuentasPorPagar[i].proveedor, monto: appState.cuentasPorPagar[i].monto, usuario: currentUser ? currentUser.name : 'Admin', fechaRegistro: new Date().toISOString() });
            break;
        }
    }
    saveData();
    renderCuentasPagar();
    renderLibroContable();
    alert('✅ Cuenta pagada.');
}

// ==========================================================================
// FUNCIÓN PARA IMPRIMIR EL DIAGNÓSTICO FINANCIERO
// ==========================================================================
function imprimirDiagnostico() {
    // 1. Recalcular los datos
    var totalVentas = 0;
    if (appState.salesHistory) {
        appState.salesHistory.forEach(function(v) { totalVentas += parseFloat(v.total) || 0; });
    }
    var totalIngresosManuales = 0;
    if (appState.libroContable) {
        appState.libroContable.forEach(function(mov) { if (mov.tipo === 'Ingreso') totalIngresosManuales += mov.monto; });
    }
    var ingresosTotales = totalVentas + totalIngresosManuales;

    var costoVentas = 0;
    if (appState.salesHistory) {
        appState.salesHistory.forEach(function(v) { costoVentas += parseFloat(v.costoTotal) || 0; });
    }
    var totalEgresosManuales = 0;
    if (appState.libroContable) {
        appState.libroContable.forEach(function(mov) { if (mov.tipo === 'Egreso') totalEgresosManuales += mov.monto; });
    }
    var costosTotales = costoVentas + totalEgresosManuales;

    var utilidadBruta = ingresosTotales - costosTotales;
    var margen = ingresosTotales > 0 ? (utilidadBruta / ingresosTotales) * 100 : 0;

    // 2. Abrir ventana de impresión
    var ventana = window.open('', 'ReporteDiagnostico', 'width=900,height=800');
    if (!ventana) { alert('Permite ventanas emergentes'); return; }

    // 3. Generar HTML del reporte
    var html = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>Diagnóstico Financiero - Café Control</title>
            <style>
                body { font-family: 'Arial', sans-serif; padding: 40px; color: #333; background: #fff; }
                .header { text-align: center; border-bottom: 2px solid #f59e0b; padding-bottom: 20px; margin-bottom: 30px; }
                .header h1 { color: #d97706; margin: 0; font-size: 28px; }
                .header p { margin: 5px 0; color: #64748b; }
                .resumen { display: flex; justify-content: space-between; gap: 20px; margin-bottom: 30px; flex-wrap: wrap; }
                .resumen-card { flex: 1; min-width: 200px; padding: 20px; border-radius: 8px; text-align: center; border: 1px solid #ddd; }
                .resumen-card .label { font-size: 12px; color: #666; text-transform: uppercase; }
                .resumen-card .valor { font-size: 24px; font-weight: bold; margin-top: 5px; }
                .alerta { padding: 15px; border-radius: 8px; margin-bottom: 20px; text-align: center; font-weight: bold; }
                .alerta-roja { background: #fef2f2; border: 1px solid #ef4444; color: #ef4444; }
                .alerta-amarilla { background: #fefce8; border: 1px solid #f59e0b; color: #f59e0b; }
                .alerta-verde { background: #f0fdf4; border: 1px solid #10b981; color: #10b981; }
                .explicacion { background: #f8fafc; padding: 20px; border-radius: 8px; font-size: 13px; line-height: 1.6; color: #475569; }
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
                <h1>📊 Diagnóstico Financiero</h1>
                <p>Café Control - Sistema POS</p>
                <p>Generado: ${new Date().toLocaleString('es-MX')}</p>
            </div>

            <div class="resumen">
                <div class="resumen-card" style="background:#f0fdf4;">
                    <div class="label">Ingresos Totales</div>
                    <div class="valor" style="color:#10b981;">BsF ${ingresosTotales.toFixed(2)}</div>
                </div>
                <div class="resumen-card" style="background:#fef2f2;">
                    <div class="label">Costos Totales</div>
                    <div class="valor" style="color:#ef4444;">BsF ${costosTotales.toFixed(2)}</div>
                </div>
                <div class="resumen-card" style="background:#eff6ff;">
                    <div class="label">Utilidad Bruta</div>
                    <div class="valor" style="color:${utilidadBruta >= 0 ? '#3b82f6' : '#ef4444'};">BsF ${utilidadBruta.toFixed(2)}</div>
                </div>
                <div class="resumen-card" style="background:#fffbeb;">
                    <div class="label">Margen de Utilidad</div>
                    <div class="valor" style="color:${margen >= 0 ? '#f59e0b' : '#ef4444'};">${margen.toFixed(2)}%</div>
                </div>
            </div>

            ${margen < 0 ? '<div class="alerta alerta-roja">⚠️ ALERTA: Tu negocio está operando con PÉRDIDAS. Revisa tus costos y precios.</div>' : ''}
            ${margen >= 0 && margen < 10 ? '<div class="alerta alerta-amarilla">⚠️ PRECAUCIÓN: Tu margen de utilidad es bajo. Considera ajustar precios o reducir costos.</div>' : ''}
            ${margen >= 10 ? '<div class="alerta alerta-verde">✅ FELICIDADES: Tu negocio tiene un margen saludable.</div>' : ''}

            <div class="explicacion">
                <h3 style="margin-top: 0; color: #1e3a8a;">¿Cómo se calculan estos números?</h3>
                <p><strong>Ingresos Totales:</strong> Suma de todas las ventas registradas + ingresos manuales del Libro Diario.</p>
                <p><strong>Costos Totales:</strong> Costo de los productos vendidos (COGS) + egresos manuales del Libro Diario.</p>
                <p><strong>Utilidad Bruta:</strong> Ingresos Totales - Costos Totales.</p>
                <p><strong>Margen:</strong> (Utilidad Bruta / Ingresos Totales) * 100.</p>
                <p style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #e2e8f0;"><em>Método de análisis basado en las recomendaciones de Roger Fields, CPA.</em></p>
            </div>

            <div class="footer">
                <p>Generado por Café Control - ${new Date().toLocaleString('es-MX')}</p>
            </div>
        </body>
        </html>
    `;

    ventana.document.write(html);
    ventana.document.close();
}