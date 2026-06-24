// --- BASE DE DATOS Y ESTADO DE LA APLICACIÓN ---
let appState = {
  orders: [],
  catalog: [],
  activeTab: 'inicio',
  orderFilter: 'todos',
  searchQuery: '',
  editingOrderId: null,
  editingCostId: null,
  editingCatalogId: null
};

// Carga inicial desde LocalStorage
function loadData() {
  const localOrders = localStorage.getItem('susana_orders');
  const localCatalog = localStorage.getItem('susana_catalog');
  
  if (localOrders) {
    appState.orders = JSON.parse(localOrders);
  } else {
    // Datos semilla para demostración
    appState.orders = [
      {
        id: '1',
        clientName: 'María Gómez',
        clientPhone: '555-0129',
        type: 'Vestido de Fiesta',
        status: 'proceso',
        deadline: getFutureDate(5),
        measures: { busto: '95', cintura: '75', cadera: '102', largo: '145' },
        notes: 'Tela satinada color verde esmeralda. Requiere forro.',
        costs: [
          { id: 'c1', name: 'Tela raso', value: 800 },
          { id: 'c2', name: 'Forro y tul', value: 350 },
          { id: 'c3', name: 'Cierre invisible', value: 80 }
        ],
        labor: 1500,
        profitPercent: 40,
        calculatedPrice: 0 // Se calculará dinámicamente
      },
      {
        id: '2',
        clientName: 'Laura Peralta',
        clientPhone: '555-9876',
        type: 'Dobladillo Jeans',
        status: 'pendiente',
        deadline: getFutureDate(2),
        measures: { largo: '92' },
        notes: 'Hacer ruedo original.',
        costs: [],
        labor: 300,
        profitPercent: 0,
        calculatedPrice: 300
      }
    ];
    saveOrdersToStorage();
  }

  if (localCatalog) {
    appState.catalog = JSON.parse(localCatalog);
  } else {
    // Catálogo semilla para demostración
    appState.catalog = [
      { id: 'cat1', name: 'Dobladillo Simple', category: 'arreglo', price: 300 },
      { id: 'cat2', name: 'Cambio de Cierre Pantalón', category: 'arreglo', price: 400 },
      { id: 'cat3', name: 'Ajuste Saco / Blazer', category: 'arreglo', price: 1500 },
      { id: 'cat4', name: 'Confección Falda Simple', category: 'confeccion', price: 2500 },
      { id: 'cat5', name: 'Confección Vestido Diario', category: 'confeccion', price: 5000 }
    ];
    saveCatalogToStorage();
  }
}

// Guardar en Storage
function saveOrdersToStorage() {
  localStorage.setItem('susana_orders', JSON.stringify(appState.orders));
}

function saveCatalogToStorage() {
  localStorage.setItem('susana_catalog', JSON.stringify(appState.catalog));
}

// Auxiliar para fechas de ejemplo
function getFutureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
}

// --- CÁLCULO DE COSTOS, GANANCIAS Y PRECIOS ---
function calculateOrderPrice(order) {
  const totalCosts = order.costs.reduce((sum, item) => sum + Number(item.value), 0);
  const labor = Number(order.labor || 0);
  const profitPct = Number(order.profitPercent || 0);
  
  // Ganancia es el porcentaje aplicado a la suma de los costos y el valor del trabajo
  const subtotal = totalCosts + labor;
  const profitVal = subtotal * (profitPct / 100);
  const finalPrice = subtotal + profitVal;

  return {
    totalCosts: totalCosts,
    labor: labor,
    profitAmount: profitVal,
    finalPrice: Math.round(finalPrice)
  };
}

// --- COMPONENTES Y VISTAS (RENDERERS) ---

// Cambiar de Pestaña (Tab)
function switchTab(tabId) {
  appState.activeTab = tabId;
  
  // Actualizar clases activas en botones
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });

  // Mostrar contenedor correspondiente
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.toggle('active', content.id === `tab-${tabId}`);
  });

  // Recargar datos en la pestaña abierta
  renderTabContent(tabId);
}

function renderTabContent(tabId) {
  switch (tabId) {
    case 'inicio':
      renderDashboard();
      break;
    case 'pedidos':
      renderOrdersList();
      break;
    case 'catalogo':
      renderCatalogList();
      break;
    case 'config':
      // No requiere render dinámico complejo por ahora, ya está en el HTML
      break;
  }
}

// 1. Renderizar Inicio (Dashboard)
function renderDashboard() {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // Estadísticas del mes actual
  let totalFacturado = 0;
  let totalGastos = 0;
  let totalGanancias = 0;
  let pedidosTerminadosMes = 0;

  appState.orders.forEach(order => {
    // Calculamos para pedidos entregados o terminados en el mes actual
    const calculations = calculateOrderPrice(order);
    
    // Si fue entregado/terminado en el mes actual
    // Para simplificar, si está registrado en el sistema, lo promediamos en las estadísticas globales
    totalFacturado += calculations.finalPrice;
    totalGastos += calculations.totalCosts;
    totalGanancias += (calculations.labor + calculations.profitAmount);
    if (order.status === 'terminado' || order.status === 'entregado') {
      pedidosTerminadosMes++;
    }
  });

  document.getElementById('dash-facturado').innerText = `$${Math.round(totalFacturado)}`;
  document.getElementById('dash-gastos').innerText = `$${Math.round(totalGastos)}`;
  document.getElementById('dash-ganancias').innerText = `$${Math.round(totalGanancias)}`;
  document.getElementById('dash-terminados-count').innerText = `${pedidosTerminadosMes} trabajos`;

  // Entregas urgentes / próximas (pedidos con fecha futura/cercana y que no estén entregados)
  const pendingOrders = appState.orders
    .filter(o => o.status !== 'entregado')
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 3); // top 3 próximos

  const urgentList = document.getElementById('dashboard-urgent-list');
  
  if (pendingOrders.length === 0) {
    urgentList.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke-width="2" stroke="currentColor" fill="none"/></svg>
        <p class="empty-state-title">¡Todo al día!</p>
        <p class="empty-state-desc">No hay pedidos pendientes de entrega.</p>
      </div>
    `;
    return;
  }

  urgentList.innerHTML = pendingOrders.map(order => {
    const calc = calculateOrderPrice(order);
    const dateFormatted = formatDate(order.deadline);
    const statusBadge = getStatusBadge(order.status);
    return `
      <div class="order-card" onclick="openOrderDetails('${order.id}')">
        <div class="order-header">
          <div>
            <div class="order-client">${order.clientName}</div>
            <div class="order-type">${order.type}</div>
          </div>
          ${statusBadge}
        </div>
        <div class="order-meta-grid">
          <div class="meta-item">
            <span class="meta-label">Entrega</span>
            <span class="meta-value">${dateFormatted}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Precio Final</span>
            <span class="meta-value price">$${calc.finalPrice}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// 2. Renderizar Pestaña de Pedidos
function renderOrdersList() {
  const searchInput = document.getElementById('search-orders').value.toLowerCase();
  
  let filtered = appState.orders;

  // Filtrado por Pestaña de Estado (todos, pendiente, proceso, terminado, entregado)
  if (appState.orderFilter !== 'todos') {
    filtered = filtered.filter(o => o.status === appState.orderFilter);
  }

  // Filtrado por buscador (nombre cliente o tipo prenda)
  if (searchInput) {
    filtered = filtered.filter(o => 
      o.clientName.toLowerCase().includes(searchInput) ||
      o.type.toLowerCase().includes(searchInput)
    );
  }

  const listContainer = document.getElementById('orders-list');

  if (filtered.length === 0) {
    listContainer.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24"><path d="M9.663 17h4.673M12 3v1m6.364.364l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 113.536 0V21h2v-2.757z" stroke-width="1.5" stroke="currentColor" fill="none"/></svg>
        <p class="empty-state-title">No hay pedidos</p>
        <p class="empty-state-desc">Usa el botón "+" abajo a la derecha para agregar tu primer pedido.</p>
      </div>
    `;
    return;
  }

  listContainer.innerHTML = filtered.map(order => {
    const calc = calculateOrderPrice(order);
    const dateFormatted = formatDate(order.deadline);
    const statusBadge = getStatusBadge(order.status);
    return `
      <div class="order-card" onclick="openOrderDetails('${order.id}')">
        <div class="order-header">
          <div>
            <div class="order-client">${order.clientName}</div>
            <div class="order-type">${order.type}</div>
          </div>
          ${statusBadge}
        </div>
        <div class="order-meta-grid">
          <div class="meta-item">
            <span class="meta-label">Entrega</span>
            <span class="meta-value">${dateFormatted}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Valor sugerido</span>
            <span class="meta-value price">$${calc.finalPrice}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// 3. Renderizar Catálogo de Referencias
function renderCatalogList() {
  const listContainer = document.getElementById('catalog-list');

  if (appState.catalog.length === 0) {
    listContainer.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke-width="1.5" stroke="currentColor" fill="none"/></svg>
        <p class="empty-state-title">Catálogo Vacío</p>
        <p class="empty-state-desc">Registra tus precios de referencia para cargarlos rápidamente en los pedidos.</p>
      </div>
    `;
    return;
  }

  listContainer.innerHTML = appState.catalog.map(item => `
    <div class="catalog-item" onclick="openEditCatalogModal('${item.id}')" style="cursor: pointer;">
      <div class="catalog-item-info">
        <span class="catalog-item-name">${item.name}</span>
        <span class="catalog-item-category">${item.category === 'arreglo' ? 'Arreglo / Costura' : 'Confección'}</span>
      </div>
      <div class="catalog-item-price">$${item.price}</div>
    </div>
  `).join('');
}

// --- MODALES Y ACCIONES ---

// Abrir modal de Nuevo Pedido
function openNewOrderModal() {
  appState.editingOrderId = null;
  appState.editingCostId = null;
  document.getElementById('modal-order-title').innerText = 'Nuevo Pedido';
  
  // Limpiar campos
  document.getElementById('order-client-name').value = '';
  document.getElementById('order-client-phone').value = '';
  document.getElementById('order-type').value = '';
  document.getElementById('order-status').value = 'pendiente';
  document.getElementById('order-deadline').value = getFutureDate(7);
  document.getElementById('order-notes').value = '';
  
  // Limpiar medidas
  document.getElementById('measure-busto').value = '';
  document.getElementById('measure-cintura').value = '';
  document.getElementById('measure-cadera').value = '';
  document.getElementById('measure-talle-del').value = '';
  document.getElementById('measure-talle-esp').value = '';
  document.getElementById('measure-largo').value = '';

  // Inicializar Calculadora del pedido
  appState.currentEditingCosts = [];
  appState.currentEditingLabor = 0;
  appState.currentEditingProfit = 50; // por defecto 50%

  renderOrderCalculator();
  openOverlay('modal-order-overlay');
}

// Abrir detalle o editar un pedido existente
function openOrderDetails(orderId) {
  const order = appState.orders.find(o => o.id === orderId);
  if (!order) return;

  appState.editingOrderId = orderId;
  appState.editingCostId = null;
  document.getElementById('modal-order-title').innerText = 'Editar Pedido';

  // Llenar campos
  document.getElementById('order-client-name').value = order.clientName;
  document.getElementById('order-client-phone').value = order.clientPhone || '';
  document.getElementById('order-type').value = order.type;
  document.getElementById('order-status').value = order.status;
  document.getElementById('order-deadline').value = order.deadline;
  document.getElementById('order-notes').value = order.notes || '';

  // Llenar medidas
  document.getElementById('measure-busto').value = order.measures?.busto || '';
  document.getElementById('measure-cintura').value = order.measures?.cintura || '';
  document.getElementById('measure-cadera').value = order.measures?.cadera || '';
  document.getElementById('measure-talle-del').value = order.measures?.talleDel || '';
  document.getElementById('measure-talle-esp').value = order.measures?.talleEsp || '';
  document.getElementById('measure-largo').value = order.measures?.largo || '';

  // Inicializar Calculadora
  appState.currentEditingCosts = JSON.parse(JSON.stringify(order.costs || [])); // copia profunda
  appState.currentEditingLabor = order.labor || 0;
  appState.currentEditingProfit = order.profitPercent || 0;

  renderOrderCalculator();
  openOverlay('modal-order-overlay');
}

// Actualizar vista de la calculadora integrada en el modal
function renderOrderCalculator() {
  const costList = document.getElementById('calc-costs-list');
  const costs = appState.currentEditingCosts;
  
  if (costs.length === 0) {
    costList.innerHTML = '<div style="text-align:center; padding:10px; font-size:12px; color:var(--color-text-light);">No hay materiales agregados</div>';
  } else {
    costList.innerHTML = costs.map(c => `
      <div class="cost-item-row">
        <div>
          <span class="cost-item-name">${c.name}</span>
        </div>
        <div style="display:flex; align-items:center;">
          <span class="cost-item-value">$${c.value}</span>
          <button type="button" class="cost-item-edit" onclick="editCostItem('${c.id}')" title="Editar costo">
            <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 113 3L12 15l-4 1 1-4 9.5-9.5z" stroke-width="2" stroke="currentColor" fill="none"/></svg>
          </button>
          <button type="button" class="cost-item-delete" onclick="deleteCostItem('${c.id}')" title="Eliminar costo">
            <svg viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-width="2" stroke="currentColor" fill="none"/></svg>
          </button>
        </div>
      </div>
    `).join('');
  }

  // Actualizar texto del botón de costo
  const addCostBtn = document.querySelector('.add-cost-inline button');
  if (addCostBtn) {
    addCostBtn.innerText = appState.editingCostId ? 'Guardar' : '+ Costo';
  }

  // Actualizar Mano de Obra
  document.getElementById('order-labor').value = appState.currentEditingLabor || '';

  // Actualizar Sliders e Inputs de Ganancia
  document.getElementById('profit-slider').value = appState.currentEditingProfit;
  document.getElementById('profit-percent-text').innerText = `${appState.currentEditingProfit}%`;

  // Actualizar botones rápidos
  document.querySelectorAll('.btn-quick-profit').forEach(btn => {
    const btnVal = parseInt(btn.dataset.value);
    btn.classList.toggle('active', btnVal === appState.currentEditingProfit);
  });

  // Calcular totales en vivo
  const dummyOrderObj = {
    costs: costs,
    labor: appState.currentEditingLabor,
    profitPercent: appState.currentEditingProfit
  };
  const results = calculateOrderPrice(dummyOrderObj);

  document.getElementById('calc-summary-costs').innerText = `$${results.totalCosts}`;
  document.getElementById('calc-summary-labor').innerText = `$${results.labor}`;
  document.getElementById('calc-summary-profit').innerText = `$${results.profitAmount}`;
  document.getElementById('calc-summary-total').innerText = `$${results.finalPrice}`;
}

// Inserción de Costo dinámico sobre la marcha
function addCostItem() {
  const nameInput = document.getElementById('new-cost-name');
  const valInput = document.getElementById('new-cost-value');
  
  const name = nameInput.value.trim();
  const value = parseFloat(valInput.value);

  if (!name || isNaN(value) || value <= 0) {
    showToast('Ingresa nombre de material y costo válido', 'error');
    return;
  }

  if (appState.editingCostId) {
    const index = appState.currentEditingCosts.findIndex(c => c.id === appState.editingCostId);
    if (index !== -1) {
      appState.currentEditingCosts[index].name = name;
      appState.currentEditingCosts[index].value = value;
      showToast('Costo de material actualizado');
    }
    appState.editingCostId = null;
  } else {
    appState.currentEditingCosts.push({
      id: 'c_' + Date.now(),
      name: name,
      value: value
    });
    showToast('Costo agregado');
  }

  // Limpiar campos de inserción
  nameInput.value = '';
  valInput.value = '';

  renderOrderCalculator();
}

// Cargar costo en modo edición
function editCostItem(costId) {
  const cost = appState.currentEditingCosts.find(c => c.id === costId);
  if (!cost) return;

  appState.editingCostId = costId;
  document.getElementById('new-cost-name').value = cost.name;
  document.getElementById('new-cost-value').value = cost.value;

  const addCostBtn = document.querySelector('.add-cost-inline button');
  if (addCostBtn) {
    addCostBtn.innerText = 'Guardar';
  }
}

// Eliminar Costo individual
function deleteCostItem(costId) {
  // Si se estaba editando este costo, cancelar la edición
  if (appState.editingCostId === costId) {
    appState.editingCostId = null;
    document.getElementById('new-cost-name').value = '';
    document.getElementById('new-cost-value').value = '';
  }
  
  appState.currentEditingCosts = appState.currentEditingCosts.filter(c => c.id !== costId);
  renderOrderCalculator();
  showToast('Costo eliminado');
}

// Evento de cambio manual en la mano de obra
function handleLaborChange(val) {
  appState.currentEditingLabor = parseFloat(val) || 0;
  renderOrderCalculator();
}

// Evento de cambio en el slider de ganancia
function handleProfitSliderChange(val) {
  appState.currentEditingProfit = parseInt(val) || 0;
  renderOrderCalculator();
}

// Botones rápidos de ganancia
function setQuickProfit(pct) {
  appState.currentEditingProfit = pct;
  renderOrderCalculator();
}

// Guardar Pedido (Crear o Editar)
function saveOrder(event) {
  event.preventDefault();

  const clientName = document.getElementById('order-client-name').value.trim();
  const clientPhone = document.getElementById('order-client-phone').value.trim();
  const type = document.getElementById('order-type').value.trim();
  const status = document.getElementById('order-status').value;
  const deadline = document.getElementById('order-deadline').value;
  const notes = document.getElementById('order-notes').value.trim();

  if (!clientName || !type) {
    showToast('El cliente y tipo de prenda son obligatorios', 'error');
    return;
  }

  // Extraer medidas
  const measures = {
    busto: document.getElementById('measure-busto').value.trim(),
    cintura: document.getElementById('measure-cintura').value.trim(),
    cadera: document.getElementById('measure-cadera').value.trim(),
    talleDel: document.getElementById('measure-talle-del').value.trim(),
    talleEsp: document.getElementById('measure-talle-esp').value.trim(),
    largo: document.getElementById('measure-largo').value.trim()
  };

  const orderCalculations = calculateOrderPrice({
    costs: appState.currentEditingCosts,
    labor: appState.currentEditingLabor,
    profitPercent: appState.currentEditingProfit
  });

  if (appState.editingOrderId) {
    // Editar
    const index = appState.orders.findIndex(o => o.id === appState.editingOrderId);
    if (index !== -1) {
      appState.orders[index] = {
        ...appState.orders[index],
        clientName,
        clientPhone,
        type,
        status,
        deadline,
        notes,
        measures,
        costs: appState.currentEditingCosts,
        labor: appState.currentEditingLabor,
        profitPercent: appState.currentEditingProfit,
        calculatedPrice: orderCalculations.finalPrice
      };
      showToast('Pedido actualizado con éxito', 'success');
    }
  } else {
    // Crear Nuevo
    const newOrder = {
      id: 'ord_' + Date.now(),
      clientName,
      clientPhone,
      type,
      status,
      deadline,
      notes,
      measures,
      costs: appState.currentEditingCosts,
      labor: appState.currentEditingLabor,
      profitPercent: appState.currentEditingProfit,
      calculatedPrice: orderCalculations.finalPrice
    };
    appState.orders.push(newOrder);
    showToast('Nuevo pedido guardado', 'success');
  }

  saveOrdersToStorage();
  closeOverlay('modal-order-overlay');
  
  // Recargar vistas correspondientes
  renderDashboard();
  renderOrdersList();
}

// Eliminar pedido en edición
function deleteCurrentOrder() {
  if (!appState.editingOrderId) return;
  
  if (confirm('¿Estás segura de que quieres eliminar este pedido? Esta acción no se puede deshacer.')) {
    appState.orders = appState.orders.filter(o => o.id !== appState.editingOrderId);
    saveOrdersToStorage();
    closeOverlay('modal-order-overlay');
    
    renderDashboard();
    renderOrdersList();
    showToast('Pedido eliminado', 'success');
  }
}

// --- GESTIÓN DE CATÁLOGO ---

// Abrir modal catálogo para crear nuevo
function openNewCatalogModal() {
  appState.editingCatalogId = null;
  document.getElementById('modal-catalog-title').innerText = 'Agregar Servicio';
  document.getElementById('btn-save-catalog').innerText = 'Añadir';
  document.getElementById('btn-delete-catalog').style.display = 'none';

  document.getElementById('cat-name').value = '';
  document.getElementById('cat-price').value = '';
  document.getElementById('cat-category').value = 'arreglo';
  openOverlay('modal-catalog-overlay');
}

// Abrir modal catálogo para editar existente
function openEditCatalogModal(itemId) {
  const item = appState.catalog.find(c => c.id === itemId);
  if (!item) return;

  appState.editingCatalogId = itemId;
  document.getElementById('modal-catalog-title').innerText = 'Editar Servicio';
  document.getElementById('btn-save-catalog').innerText = 'Guardar';
  document.getElementById('btn-delete-catalog').style.display = 'block';

  document.getElementById('cat-name').value = item.name;
  document.getElementById('cat-price').value = item.price;
  document.getElementById('cat-category').value = item.category;
  openOverlay('modal-catalog-overlay');
}

// Guardar en catálogo (Crear o Editar)
function saveCatalogItem(event) {
  event.preventDefault();
  const name = document.getElementById('cat-name').value.trim();
  const price = parseFloat(document.getElementById('cat-price').value);
  const category = document.getElementById('cat-category').value;

  if (!name || isNaN(price) || price <= 0) {
    showToast('Completa los campos correctamente', 'error');
    return;
  }

  if (appState.editingCatalogId) {
    // Editar
    const index = appState.catalog.findIndex(c => c.id === appState.editingCatalogId);
    if (index !== -1) {
      appState.catalog[index] = {
        ...appState.catalog[index],
        name,
        price,
        category
      };
      showToast('Servicio de catálogo actualizado', 'success');
    }
  } else {
    // Crear Nuevo
    const newItem = {
      id: 'cat_' + Date.now(),
      name,
      price,
      category
    };
    appState.catalog.push(newItem);
    showToast('Servicio añadido al catálogo', 'success');
  }

  saveCatalogToStorage();
  closeOverlay('modal-catalog-overlay');
  renderCatalogList();
}

// Eliminar de catálogo
function deleteCatalogItem() {
  if (!appState.editingCatalogId) return;

  if (confirm('¿Estás segura de que quieres eliminar este servicio de referencia del catálogo?')) {
    appState.catalog = appState.catalog.filter(c => c.id !== appState.editingCatalogId);
    saveCatalogToStorage();
    closeOverlay('modal-catalog-overlay');
    renderCatalogList();
    showToast('Servicio eliminado del catálogo', 'success');
  }
}


// --- RESPALDOS (BACKUP JSON) ---

// Exportar copia de seguridad
function exportBackup() {
  const dataStr = JSON.stringify({
    version: '1.0.0',
    orders: appState.orders,
    catalog: appState.catalog,
    exportedAt: new Date().toISOString()
  }, null, 2);
  
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const tempLink = document.createElement('a');
  tempLink.href = url;
  const dateStr = new Date().toISOString().split('T')[0];
  tempLink.setAttribute('download', `copia-seguridad-susana-${dateStr}.json`);
  
  document.body.appendChild(tempLink);
  tempLink.click();
  document.body.removeChild(tempLink);
  
  showToast('Copia de seguridad descargada', 'success');
}

// Importar copia de seguridad
function triggerImportFile() {
  document.getElementById('import-file-input').click();
}

function handleImportFile(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const importedData = JSON.parse(e.target.result);
      
      // Validación básica de formato
      if (Array.isArray(importedData.orders) && Array.isArray(importedData.catalog)) {
        if (confirm('Se reemplazarán todos tus pedidos y catálogo actuales con los de la copia de seguridad. ¿Deseas continuar?')) {
          appState.orders = importedData.orders;
          appState.catalog = importedData.catalog;
          
          saveOrdersToStorage();
          saveCatalogToStorage();
          
          // Refrescar toda la aplicación
          renderDashboard();
          renderOrdersList();
          renderCatalogList();
          
          showToast('Respaldo cargado con éxito', 'success');
        }
      } else {
        showToast('El archivo de respaldo no es válido.', 'error');
      }
    } catch (err) {
      showToast('Error al leer el archivo de respaldo.', 'error');
    }
  };
  reader.readAsText(file);
  // Resetear input file para poder subir el mismo después si se quiere
  event.target.value = '';
}

// --- UTILERÍAS ---

// Abrir overlays de modales
function openOverlay(overlayId) {
  const overlay = document.getElementById(overlayId);
  overlay.classList.add('active');
}

// Cerrar overlays de modales
function closeOverlay(overlayId) {
  const overlay = document.getElementById(overlayId);
  overlay.classList.remove('active');
  appState.editingOrderId = null;
}

// Cambiar filtro de pedidos (Pestañas horizontales de pedidos)
function filterOrders(filterName, btnElement) {
  appState.orderFilter = filterName;
  document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
  btnElement.classList.add('active');
  renderOrdersList();
}

// Formatear fechas
function formatDate(dateString) {
  if (!dateString) return '-';
  const parts = dateString.split('-');
  // Crear fecha en zona horaria local
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  const options = { day: '2-digit', month: 'short', year: 'numeric' };
  return date.toLocaleDateString('es-ES', options);
}

// Obtener etiqueta de estado del pedido
function getStatusBadge(status) {
  let label = 'Pendiente';
  if (status === 'proceso') label = 'En Proceso';
  if (status === 'terminado') label = 'Terminado';
  if (status === 'entregado') label = 'Entregado';
  
  return `<span class="badge badge-${status}">${label}</span>`;
}

// Mostrar avisos (Toasts)
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.innerText = message;
  toast.className = `toast show ${type}`;
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 2500);
}

// Alternar colapsable de medidas
function toggleMeasures() {
  const header = document.getElementById('measures-header');
  const content = document.getElementById('measures-content');
  header.classList.toggle('active');
  content.classList.toggle('active');
}

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  
  // Renderizar vistas iniciales
  renderDashboard();
  renderOrdersList();
  renderCatalogList();

  // Escuchar teclado en el buscador de pedidos
  const searchBar = document.getElementById('search-orders');
  if (searchBar) {
    searchBar.addEventListener('input', () => {
      renderOrdersList();
    });
  }

  // Registrar Service Worker para PWA (offline)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(() => console.log('Sú Sana: Service Worker registrado.'))
      .catch(err => console.log('Error registrando Service Worker:', err));
  }
});

// Corregir desplazamiento fantasma en iOS/Android al cerrar el teclado
document.addEventListener('focusout', (e) => {
  if (['input', 'textarea', 'select'].includes(e.target.tagName.toLowerCase())) {
    window.scrollTo(0, 0);
  }
});
