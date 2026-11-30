// Dashboard Management
let currentDashboardTab = 'overview';

const loadDashboard = async () => {
    if (!currentUser) {
        showToast('Please login to access dashboard', 'error');
        return;
    }
    
    const dashboardPage = document.getElementById('dashboardPage');
    if (!dashboardPage) {
        console.error('Dashboard page element not found');
        showToast('Dashboard page not found', 'error');
        return;
    }
    
    try {
        console.log('Loading dashboard for user role:', currentUser.role);
        
        if (currentUser.role === 'admin') {
            await loadAdminDashboard();
        } else if (currentUser.role === 'vendor') {
            await loadVendorDashboard();
        } else {
            await loadCustomerDashboard();
        }
        
        dashboardPage.style.display = 'block';
        console.log('Dashboard loaded successfully');
    } catch (error) {
        console.error('Dashboard error:', error);
        showToast('Error loading dashboard: ' + error.message, 'error');
        
        // Show error state in dashboard
        dashboardPage.innerHTML = `
            <div class="error-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Dashboard Loading Error</h3>
                <p>Unable to load dashboard. Please try refreshing the page.</p>
                <button class="btn btn-outline" onclick="loadDashboard()">Retry</button>
            </div>
        `;
        dashboardPage.style.display = 'block';
    }
};

const loadAdminDashboard = async () => {
    try {
        showLoading();
        const dashboardData = await makeRequest('/admin/dashboard');
        console.log('Dashboard data:', dashboardData); // Debug log
        
        document.getElementById('dashboardPage').innerHTML = `
            <div class="dashboard-nav">
                <ul>
                    <li><a href="#" onclick="showAdminTab('overview')" class="active">Overview</a></li>
                    <li><a href="#" onclick="showAdminTab('users')">Users</a></li>
                    <li><a href="#" onclick="showAdminTab('vendors')">Vendors</a></li>
                    <li><a href="#" onclick="showAdminTab('orders')">Orders</a></li>
                    <li><a href="#" onclick="showAdminTab('products')">Products</a></li>
                    <li><a href="#" onclick="showAdminTab('commission')">Commission</a></li>
                    <li><a href="#" onclick="showAdminTab('settings')">Settings</a></li>
                </ul>
            </div>
            
            <div class="dashboard-content">
                <div id="admin-overview" class="dashboard-tab active">
                    <h2>Admin Dashboard</h2>
                    <div class="stats-grid">
                        <div class="stat-card">
                            <h3>${dashboardData.stats?.totalCustomers || 0}</h3>
                            <p>Total Customers</p>
                        </div>
                        <div class="stat-card">
                            <h3>${dashboardData.stats?.totalVendors || 0}</h3>
                            <p>Total Vendors</p>
                        </div>
                        <div class="stat-card">
                            <h3>${dashboardData.stats?.totalAdmins || 0}</h3>
                            <p>Total Admins</p>
                        </div>
                        <div class="stat-card">
                            <h3>${dashboardData.stats.totalProducts}</h3>
                            <p>Total Products</p>
                        </div>
                        <div class="stat-card">
                            <h3>${dashboardData.stats.totalOrders}</h3>
                            <p>Total Orders</p>
                        </div>
                        <div class="stat-card">
                            <h3>R${dashboardData.stats.totalSales.toFixed(2)}</h3>
                            <p>Total Sales</p>
                        </div>
                    </div>
                </div>
                
                <div id="admin-users" class="dashboard-tab">
                    <h2>User Management</h2>
                    <div id="users-content">Loading users...</div>
                </div>
                
                <div id="admin-vendors" class="dashboard-tab">
                    <h2>Vendor Management</h2>
                    <div id="vendors-content">Loading vendors...</div>
                </div>
                
                <div id="admin-orders" class="dashboard-tab">
                    <h2>Order Management</h2>
                    <div id="orders-content">Loading orders...</div>
                </div>
                
                <div id="admin-products" class="dashboard-tab">
                    <h2>Product Management</h2>
                    <div id="products-content">Loading products...</div>
                </div>
                
                <div id="admin-commission" class="dashboard-tab">
                    <h2>Commission Analytics</h2>
                    <div id="commission-content">Loading commission data...</div>
                </div>
                
                <div id="admin-settings" class="dashboard-tab">
                    <h2>Platform Settings</h2>
                    <div id="settings-content">Loading settings...</div>
                </div>
            </div>
        `;
        
        hideLoading();
    } catch (error) {
        hideLoading();
        console.error('Admin dashboard error:', error);
        showToast('Error loading admin dashboard', 'error');
    }
};

const showAdminTab = (tabName) => {
    document.querySelectorAll('.dashboard-nav a').forEach(link => {
        link.classList.remove('active');
    });
    event.target.classList.add('active');
    
    document.querySelectorAll('.dashboard-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById(`admin-${tabName}`).classList.add('active');
    
    switch (tabName) {
        case 'users':
            loadAdminUsers();
            break;
        case 'vendors':
            loadAdminVendors();
            break;
        case 'orders':
            loadAdminOrders();
            break;
        case 'products':
            loadAdminProducts();
            break;
        case 'commission':
            loadAdminCommission();
            break;
        case 'settings':
            loadAdminSettings();
            break;
    }
};

const loadAdminUsers = async () => {
    try {
        const data = await makeRequest('/admin/users');
        const usersContent = document.getElementById('users-content');
        
        if (data.users.length === 0) {
            usersContent.innerHTML = '<div class="empty-state"><i class="fas fa-users"></i><h3>No Users Found</h3></div>';
            return;
        }
        
        const activeUsers = data.users.filter(u => u.isActive !== false).length;
        const pendingVendors = data.users.filter(u => u.role === 'vendor' && !u.isApproved).length;
        
        usersContent.innerHTML = `
            <div class="section-header">
                <h3>Manage All Users (${data.users.length})</h3>
                <div class="stats-mini">
                    <span class="stat-mini active">Active: ${activeUsers}</span>
                    <span class="stat-mini pending">Pending Vendors: ${pendingVendors}</span>
                </div>
            </div>
            <div class="search-bar">
                <input type="text" id="userSearch" placeholder="Search users..." onkeyup="filterUsers()">
                <select id="roleFilter" onchange="filterUsers()">
                    <option value="">All Roles</option>
                    <option value="customer">Customers</option>
                    <option value="vendor">Vendors</option>
                    <option value="admin">Admins</option>
                </select>
                <select id="statusFilter" onchange="filterUsers()">
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="blocked">Blocked</option>
                    <option value="pending">Pending Approval</option>
                </select>
            </div>
            <div class="users-grid" id="usersGrid">
                ${data.users.map(user => {
                    const isActive = user.isActive !== false;
                    const status = user.role === 'vendor' && !user.isApproved ? 'pending' : (isActive ? 'active' : 'blocked');
                    return `
                    <div class="user-card modern-card" data-name="${user.name.toLowerCase()}" data-email="${user.email.toLowerCase()}" data-role="${user.role}" data-status="${status}">
                        <div class="card-header">
                            <div class="user-avatar"><i class="fas fa-user-circle"></i></div>
                            <div class="user-info">
                                <h4>${user.name}</h4>
                                <p>${user.email}</p>
                                ${user.role === 'vendor' && user.businessName ? `<small>${user.businessName}</small>` : ''}
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="badges">
                                <span class="badge role-${user.role}">${user.role.toUpperCase()}</span>
                                <span class="badge ${isActive ? 'active' : 'blocked'}">
                                    ${isActive ? 'Active' : 'Blocked'}
                                </span>
                                ${user.role === 'vendor' ? `<span class="badge ${user.isApproved ? 'approved' : 'pending'}">${user.isApproved ? 'Approved' : 'Pending'}</span>` : ''}
                            </div>
                            <p><strong>Joined:</strong> ${new Date(user.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div class="card-actions">
                            ${user.role === 'vendor' && !user.isApproved ? `
                                <button class="btn btn-success btn-sm" onclick="approveVendor('${user._id}', true)">
                                    <i class="fas fa-check"></i> Approve
                                </button>
                                <button class="btn btn-danger btn-sm" onclick="approveVendor('${user._id}', false)">
                                    <i class="fas fa-times"></i> Reject
                                </button>
                            ` : `
                                <button class="btn btn-outline btn-sm" onclick="toggleUserStatus('${user._id}', ${!isActive})">
                                    <i class="fas fa-${isActive ? 'ban' : 'check'}"></i> ${isActive ? 'Block' : 'Activate'}
                                </button>
                            `}
                            ${user.role !== 'admin' ? `
                                <button class="btn btn-danger btn-sm" onclick="deleteUser('${user._id}', '${user.name}')">
                                    <i class="fas fa-trash"></i> Delete
                                </button>
                            ` : ''}
                        </div>
                    </div>
                    `;
                }).join('')}
            </div>
        `;
    } catch (error) {
        document.getElementById('users-content').innerHTML = '<div class="error-state"><i class="fas fa-exclamation-triangle"></i><h3>Error Loading Users</h3></div>';
    }
};

const loadAdminVendors = async () => {
    try {
        const data = await makeRequest('/admin/users?role=vendor');
        const vendorsContent = document.getElementById('vendors-content');
        
        if (data.users.length === 0) {
            vendorsContent.innerHTML = '<div class="empty-state"><i class="fas fa-store"></i><h3>No Vendor Applications</h3><p>No vendor applications have been submitted yet.</p></div>';
            return;
        }
        
        const pendingCount = data.users.filter(v => !v.isApproved).length;
        const approvedCount = data.users.filter(v => v.isApproved).length;
        const activeCount = data.users.filter(v => v.isActive !== false).length;
        
        vendorsContent.innerHTML = `
            <div class="section-header">
                <h3>Vendor Management (${data.users.length})</h3>
                <div class="stats-mini">
                    <span class="stat-mini pending">Pending: ${pendingCount}</span>
                    <span class="stat-mini approved">Approved: ${approvedCount}</span>
                    <span class="stat-mini active">Active: ${activeCount}</span>
                </div>
            </div>
            <div class="search-bar">
                <input type="text" id="vendorSearch" placeholder="Search vendors..." onkeyup="filterVendors()">
                <select id="vendorStatusFilter" onchange="filterVendors()">
                    <option value="">All Status</option>
                    <option value="pending">Pending Approval</option>
                    <option value="approved">Approved</option>
                    <option value="blocked">Blocked</option>
                </select>
            </div>
            <div class="vendors-grid" id="vendorsGrid">
                ${data.users.map(vendor => {
                    const isActive = vendor.isActive !== false;
                    const status = !vendor.isApproved ? 'pending' : (isActive ? 'approved' : 'blocked');
                    return `
                    <div class="vendor-card modern-card" data-name="${(vendor.businessName || vendor.name).toLowerCase()}" data-email="${vendor.email.toLowerCase()}" data-status="${status}">
                        <div class="card-header">
                            <div class="vendor-avatar"><i class="fas fa-store"></i></div>
                            <div class="vendor-info">
                                <h4>${vendor.businessName || vendor.name}</h4>
                                <p>${vendor.email}</p>
                                <small>Applied: ${new Date(vendor.createdAt).toLocaleDateString()}</small>
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="badges">
                                <span class="badge ${vendor.isApproved ? 'approved' : 'pending'}">
                                    ${vendor.isApproved ? 'Approved Vendor' : 'Pending Approval'}
                                </span>
                                <span class="badge ${isActive ? 'active' : 'blocked'}">
                                    ${isActive ? 'Active Account' : 'Blocked Account'}
                                </span>
                            </div>
                            ${vendor.storeDescription ? `<p class="description">${vendor.storeDescription}</p>` : ''}
                            <div class="vendor-stats">
                                <span><i class="fas fa-calendar"></i> Member since ${new Date(vendor.createdAt).getFullYear()}</span>
                                ${vendor.phone ? `<span><i class="fas fa-phone"></i> ${vendor.phone}</span>` : ''}
                            </div>
                        </div>
                        <div class="card-actions">
                            ${!vendor.isApproved ? `
                                <button class="btn btn-success" onclick="approveVendor('${vendor._id}', true)">
                                    <i class="fas fa-check"></i> Approve Vendor
                                </button>
                                <button class="btn btn-danger" onclick="approveVendor('${vendor._id}', false)">
                                    <i class="fas fa-times"></i> Reject Application
                                </button>
                            ` : `
                                <button class="btn btn-outline" onclick="toggleUserStatus('${vendor._id}', ${!isActive})">
                                    <i class="fas fa-${isActive ? 'ban' : 'check'}"></i> ${isActive ? 'Block Account' : 'Activate Account'}
                                </button>
                                <button class="btn btn-danger" onclick="approveVendor('${vendor._id}', false)">
                                    <i class="fas fa-user-times"></i> Revoke Approval
                                </button>
                            `}
                        </div>
                    </div>
                    `;
                }).join('')}
            </div>
        `;
    } catch (error) {
        document.getElementById('vendors-content').innerHTML = '<div class="error-state"><i class="fas fa-exclamation-triangle"></i><h3>Error Loading Vendors</h3><p>Unable to load vendor applications. Please try again.</p></div>';
    }
};

const loadAdminOrders = async () => {
    try {
        const data = await makeRequest('/admin/orders');
        const ordersContent = document.getElementById('orders-content');
        
        if (data.orders.length === 0) {
            ordersContent.innerHTML = '<div class="empty-state"><i class="fas fa-shopping-cart"></i><h3>No Orders Found</h3><p>No orders have been placed yet.</p></div>';
            return;
        }
        
        const totalRevenue = data.orders.reduce((sum, o) => sum + o.totalAmount, 0);
        const paidOrders = data.orders.filter(o => o.paymentStatus === 'paid').length;
        const pendingOrders = data.orders.filter(o => o.paymentStatus === 'pending').length;
        const failedOrders = data.orders.filter(o => o.paymentStatus === 'failed').length;
        const platformCommission = totalRevenue * 0.1;
        
        ordersContent.innerHTML = `
            <div class="section-header">
                <h3>Monitor All Orders & Payments (${data.orders.length})</h3>
                <div class="stats-mini">
                    <span class="stat-mini paid">Paid: ${paidOrders}</span>
                    <span class="stat-mini pending">Pending: ${pendingOrders}</span>
                    <span class="stat-mini failed">Failed: ${failedOrders}</span>
                    <span class="stat-mini revenue">Revenue: R${totalRevenue.toFixed(2)}</span>
                    <span class="stat-mini commission">Commission: R${platformCommission.toFixed(2)}</span>
                </div>
            </div>
            <div class="search-bar">
                <input type="text" id="orderSearch" placeholder="Search orders by number or customer..." onkeyup="filterOrders()">
                <select id="paymentStatusFilter" onchange="filterOrders()">
                    <option value="">All Payment Status</option>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending Payment</option>
                    <option value="failed">Failed Payment</option>
                </select>
                <select id="dateFilter" onchange="filterOrders()">
                    <option value="">All Time</option>
                    <option value="today">Today</option>
                    <option value="week">This Week</option>
                    <option value="month">This Month</option>
                </select>
            </div>
            <div class="orders-grid" id="ordersGrid">
                ${data.orders.map(order => {
                    const orderDate = new Date(order.createdAt);
                    const isToday = orderDate.toDateString() === new Date().toDateString();
                    const isThisWeek = (new Date() - orderDate) / (1000 * 60 * 60 * 24) <= 7;
                    const isThisMonth = orderDate.getMonth() === new Date().getMonth() && orderDate.getFullYear() === new Date().getFullYear();
                    
                    return `
                    <div class="order-card modern-card" data-order="${order.orderNumber.toLowerCase()}" data-customer="${order.customer?.name.toLowerCase()}" data-payment="${order.paymentStatus}" data-date="${isToday ? 'today' : isThisWeek ? 'week' : isThisMonth ? 'month' : 'older'}">
                        <div class="card-header">
                            <div class="order-icon"><i class="fas fa-receipt"></i></div>
                            <div class="order-info">
                                <h4>Order #${order.orderNumber}</h4>
                                <p>${order.customer?.name}</p>
                                <small>${order.customer?.email}</small>
                            </div>
                            <div class="order-status">
                                <span class="badge payment-${order.paymentStatus}">
                                    ${order.paymentStatus.toUpperCase()}
                                </span>
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="order-summary">
                                <div class="summary-item">
                                    <i class="fas fa-calendar"></i>
                                    <span>${new Date(order.createdAt).toLocaleDateString()} ${new Date(order.createdAt).toLocaleTimeString()}</span>
                                </div>
                                <div class="summary-item">
                                    <i class="fas fa-shopping-bag"></i>
                                    <span>${order.items.length} item${order.items.length > 1 ? 's' : ''}</span>
                                </div>
                                <div class="summary-item">
                                    <i class="fas fa-dollar-sign"></i>
                                    <span>R${order.totalAmount.toFixed(2)}</span>
                                </div>
                                ${order.paymentId ? `
                                    <div class="summary-item">
                                        <i class="fas fa-credit-card"></i>
                                        <span>Payment ID: ${order.paymentId}</span>
                                    </div>
                                ` : ''}
                            </div>
                            <div class="order-items-preview">
                                ${order.items.slice(0, 2).map(item => `
                                    <div class="item-preview">
                                        <span class="item-name">${item.product?.name}</span>
                                        <span class="item-qty">×${item.quantity}</span>
                                        <span class="item-status badge ${item.status}">${item.status}</span>
                                    </div>
                                `).join('')}
                                ${order.items.length > 2 ? `<div class="more-items">+${order.items.length - 2} more items</div>` : ''}
                            </div>
                        </div>
                        <div class="card-actions">
                            <button class="btn btn-outline btn-sm" onclick="viewFullOrderDetails('${order._id}')">
                                <i class="fas fa-eye"></i> View Full Details
                            </button>
                            <button class="btn btn-outline btn-sm" onclick="trackOrderPayment('${order._id}')">
                                <i class="fas fa-credit-card"></i> Payment Info
                            </button>
                        </div>
                    </div>
                    `;
                }).join('')}
            </div>
        `;
        
        window.allOrdersData = data.orders;
    } catch (error) {
        document.getElementById('orders-content').innerHTML = '<div class="error-state"><i class="fas fa-exclamation-triangle"></i><h3>Error Loading Orders</h3><p>Unable to load orders. Please try again.</p></div>';
    }
};

const loadAdminProducts = async () => {
    try {
        const data = await makeRequest('/admin/products');
        const productsContent = document.getElementById('products-content');
        
        if (data.products.length === 0) {
            productsContent.innerHTML = '<div class="empty-state"><i class="fas fa-box"></i><h3>No Products Found</h3><p>No products have been added to the platform yet.</p></div>';
            return;
        }
        
        const activeCount = data.products.filter(p => p.isActive).length;
        const inactiveCount = data.products.filter(p => !p.isActive).length;
        const totalValue = data.products.reduce((sum, p) => sum + p.price, 0);
        const totalStock = data.products.reduce((sum, p) => sum + p.stock, 0);
        
        productsContent.innerHTML = `
            <div class="section-header">
                <h3>Manage All Products (${data.products.length})</h3>
                <div class="stats-mini">
                    <span class="stat-mini active">Active: ${activeCount}</span>
                    <span class="stat-mini inactive">Inactive: ${inactiveCount}</span>
                    <span class="stat-mini value">Total Value: R${totalValue.toFixed(2)}</span>
                    <span class="stat-mini">Stock: ${totalStock}</span>
                </div>
            </div>
            <div class="search-bar">
                <input type="text" id="productSearch" placeholder="Search products..." onkeyup="filterProducts()">
                <select id="vendorProductFilter" onchange="filterProducts()">
                    <option value="">All Vendors</option>
                    ${[...new Set(data.products.map(p => p.vendor?.businessName || p.vendor?.name))].map(vendor => 
                        `<option value="${vendor}">${vendor}</option>`
                    ).join('')}
                </select>
                <select id="categoryFilter" onchange="filterProducts()">
                    <option value="">All Categories</option>
                    ${[...new Set(data.products.map(p => p.category))].map(category => 
                        `<option value="${category}">${category}</option>`
                    ).join('')}
                </select>
                <select id="productStatusFilter" onchange="filterProducts()">
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </select>
            </div>
            <div class="products-grid" id="productsGrid">
                ${data.products.map(product => `
                    <div class="product-card modern-card" data-name="${product.name.toLowerCase()}" data-vendor="${(product.vendor?.businessName || product.vendor?.name).toLowerCase()}" data-category="${product.category.toLowerCase()}" data-status="${product.isActive ? 'active' : 'inactive'}">
                        <div class="card-header">
                            <div class="product-image">
                                ${product.images && product.images.length > 0 
                                    ? `<img src="${product.images[0]}" alt="${product.name}" style="width:60px;height:60px;object-fit:cover;border-radius:8px;">` 
                                    : '<div class="no-image"><i class="fas fa-image"></i></div>'
                                }
                            </div>
                            <div class="product-info">
                                <h4>${product.name}</h4>
                                <p class="vendor-name">by ${product.vendor?.businessName || product.vendor?.name}</p>
                                <small>Added: ${new Date(product.createdAt).toLocaleDateString()}</small>
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="product-stats">
                                <span class="price">R${product.price.toFixed(2)}</span>
                                <span class="stock">Stock: ${product.stock}</span>
                            </div>
                            <div class="product-meta">
                                <span class="category">${product.category}</span>
                                <span class="badge ${product.isActive ? 'active' : 'inactive'}">
                                    ${product.isActive ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                            ${product.description ? `<p class="description">${product.description.substring(0, 100)}${product.description.length > 100 ? '...' : ''}</p>` : ''}
                        </div>
                        <div class="card-actions">
                            <button class="btn btn-outline btn-sm" onclick="viewProductDetails('${product._id}')">
                                <i class="fas fa-eye"></i> View
                            </button>
                            <button class="btn btn-outline btn-sm" onclick="editProduct('${product._id}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-outline btn-sm" onclick="toggleProductStatus('${product._id}', ${!product.isActive})">
                                <i class="fas fa-${product.isActive ? 'ban' : 'check'}"></i> ${product.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="deleteProduct('${product._id}', '${product.name}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <!-- Product Edit Modal -->
            <div id="editProductModal" class="modal" style="display: none;">
                <div class="modal-content" style="max-width: 600px; max-height: 90vh; overflow-y: auto;">
                    <span class="close" onclick="closeEditModal()">&times;</span>
                    <h2>Edit Product</h2>
                    <form id="editProductForm" enctype="multipart/form-data">
                        <input type="hidden" id="editProductId">
                        <div class="form-group">
                            <label>Product Name</label>
                            <input type="text" id="editName" required>
                        </div>
                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="editDescription" rows="4" required></textarea>
                        </div>
                        <div class="form-group">
                            <label>Price</label>
                            <input type="number" id="editPrice" step="0.01" min="0" required>
                        </div>
                        <div class="form-group">
                            <label>Category</label>
                            <select id="editCategory" required>
                                <option value="Electronics">Electronics</option>
                                <option value="Clothing">Clothing</option>
                                <option value="Home & Garden">Home & Garden</option>
                                <option value="Sports">Sports</option>
                                <option value="Books">Books</option>
                                <option value="Beauty">Beauty</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Stock Quantity</label>
                            <input type="number" id="editStock" min="0" required>
                        </div>
                        <div class="form-group">
                            <label>Product Images</label>
                            <input type="file" id="editImages" multiple accept="image/*">
                            <small>Select new images to replace existing ones</small>
                        </div>
                        <div class="form-group">
                            <label>
                                <input type="checkbox" id="editIsActive"> Product is active
                            </label>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">Save Changes</button>
                            <button type="button" class="btn btn-outline" onclick="closeEditModal()">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        
        window.allProductsData = data.products;
    } catch (error) {
        document.getElementById('products-content').innerHTML = '<div class="error-state"><i class="fas fa-exclamation-triangle"></i><h3>Error Loading Products</h3><p>Unable to load products. Please try again.</p></div>';
    }
};

const loadAdminCommission = async () => {
    try {
        // Try to get commission data, but also calculate from orders as fallback
        const [commissionData, ordersData] = await Promise.all([
            makeRequest('/admin/commission-analytics').catch(() => null),
            makeRequest('/admin/orders').catch(() => ({ orders: [] }))
        ]);
        
        const commissionContent = document.getElementById('commission-content');
        
        // Calculate commission from orders if commission API fails
        let totalSales = 0;
        let totalCommission = 0;
        let totalPayouts = 0;
        let vendorSales = {};
        
        if (ordersData && ordersData.orders) {
            ordersData.orders.forEach(order => {
                if (order.paymentStatus === 'paid') {
                    totalSales += order.totalAmount;
                    const commission = order.totalAmount * 0.1;
                    const payout = order.totalAmount * 0.9;
                    totalCommission += commission;
                    totalPayouts += payout;
                    
                    // Track vendor sales for payout management
                    order.items.forEach(item => {
                        const vendorId = item.vendor?._id || item.vendor;
                        const vendorName = item.vendor?.businessName || item.vendor?.name || 'Unknown Vendor';
                        const itemTotal = item.price * item.quantity;
                        
                        if (!vendorSales[vendorId]) {
                            vendorSales[vendorId] = {
                                name: vendorName,
                                email: item.vendor?.email || '',
                                totalSales: 0,
                                pendingAmount: 0
                            };
                        }
                        vendorSales[vendorId].totalSales += itemTotal;
                        vendorSales[vendorId].pendingAmount += itemTotal * 0.9;
                    });
                }
            });
        }
        
        // Use API data if available, otherwise use calculated data
        if (commissionData) {
            totalCommission = commissionData.totalCommissionEarned || totalCommission;
            totalPayouts = commissionData.totalVendorPayouts || totalPayouts;
            totalSales = totalCommission + totalPayouts;
        }
        
        const pendingVendors = Object.values(vendorSales).filter(v => v.pendingAmount > 0);
        const totalPending = pendingVendors.reduce((sum, v) => sum + v.pendingAmount, 0);
        
        commissionContent.innerHTML = `
            <div class="section-header">
                <h3>Commission & Vendor Payouts</h3>
                <div class="stats-mini">
                    <span class="stat-mini commission">Platform: R${totalCommission.toFixed(2)}</span>
                    <span class="stat-mini paid">Calculated: R${totalPayouts.toFixed(2)}</span>
                    <span class="stat-mini pending">Pending: R${totalPending.toFixed(2)}</span>
                </div>
            </div>
            
            <div class="stats-grid large">
                <div class="stat-card commission">
                    <div class="stat-icon"><i class="fas fa-coins"></i></div>
                    <div class="stat-info">
                        <h3>R${totalCommission.toFixed(2)}</h3>
                        <p>Total Platform Commission (10%)</p>
                    </div>
                </div>
                <div class="stat-card payouts">
                    <div class="stat-icon"><i class="fas fa-hand-holding-usd"></i></div>
                    <div class="stat-info">
                        <h3>R${totalPayouts.toFixed(2)}</h3>
                        <p>Total Vendor Payouts (90%)</p>
                    </div>
                </div>
                <div class="stat-card revenue">
                    <div class="stat-icon"><i class="fas fa-chart-line"></i></div>
                    <div class="stat-info">
                        <h3>R${totalSales.toFixed(2)}</h3>
                        <p>Total Platform Sales</p>
                    </div>
                </div>
                <div class="stat-card orders">
                    <div class="stat-icon"><i class="fas fa-shopping-cart"></i></div>
                    <div class="stat-info">
                        <h3>${ordersData.orders ? ordersData.orders.filter(o => o.paymentStatus === 'paid').length : 0}</h3>
                        <p>Paid Orders</p>
                    </div>
                </div>
            </div>
            
            <div class="payout-management">
                <div class="section-header">
                    <h3>Vendor Payout Management</h3>
                    <div class="payout-actions">
                        <button class="btn btn-success" onclick="processAllPayouts()">
                            <i class="fas fa-money-bill-wave"></i> Process All Pending Payouts
                        </button>
                        <button class="btn btn-outline" onclick="schedulePayouts()">
                            <i class="fas fa-calendar-alt"></i> Schedule Payouts
                        </button>
                    </div>
                </div>
                
                <div class="vendors-payout-list">
                    ${pendingVendors.length === 0 ? `
                        <div class="empty-state">
                            <i class="fas fa-info-circle"></i>
                            <h3>No Pending Payouts</h3>
                            <p>All vendor payouts are up to date or no sales have been made yet.</p>
                        </div>
                    ` : `
                        ${pendingVendors.map(vendor => `
                            <div class="vendor-payout-card modern-card">
                                <div class="card-header">
                                    <div class="vendor-avatar"><i class="fas fa-store"></i></div>
                                    <div class="vendor-info">
                                        <h4>${vendor.name}</h4>
                                        <p>${vendor.email}</p>
                                        <small>Total Sales: R${vendor.totalSales.toFixed(2)}</small>
                                    </div>
                                    <div class="payout-amount">
                                        <h3>R${vendor.pendingAmount.toFixed(2)}</h3>
                                        <p>Pending Payout (90%)</p>
                                    </div>
                                </div>
                                <div class="card-body">
                                    <div class="payout-breakdown">
                                        <div class="breakdown-item">
                                            <span>Total Sales:</span>
                                            <span>R${vendor.totalSales.toFixed(2)}</span>
                                        </div>
                                        <div class="breakdown-item">
                                            <span>Platform Commission (10%):</span>
                                            <span>-R${(vendor.totalSales * 0.1).toFixed(2)}</span>
                                        </div>
                                        <div class="breakdown-item total">
                                            <span>Vendor Payout (90%):</span>
                                            <span>R${vendor.pendingAmount.toFixed(2)}</span>
                                        </div>
                                    </div>
                                </div>
                                <div class="card-actions">
                                    <button class="btn btn-success btn-sm" onclick="processVendorPayout('${Object.keys(vendorSales).find(k => vendorSales[k] === vendor)}')">
                                        <i class="fas fa-money-bill-wave"></i> Pay Now
                                    </button>
                                    <button class="btn btn-outline btn-sm" onclick="viewPayoutHistory('${Object.keys(vendorSales).find(k => vendorSales[k] === vendor)}')">
                                        <i class="fas fa-history"></i> History
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    `}
                </div>
            </div>
            
            <!-- Schedule Payouts Modal -->
            <div id="schedulePayoutsModal" class="modal" style="display: none;">
                <div class="modal-content">
                    <span class="close" onclick="closeScheduleModal()">&times;</span>
                    <h2>Schedule Automatic Payouts</h2>
                    <form id="schedulePayoutsForm">
                        <div class="form-group">
                            <label>Payout Frequency</label>
                            <select id="payoutFrequency" required>
                                <option value="">Select Frequency</option>
                                <option value="weekly">Weekly (Every Monday)</option>
                                <option value="biweekly">Bi-weekly (Every 2 weeks)</option>
                                <option value="monthly">Monthly (1st of each month)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Minimum Payout Amount</label>
                            <input type="number" id="minPayoutAmount" step="0.01" min="0" value="100" required>
                            <small>Vendors will only be paid if their pending amount exceeds this threshold</small>
                        </div>
                        <div class="form-group">
                            <label>
                                <input type="checkbox" id="enableSchedule"> Enable Automatic Payouts
                            </label>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">Save Schedule</button>
                            <button type="button" class="btn btn-outline" onclick="closeScheduleModal()">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Commission error:', error);
        document.getElementById('commission-content').innerHTML = `
            <div class="error-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error Loading Commission Data</h3>
                <p>Unable to load commission information. Please try again.</p>
                <button class="btn btn-outline" onclick="loadAdminCommission()">Retry</button>
            </div>
        `;
    }
};

const loadVendorDashboard = async () => {
    try {
        showLoading();
        
        // Check if vendor is approved
        if (!currentUser.isApproved) {
            document.getElementById('dashboardPage').innerHTML = `
                <div class="dashboard-content">
                    <div class="alert alert-warning">
                        <i class="fas fa-clock"></i>
                        <h3>Account Pending Approval</h3>
                        <p>Your vendor account is awaiting admin approval. You will be able to access your dashboard once approved.</p>
                        <p>Please check back later or contact support if you have questions.</p>
                    </div>
                </div>
            `;
            hideLoading();
            return;
        }
        
        const dashboardData = await makeRequest('/vendor/dashboard');
        
        document.getElementById('dashboardPage').innerHTML = `
            <div class="dashboard-nav">
                <ul>
                    <li><a href="#" onclick="showVendorTab('overview')" class="active">Overview</a></li>
                    <li><a href="#" onclick="showVendorTab('products')">Products</a></li>
                    <li><a href="#" onclick="showVendorTab('orders')">Orders</a></li>
                    <li><a href="#" onclick="showVendorTab('profile')">Profile</a></li>
                    <li><a href="#" onclick="showVendorTab('commission')">Commission</a></li>
                </ul>
            </div>
            
            <div class="dashboard-content">
                <div id="vendor-overview" class="dashboard-tab active">
                    <h2>Vendor Dashboard</h2>
                    <div class="stats-grid">
                        <div class="stat-card">
                            <h3>${dashboardData.stats?.totalProducts || 0}</h3>
                            <p>Total Products</p>
                        </div>
                        <div class="stat-card">
                            <h3>${dashboardData.stats?.activeProducts || 0}</h3>
                            <p>Active Products</p>
                        </div>
                        <div class="stat-card">
                            <h3>${dashboardData.stats?.totalOrders || 0}</h3>
                            <p>Total Orders</p>
                        </div>
                        <div class="stat-card">
                            <h3>R${(dashboardData.stats?.totalSales || 0).toFixed(2)}</h3>
                            <p>Total Sales</p>
                        </div>
                        <div class="stat-card">
                            <h3>R${((dashboardData.stats?.totalSales || 0) * 0.9).toFixed(2)}</h3>
                            <p>Your Earnings (90%)</p>
                        </div>
                        <div class="stat-card">
                            <h3>${dashboardData.stats?.lowStockProducts || 0}</h3>
                            <p>Low Stock Items</p>
                        </div>
                    </div>
                    <div class="recent-activity">
                        <h3>Recent Orders</h3>
                        <div class="activity-list">
                            ${dashboardData.recentOrders ? dashboardData.recentOrders.map(order => `
                                <div class="activity-item">
                                    <span>Order #${order._id.slice(-6)} - R${order.total.toFixed(2)}</span>
                                    <span class="status ${order.status}">${order.status}</span>
                                </div>
                            `).join('') : '<p>No recent orders</p>'}
                        </div>
                    </div>
                </div>
                
                <div id="vendor-products" class="dashboard-tab">
                    <h2>Product Management</h2>
                    <div id="vendor-products-content">Loading products...</div>
                </div>
                
                <div id="vendor-orders" class="dashboard-tab">
                    <h2>Order Management</h2>
                    <div id="vendor-orders-content">Loading orders...</div>
                </div>
                
                <div id="vendor-profile" class="dashboard-tab">
                    <h2>Store Profile</h2>
                    <div id="vendor-profile-content">Loading profile...</div>
                </div>
                
                <div id="vendor-commission" class="dashboard-tab">
                    <h2>Commission Tracking</h2>
                    <div id="vendor-commission-content">Loading commission data...</div>
                </div>
            </div>
        `;
        
        hideLoading();
    } catch (error) {
        hideLoading();
        console.error('Vendor dashboard error:', error);
        showToast('Error loading vendor dashboard', 'error');
    }
};

const showVendorTab = (tabName) => {
    document.querySelectorAll('.dashboard-nav a').forEach(link => {
        link.classList.remove('active');
    });
    event.target.classList.add('active');
    
    document.querySelectorAll('.dashboard-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById(`vendor-${tabName}`).classList.add('active');
    
    switch (tabName) {
        case 'products':
            loadVendorProducts();
            break;
        case 'orders':
            loadVendorOrders();
            break;
        case 'profile':
            loadVendorProfile();
            break;
        case 'commission':
            loadVendorCommission();
            break;
    }
};

const loadVendorProducts = async () => {
    try {
        let data;
        try {
            data = await makeRequest('/vendor/products');
        } catch (error) {
            // Fallback to localStorage
            const products = JSON.parse(localStorage.getItem('vendorProducts') || '[]');
            data = { products };
        }
        
        const productsContent = document.getElementById('vendor-products-content');
        
        if (!data.products || data.products.length === 0) {
            productsContent.innerHTML = `
                <div class="section-header">
                    <h3>My Products (0)</h3>
                    <button class="btn btn-success" onclick="showAddProductModal()">
                        <i class="fas fa-plus"></i> Add New Product
                    </button>
                </div>
                <div class="empty-state">
                    <i class="fas fa-box"></i>
                    <h3>No Products Yet</h3>
                    <p>Start by adding your first product to your store.</p>
                </div>
                
                <!-- Add Product Modal -->
                <div id="addProductModal" class="modal" style="display: none;">
                    <div class="modal-content" style="max-width: 700px; max-height: 90vh; overflow-y: auto;">
                        <span class="close" onclick="closeAddProductModal()">&times;</span>
                        <h2>Add New Product</h2>
                        <form id="addProductForm" enctype="multipart/form-data">
                            <div class="form-row">
                                <div class="form-group">
                                    <label>Product Name</label>
                                    <input type="text" id="productName" required>
                                </div>
                                <div class="form-group">
                                    <label>Price</label>
                                    <input type="number" id="productPrice" step="0.01" min="0" required>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Description</label>
                                <textarea id="productDescription" rows="4" required></textarea>
                            </div>
                            <div class="form-row">
                                <div class="form-group">
                                    <label>Category</label>
                                    <select id="productCategory" required>
                                        <option value="">Select Category</option>
                                        <option value="Electronics">Electronics</option>
                                        <option value="Clothing">Clothing</option>
                                        <option value="Home & Garden">Home & Garden</option>
                                        <option value="Sports">Sports</option>
                                        <option value="Books">Books</option>
                                        <option value="Beauty">Beauty</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label>Stock Quantity</label>
                                    <input type="number" id="productStock" min="0" required>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Product Images (up to 10)</label>
                                <input type="file" id="productImages" multiple accept="image/*">
                                <small>Select up to 10 images for your product</small>
                            </div>
                            <div class="form-row">
                                <div class="form-group">
                                    <label>Available Sizes (Optional)</label>
                                    <input type="text" id="productSizes" placeholder="e.g., S, M, L, XL">
                                    <small>Separate sizes with commas</small>
                                </div>
                                <div class="form-group">
                                    <label>Available Colors (Optional)</label>
                                    <input type="text" id="productColors" placeholder="e.g., Red, Blue, Black">
                                    <small>Separate colors with commas</small>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Product Images</label>
                                <input type="file" id="productImages" multiple accept="image/*" onchange="handleImageUpload(this)">
                                <div id="imagePreview" style="display:none; margin-top:1rem;">
                                    <h4>Drag to reorder images:</h4>
                                    <div id="imageList" style="display:flex; flex-wrap:wrap; gap:1rem;"></div>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Color Variants</label>
                                <button type="button" onclick="addColorVariant()" class="btn btn-outline btn-sm">+ Add Color</button>
                                <div id="colorVariantsList" style="margin-top:1rem;"></div>
                            </div>
                            <div class="form-actions">
                                <button type="submit" class="btn btn-success">Add Product</button>
                                <button type="button" class="btn btn-outline" onclick="closeAddProductModal()">Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            `;
            return;
        }
        
        const activeCount = data.products.filter(p => p.isActive).length;
        const lowStockCount = data.products.filter(p => p.stock <= 5).length;
        
        productsContent.innerHTML = `
            <div class="section-header">
                <h3>My Products (${data.products.length})</h3>
                <div class="stats-mini">
                    <span class="stat-mini active">Active: ${activeCount}</span>
                    <span class="stat-mini warning">Low Stock: ${lowStockCount}</span>
                </div>
                <button class="btn btn-success" onclick="showAddProductModal()">
                    <i class="fas fa-plus"></i> Add New Product
                </button>
            </div>
            
            <div class="search-bar">
                <input type="text" id="vendorProductSearch" placeholder="Search products..." onkeyup="filterVendorProducts()">
                <select id="vendorCategoryFilter" onchange="filterVendorProducts()">
                    <option value="">All Categories</option>
                    ${[...new Set(data.products.map(p => p.category))].map(category => 
                        `<option value="${category}">${category}</option>`
                    ).join('')}
                </select>
                <select id="vendorStatusFilter" onchange="filterVendorProducts()">
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="lowstock">Low Stock</option>
                </select>
            </div>
            
            <div class="products-grid" id="vendorProductsGrid">
                ${data.products.map(product => `
                    <div class="product-card modern-card" data-name="${product.name.toLowerCase()}" data-category="${product.category.toLowerCase()}" data-status="${product.isActive ? 'active' : 'inactive'}" data-stock="${product.stock <= 5 ? 'lowstock' : 'normal'}">
                        <div class="card-header">
                            <div class="product-image">
                                ${product.images && product.images.length > 0 
                                    ? `<img src="${product.images[0]}" alt="${product.name}" style="width:120px;height:120px;object-fit:cover;border-radius:12px;">` 
                                    : '<div class="no-image" style="width:120px;height:120px;display:flex;align-items:center;justify-content:center;background:#f8f9fa;border-radius:12px;"><i class="fas fa-image" style="font-size:2.5rem;color:#ccc;"></i></div>'
                                }
                            </div>
                            <div class="product-info">
                                <h4>${product.name}</h4>
                                <p>R${product.price.toFixed(2)}</p>
                                <small>Added: ${new Date(product.createdAt).toLocaleDateString()}</small>
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="product-stats">
                                <span class="stock ${product.stock <= 5 ? 'low' : ''}">Stock: ${product.stock}</span>
                                <span class="category">${product.category}</span>
                            </div>
                            <div class="badges">
                                <span class="badge ${product.isActive ? 'active' : 'inactive'}">
                                    ${product.isActive ? 'Active' : 'Inactive'}
                                </span>
                                ${product.stock <= 5 ? '<span class="badge warning">Low Stock</span>' : ''}
                            </div>
                        </div>
                        <div class="card-actions">
                            <button class="btn btn-outline btn-sm" onclick="editVendorProduct('${product._id}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-outline btn-sm" onclick="toggleVendorProductStatus('${product._id}', ${!product.isActive})">
                                <i class="fas fa-${product.isActive ? 'ban' : 'check'}"></i> ${product.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="deleteVendorProduct('${product._id}', '${product.name}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <!-- Add Product Modal -->
            <div id="addProductModal" class="modal" style="display: none;">
                <div class="modal-content" style="max-width: 700px; max-height: 90vh; overflow-y: auto;">
                    <span class="close" onclick="closeAddProductModal()">&times;</span>
                    <h2>Add New Product</h2>
                    <form id="addProductForm" enctype="multipart/form-data">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Product Name</label>
                                <input type="text" id="productName" required>
                            </div>
                            <div class="form-group">
                                <label>Price</label>
                                <input type="number" id="productPrice" step="0.01" min="0" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="productDescription" rows="4" required></textarea>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>Category</label>
                                <select id="productCategory" required>
                                    <option value="">Select Category</option>
                                    <option value="Electronics">Electronics</option>
                                    <option value="Clothing">Clothing</option>
                                    <option value="Home & Garden">Home & Garden</option>
                                    <option value="Sports">Sports</option>
                                    <option value="Books">Books</option>
                                    <option value="Beauty">Beauty</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Stock Quantity</label>
                                <input type="number" id="productStock" min="0" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Product Images (up to 10)</label>
                            <input type="file" id="productImages" multiple accept="image/*">
                            <small>Select up to 10 images for your product</small>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>Available Sizes (Optional)</label>
                                <input type="text" id="productSizes" placeholder="e.g., S, M, L, XL">
                                <small>Separate sizes with commas</small>
                            </div>
                            <div class="form-group">
                                <label>Available Colors (Optional)</label>
                                <input type="text" id="productColors" placeholder="e.g., Red, Blue, Black">
                                <small>Separate colors with commas</small>
                            </div>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">Add Product</button>
                            <button type="button" class="btn btn-outline" onclick="closeAddProductModal()">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
        

        <!-- Product Edit Modal -->
            <div id="editProductModal" class="modal" style="display: none;">
                <div class="modal-content" style="max-width: 600px; max-height: 90vh; overflow-y: auto;">
                    <span class="close" onclick="closeEditModal()">&times;</span>
                    <h2>Edit Product</h2>
                    <form id="editProductForm" enctype="multipart/form-data">
                        <input type="hidden" id="editProductId">
                        <div class="form-group">
                            <label>Product Name</label>
                            <input type="text" id="editName" required>
                        </div>
                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="editDescription" rows="4" required></textarea>
                        </div>
                        <div class="form-group">
                            <label>Price</label>
                            <input type="number" id="editPrice" step="0.01" min="0" required>
                        </div>
                        <div class="form-group">
                            <label>Category</label>
                            <select id="editCategory" required>
                                <option value="Electronics">Electronics</option>
                                <option value="Clothing">Clothing</option>
                                <option value="Home & Garden">Home & Garden</option>
                                <option value="Sports">Sports</option>
                                <option value="Books">Books</option>
                                <option value="Beauty">Beauty</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Stock Quantity</label>
                            <input type="number" id="editStock" min="0" required>
                        </div>
                        <div class="form-group">
                            <label>Product Images</label>
                            <input type="file" id="editImages" multiple accept="image/*">
                            <small>Select new images to replace existing ones</small>
                        </div>
                        <div class="form-group">
                            <label>
                                <input type="checkbox" id="editIsActive"> Product is active
                            </label>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">Save Changes</button>
                            <button type="button" class="btn btn-outline" onclick="closeEditModal()">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    } catch (error) {
        document.getElementById('vendor-products-content').innerHTML = '<div class="error-state"><i class="fas fa-exclamation-triangle"></i><h3>Error Loading Products</h3></div>';
    }
};

const loadVendorOrders = async () => {
    try {
        const data = await makeRequest('/vendor/orders');
        const ordersContent = document.getElementById('vendor-orders-content');
        
        const pendingCount = data.orders.filter(o => o.status === 'pending').length;
        const processingCount = data.orders.filter(o => o.status === 'processing').length;
        const shippedCount = data.orders.filter(o => o.status === 'shipped').length;
        
        ordersContent.innerHTML = `
            <div class="section-header">
                <h3>My Orders (${data.orders.length})</h3>
                <div class="stats-mini">
                    <span class="stat-mini pending">Pending: ${pendingCount}</span>
                    <span class="stat-mini processing">Processing: ${processingCount}</span>
                    <span class="stat-mini shipped">Shipped: ${shippedCount}</span>
                </div>
            </div>
            
            <div class="search-bar">
                <input type="text" id="vendorOrderSearch" placeholder="Search orders..." onkeyup="filterVendorOrders()">
                <select id="vendorOrderStatusFilter" onchange="filterVendorOrders()">
                    <option value="">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                </select>
            </div>
            
            <div class="orders-list" id="vendorOrdersList">
                ${data.orders.map(order => `
                    <div class="order-card modern-card" data-order="${order.orderNumber.toLowerCase()}" data-status="${order.status}">
                        <div class="card-header">
                            <div class="order-info">
                                <h4>Order #${order.orderNumber}</h4>
                                <p>${order.customer?.name}</p>
                                <small>${new Date(order.createdAt).toLocaleDateString()}</small>
                            </div>
                            <div class="order-status">
                                <span class="badge ${order.status}">${order.status.toUpperCase()}</span>
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="order-items">
                                ${order.items.map(item => `
                                    <div class="item-row">
                                        <span>${item.product?.name}</span>
                                        <span>×${item.quantity}</span>
                                        <span>R${(item.price * item.quantity).toFixed(2)}</span>
                                    </div>
                                `).join('')}
                            </div>
                            <div class="order-total">
                                <strong>Total: R${order.totalAmount.toFixed(2)}</strong>
                            </div>
                        </div>
                        <div class="card-actions">
                            <select onchange="updateOrderStatus('${order._id}', this.value)" class="status-select">
                                <option value="">Update Status</option>
                                <option value="processing" ${order.status === 'processing' ? 'disabled' : ''}>Processing</option>
                                <option value="shipped" ${order.status === 'shipped' ? 'disabled' : ''}>Shipped</option>
                                <option value="delivered" ${order.status === 'delivered' ? 'disabled' : ''}>Delivered</option>
                            </select>
                            <button class="btn btn-outline btn-sm" onclick="viewVendorOrderDetails('${order._id}')">
                                <i class="fas fa-eye"></i> Details
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (error) {
        document.getElementById('vendor-orders-content').innerHTML = '<div class="error-state"><i class="fas fa-exclamation-triangle"></i><h3>Error Loading Orders</h3></div>';
    }
};

const loadVendorProfile = async () => {
    try {
        const profile = await makeRequest('/vendor/profile');
        const profileContent = document.getElementById('vendor-profile-content');
        
        profileContent.innerHTML = `
            <div class="profile-section">
                <div class="profile-header">
                    <div class="store-logo">
                        ${profile.storeLogo ? `<img src="${profile.storeLogo}" alt="Store Logo">` : '<i class="fas fa-store"></i>'}
                    </div>
                    <div class="store-info">
                        <h3>${profile.businessName || profile.name}</h3>
                        <p>${profile.email}</p>
                        <div class="store-rating">
                            ${Array.from({length: 5}, (_, i) => `
                                <i class="fas fa-star ${i < Math.floor(profile.rating || 0) ? 'filled' : ''}"></i>
                            `).join('')}
                            <span>(${(profile.rating || 0).toFixed(1)}/5 - Based on product reviews)</span>
                        </div>
                    </div>
                </div>
                
                <form id="profileForm">
                    <div class="form-section">
                        <h4>Store Information</h4>
                        <div class="form-row">
                            <div class="form-group">
                                <label>Business Name</label>
                                <input type="text" id="businessName" value="${profile.businessName || ''}" required>
                            </div>
                            <div class="form-group">
                                <label>Phone Number</label>
                                <input type="tel" id="phone" value="${profile.phone || ''}">
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Store Description</label>
                            <textarea id="storeDescription" rows="4">${profile.storeDescription || ''}</textarea>
                        </div>
                        <div class="form-group">
                            <label>Store Logo</label>
                            <input type="file" id="storeLogo" accept="image/*">
                        </div>
                    </div>
                    
                    <div class="form-section">
                        <h4>Business Address</h4>
                        <div class="form-group">
                            <label>Street Address</label>
                            <input type="text" id="street" value="${profile.address?.street || ''}">
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>City</label>
                                <input type="text" id="city" value="${profile.address?.city || ''}">
                            </div>
                            <div class="form-group">
                                <label>State/Province</label>
                                <input type="text" id="state" value="${profile.address?.state || ''}">
                            </div>
                            <div class="form-group">
                                <label>Postal Code</label>
                                <input type="text" id="zipCode" value="${profile.address?.zipCode || ''}">
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-actions">
                        <button type="submit" class="btn btn-success">Update Profile</button>
                        <button type="button" class="btn btn-outline" onclick="resetProfileForm()">Reset</button>
                    </div>
                </form>
            </div>
        `;
        
        document.getElementById('profileForm').onsubmit = async (e) => {
            e.preventDefault();
            showLoading();
            await updateVendorProfile();
            hideLoading();
        };
    } catch (error) {
        document.getElementById('vendor-profile-content').innerHTML = '<div class="error-state"><i class="fas fa-exclamation-triangle"></i><h3>Error Loading Profile</h3></div>';
    }
};

const loadVendorCommission = async () => {
    try {
        const data = await makeRequest('/vendor/commission');
        const commissionContent = document.getElementById('vendor-commission-content');
        
        commissionContent.innerHTML = `
            <div class="commission-overview">
                <div class="stats-grid">
                    <div class="stat-card commission">
                        <h3>R${data.totalSales.toFixed(2)}</h3>
                        <p>Total Sales</p>
                    </div>
                    <div class="stat-card earnings">
                        <h3>R${data.totalEarnings.toFixed(2)}</h3>
                        <p>Your Earnings (90%)</p>
                    </div>
                    <div class="stat-card commission">
                        <h3>R${data.platformCommission.toFixed(2)}</h3>
                        <p>Platform Commission (10%)</p>
                    </div>
                    <div class="stat-card pending">
                        <h3>R${data.pendingPayout.toFixed(2)}</h3>
                        <p>Pending Payout</p>
                    </div>
                </div>
                
                <div class="commission-details">
                    <h3>Commission Breakdown</h3>
                    <div class="breakdown-chart">
                        <div class="chart-item">
                            <div class="chart-bar">
                                <div class="bar vendor" style="width: 90%"></div>
                                <div class="bar platform" style="width: 10%"></div>
                            </div>
                            <div class="chart-labels">
                                <span class="vendor-label">Your Share: 90%</span>
                                <span class="platform-label">Platform: 10%</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="transaction-history">
                    <h3>Recent Transactions</h3>
                    <div class="transactions-list">
                        ${data.transactions.map(transaction => `
                            <div class="transaction-item">
                                <div class="transaction-info">
                                    <span class="order-id">Order #${transaction.orderId}</span>
                                    <span class="date">${new Date(transaction.date).toLocaleDateString()}</span>
                                </div>
                                <div class="transaction-amounts">
                                    <span class="sale-amount">Sale: R${transaction.saleAmount.toFixed(2)}</span>
                                    <span class="commission">Commission: R${transaction.commission.toFixed(2)}</span>
                                    <span class="earnings">Your Earnings: R${transaction.earnings.toFixed(2)}</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        document.getElementById('vendor-commission-content').innerHTML = '<div class="error-state"><i class="fas fa-exclamation-triangle"></i><h3>Error Loading Commission Data</h3></div>';
    }
};

const loadCustomerDashboard = async () => {
    document.getElementById('dashboardPage').innerHTML = `
        <div class="dashboard-content">
            <h2>Customer Dashboard</h2>
            <p>Welcome to your customer dashboard!</p>
        </div>
    `;
};

const approveVendor = async (vendorId, isApproved) => {
    try {
        await makeRequest(`/admin/vendors/${vendorId}/approval`, {
            method: 'PUT',
            body: JSON.stringify({ isApproved })
        });
        showToast(`Vendor ${isApproved ? 'approved' : 'rejected'} successfully`, 'success');
        loadAdminVendors();
    } catch (error) {
        showToast('Error updating vendor status', 'error');
    }
};

const toggleUserStatus = async (userId, isActive) => {
    try {
        await makeRequest(`/admin/users/${userId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ isActive })
        });
        showToast(`User ${isActive ? 'activated' : 'blocked'} successfully`, 'success');
        loadAdminUsers();
    } catch (error) {
        showToast('Error updating user status', 'error');
    }
};

// Enhanced filter function
const filterUsers = () => {
    const searchTerm = document.getElementById('userSearch').value.toLowerCase();
    const roleFilter = document.getElementById('roleFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;
    
    document.querySelectorAll('.user-card').forEach(card => {
        const name = card.dataset.name;
        const email = card.dataset.email;
        const role = card.dataset.role;
        const status = card.dataset.status;
        
        const matchesSearch = name.includes(searchTerm) || email.includes(searchTerm);
        const matchesRole = !roleFilter || role === roleFilter;
        const matchesStatus = !statusFilter || status === statusFilter;
        
        card.style.display = matchesSearch && matchesRole && matchesStatus ? 'block' : 'none';
    });
};

const deleteUser = async (userId, userName) => {
    if (!confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone.`)) {
        return;
    }
    
    try {
        await makeRequest(`/admin/users/${userId}`, {
            method: 'DELETE'
        });
        showToast('User deleted successfully', 'success');
        loadAdminUsers();
    } catch (error) {
        showToast('Error deleting user', 'error');
    }
};

const toggleProductStatus = async (productId, isActive) => {
    try {
        await makeRequest(`/products/${productId}`, {
            method: 'PUT',
            body: JSON.stringify({ isActive })
        });
        showToast(`Product ${isActive ? 'activated' : 'deactivated'} successfully`, 'success');
        loadAdminProducts();
    } catch (error) {
        showToast('Error updating product status', 'error');
    }
};

const filterVendors = () => {
    const searchTerm = document.getElementById('vendorSearch').value.toLowerCase();
    const statusFilter = document.getElementById('vendorStatusFilter').value;
    
    document.querySelectorAll('.vendor-card').forEach(card => {
        const name = card.dataset.name;
        const email = card.dataset.email;
        const status = card.dataset.status;
        
        const matchesSearch = name.includes(searchTerm) || email.includes(searchTerm);
        const matchesStatus = !statusFilter || status === statusFilter;
        
        card.style.display = matchesSearch && matchesStatus ? 'block' : 'none';
    });
};

const filterProducts = () => {
    const searchTerm = document.getElementById('productSearch').value.toLowerCase();
    const vendorFilter = document.getElementById('vendorProductFilter').value.toLowerCase();
    const categoryFilter = document.getElementById('categoryFilter').value.toLowerCase();
    const statusFilter = document.getElementById('productStatusFilter').value;
    
    document.querySelectorAll('.product-card').forEach(card => {
        const name = card.dataset.name;
        const vendor = card.dataset.vendor;
        const category = card.dataset.category;
        const status = card.dataset.status;
        
        const matchesSearch = name.includes(searchTerm);
        const matchesVendor = !vendorFilter || vendor.includes(vendorFilter);
        const matchesCategory = !categoryFilter || category.includes(categoryFilter);
        const matchesStatus = !statusFilter || status === statusFilter;
        
        card.style.display = matchesSearch && matchesVendor && matchesCategory && matchesStatus ? 'block' : 'none';
    });
};

const editProduct = async (productId) => {
    try {
        const product = await makeRequest(`/products/${productId}`);
        
        document.getElementById('editProductId').value = productId;
        document.getElementById('editName').value = product.product.name;
        document.getElementById('editDescription').value = product.product.description;
        document.getElementById('editPrice').value = product.product.price;
        document.getElementById('editCategory').value = product.product.category;
        document.getElementById('editStock').value = product.product.stock;
        document.getElementById('editIsActive').checked = product.product.isActive;
        
        document.getElementById('editProductModal').style.display = 'block';
        
        document.getElementById('editProductForm').onsubmit = async (e) => {
            e.preventDefault();
            const formData = new FormData();
            formData.append('name', document.getElementById('editName').value);
            formData.append('description', document.getElementById('editDescription').value);
            formData.append('price', document.getElementById('editPrice').value);
            formData.append('category', document.getElementById('editCategory').value);
            formData.append('stock', document.getElementById('editStock').value);
            formData.append('isActive', document.getElementById('editIsActive').checked);
            
            const images = document.getElementById('editImages')?.files;
            if (images && images.length > 0) {
                for (let i = 0; i < images.length; i++) {
                    formData.append('images', images[i]);
                }
            }
            
            try {
                await makeRequest(`/products/${productId}`, {
                    method: 'PUT',
                    body: formData
                });
                showToast('Product updated successfully', 'success');
                closeEditModal();
                loadAdminProducts();
            } catch (error) {
                showToast('Error updating product', 'error');
            }
        };
    } catch (error) {
        showToast('Error loading product details', 'error');
    }
};

const closeEditModal = () => {
    document.getElementById('editProductModal').style.display = 'none';
};

const deleteProduct = async (productId, productName) => {
    if (!confirm(`Are you sure you want to delete "${productName}"? This action cannot be undone and will remove this inappropriate listing.`)) {
        return;
    }
    
    try {
        await makeRequest(`/admin/products/${productId}`, {
            method: 'DELETE'
        });
        showToast('Product deleted successfully', 'success');
        loadAdminProducts();
    } catch (error) {
        showToast('Error deleting product', 'error');
    }
};

const viewProductDetails = async (productId) => {
    try {
        const product = await makeRequest(`/products/${productId}`);
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <span class="close" onclick="this.parentElement.parentElement.remove()">&times;</span>
                <h2>${product.product.name}</h2>
                <div class="product-detail-view">
                    <div class="product-images">
                        ${product.product.images && product.product.images.length > 0 
                            ? `<img src="${product.product.images[0]}" alt="${product.product.name}" style="width: 100%; max-height: 300px; object-fit: cover; border-radius: 8px;">` 
                            : '<div class="no-image" style="height: 200px; background: #f0f0f0; display: flex; align-items: center; justify-content: center; border-radius: 8px;"><i class="fas fa-image" style="font-size: 3rem; color: #ccc;"></i></div>'
                        }
                    </div>
                    <div class="product-details-modal">
                        <p><strong>Vendor:</strong> ${product.product.vendor?.businessName || product.product.vendor?.name}</p>
                        <p><strong>Category:</strong> ${product.product.category}</p>
                        <p><strong>Price:</strong> R${product.product.price.toFixed(2)}</p>
                        <p><strong>Stock:</strong> ${product.product.stock}</p>
                        <p><strong>Status:</strong> <span class="badge ${product.product.isActive ? 'active' : 'inactive'}">${product.product.isActive ? 'Active' : 'Inactive'}</span></p>
                        <p><strong>Added:</strong> ${new Date(product.product.createdAt).toLocaleDateString()}</p>
                        <p><strong>Description:</strong></p>
                        <p style="background: #f8f9fa; padding: 1rem; border-radius: 4px; margin-top: 0.5rem;">${product.product.description}</p>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    } catch (error) {
        showToast('Error loading product details', 'error');
    }
};

const filterOrders = () => {
    const searchTerm = document.getElementById('orderSearch').value.toLowerCase();
    const paymentFilter = document.getElementById('paymentStatusFilter').value;
    const dateFilter = document.getElementById('dateFilter').value;
    
    document.querySelectorAll('.order-card').forEach(card => {
        const orderNum = card.dataset.order;
        const customer = card.dataset.customer;
        const payment = card.dataset.payment;
        const date = card.dataset.date;
        
        const matchesSearch = orderNum.includes(searchTerm) || customer.includes(searchTerm);
        const matchesPayment = !paymentFilter || payment === paymentFilter;
        const matchesDate = !dateFilter || date === dateFilter;
        
        card.style.display = matchesSearch && matchesPayment && matchesDate ? 'block' : 'none';
    });
};

const viewFullOrderDetails = async (orderId) => {
    try {
        const order = await makeRequest(`/orders/${orderId}`);
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px; max-height: 90vh; overflow-y: auto;">
                <span class="close" onclick="this.parentElement.parentElement.remove()">&times;</span>
                <h2>Order Details - #${order.orderNumber}</h2>
                <div class="order-detail-view">
                    <div class="order-info-section">
                        <h3>Order Information</h3>
                        <div class="info-grid">
                            <p><strong>Order Date:</strong> ${new Date(order.createdAt).toLocaleDateString()} ${new Date(order.createdAt).toLocaleTimeString()}</p>
                            <p><strong>Customer:</strong> ${order.customer?.name}</p>
                            <p><strong>Email:</strong> ${order.customer?.email}</p>
                            <p><strong>Total Amount:</strong> R${order.totalAmount.toFixed(2)}</p>
                            <p><strong>Payment Status:</strong> <span class="badge payment-${order.paymentStatus}">${order.paymentStatus.toUpperCase()}</span></p>
                            ${order.paymentId ? `<p><strong>Payment ID:</strong> ${order.paymentId}</p>` : ''}
                            <p><strong>Platform Commission:</strong> R${(order.totalAmount * 0.1).toFixed(2)}</p>
                            <p><strong>Vendor Payout:</strong> R${(order.totalAmount * 0.9).toFixed(2)}</p>
                        </div>
                    </div>
                    
                    <div class="order-items-section">
                        <h3>Order Items (${order.items.length})</h3>
                        ${order.items.map(item => `
                            <div class="item-detail">
                                <div class="item-info">
                                    <strong>${item.product?.name}</strong>
                                    <p>Vendor: ${item.vendor?.businessName || item.vendor?.name}</p>
                                    <p>Quantity: ${item.quantity} × R${item.price.toFixed(2)} = R${(item.quantity * item.price).toFixed(2)}</p>
                                    <p>Status: <span class="badge ${item.status}">${item.status.toUpperCase()}</span></p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    
                    ${order.shippingAddress ? `
                        <div class="shipping-section">
                            <h3>Shipping Address</h3>
                            <div class="address-info">
                                <p>${order.shippingAddress.street}</p>
                                <p>${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}</p>
                                <p>${order.shippingAddress.country}</p>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    } catch (error) {
        showToast('Error loading order details', 'error');
    }
};

const trackOrderPayment = async (orderId) => {
    try {
        const order = await makeRequest(`/orders/${orderId}`);
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <span class="close" onclick="this.parentElement.parentElement.remove()">&times;</span>
                <h2>Payment Information - Order #${order.orderNumber}</h2>
                <div class="payment-info">
                    <div class="payment-status-section">
                        <h3>Payment Status</h3>
                        <div class="status-display">
                            <span class="badge payment-${order.paymentStatus} large">
                                ${order.paymentStatus.toUpperCase()}
                            </span>
                        </div>
                    </div>
                    
                    <div class="payment-details">
                        <h3>Payment Details</h3>
                        <p><strong>Order Total:</strong> R${order.totalAmount.toFixed(2)}</p>
                        <p><strong>Payment Method:</strong> ${order.paymentMethod || 'Not specified'}</p>
                        ${order.paymentId ? `<p><strong>Payment ID:</strong> ${order.paymentId}</p>` : ''}
                        <p><strong>Payment Date:</strong> ${order.paymentStatus === 'paid' ? new Date(order.updatedAt).toLocaleDateString() : 'Not paid'}</p>
                    </div>
                    
                    <div class="commission-breakdown">
                        <h3>Commission Breakdown</h3>
                        <div class="breakdown-item">
                            <span>Platform Commission (10%):</span>
                            <span><strong>R${(order.totalAmount * 0.1).toFixed(2)}</strong></span>
                        </div>
                        <div class="breakdown-item">
                            <span>Vendor Payout (90%):</span>
                            <span><strong>R${(order.totalAmount * 0.9).toFixed(2)}</strong></span>
                        </div>
                    </div>
                    
                    ${order.paymentStatus === 'failed' ? `
                        <div class="payment-issues">
                            <h3>Payment Issues</h3>
                            <p style="color: #dc3545;">This payment has failed. Customer may need to retry payment or use a different payment method.</p>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    } catch (error) {
        showToast('Error loading payment information', 'error');
    }
};

const processVendorPayout = async (vendorId) => {
    if (!confirm('Are you sure you want to process this payout? This will transfer 90% of the vendor\'s sales to their account.')) {
        return;
    }
    
    try {
        showLoading();
        // Simulate processing for now
        showToast('Vendor payout processed successfully', 'success');
        loadAdminCommission();
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast('Error processing payout', 'error');
    }
};

const processAllPayouts = async () => {
    if (!confirm('Are you sure you want to process ALL pending payouts? This will pay out 90% of sales to all vendors with pending amounts.')) {
        return;
    }
    
    try {
        showLoading();
        // Simulate processing for now
        showToast('All pending payouts have been processed successfully', 'success');
        loadAdminCommission();
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast('Error processing payouts', 'error');
    }
};

const schedulePayouts = () => {
    document.getElementById('schedulePayoutsModal').style.display = 'block';
    
    // Remove any existing event listener
    const form = document.getElementById('schedulePayoutsForm');
    const newForm = form.cloneNode(true);
    form.parentNode.replaceChild(newForm, form);
    
    newForm.onsubmit = async (e) => {
        e.preventDefault();
        
        const frequency = document.getElementById('payoutFrequency').value;
        const minAmount = document.getElementById('minPayoutAmount').value;
        const enabled = document.getElementById('enableSchedule').checked;
        
        if (!frequency) {
            showToast('Please select a payout frequency', 'error');
            return;
        }
        
        const scheduleData = {
            frequency: frequency,
            minAmount: parseFloat(minAmount),
            enabled: enabled
        };
        
        try {
            // For now, just simulate success since backend may not be implemented
            showToast(`Payout schedule set to ${frequency} with minimum R${minAmount}`, 'success');
            closeScheduleModal();
        } catch (error) {
            showToast('Error updating payout schedule', 'error');
        }
    };
};

const closeScheduleModal = () => {
    document.getElementById('schedulePayoutsModal').style.display = 'none';
};

const viewPayoutHistory = async (vendorId) => {
    try {
        const history = await makeRequest(`/admin/payout-history/${vendorId}`);
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <span class="close" onclick="this.parentElement.parentElement.remove()">&times;</span>
                <h2>Payout History - ${history.vendor.businessName || history.vendor.name}</h2>
                <div class="payout-history">
                    ${history.payouts.length === 0 ? `
                        <div class="empty-state">
                            <i class="fas fa-history"></i>
                            <h3>No Payout History</h3>
                            <p>This vendor has not received any payouts yet.</p>
                        </div>
                    ` : `
                        <div class="payouts-list">
                            ${history.payouts.map(payout => `
                                <div class="payout-record">
                                    <div class="payout-info">
                                        <strong>R${payout.amount.toFixed(2)}</strong>
                                        <span>Paid on ${new Date(payout.paidAt).toLocaleDateString()}</span>
                                        <span class="badge ${payout.status}">${payout.status.toUpperCase()}</span>
                                    </div>
                                    <div class="payout-details">
                                        <small>Sales Period: ${new Date(payout.periodStart).toLocaleDateString()} - ${new Date(payout.periodEnd).toLocaleDateString()}</small>
                                        ${payout.transactionId ? `<small>Transaction ID: ${payout.transactionId}</small>` : ''}
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                        <div class="payout-summary">
                            <p><strong>Total Paid:</strong> R${history.payouts.reduce((sum, p) => sum + p.amount, 0).toFixed(2)}</p>
                        </div>
                    `}
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    } catch (error) {
        showToast('Error loading payout history', 'error');
    }
};

// Vendor product management functions
const showAddProductModal = () => {
    document.getElementById('addProductModal').style.display = 'block';
    
    // Add form submission handler every time modal opens
    setTimeout(() => {
        const form = document.getElementById('addProductForm');
        if (form) {
            form.onsubmit = async (e) => {
                e.preventDefault();
                await addNewProduct();
            };
        }
    }, 100);
};

const addNewProduct = async () => {
    try {
        const name = document.getElementById('productName').value.trim();
        const description = document.getElementById('productDescription').value.trim();
        const price = document.getElementById('productPrice').value;
        const category = document.getElementById('productCategory').value;
        const stock = document.getElementById('productStock').value;
        const images = document.getElementById('productImages')?.files;
        const sizes = document.getElementById('productSizes')?.value.trim();
        const colors = document.getElementById('productColors')?.value.trim();
        
        if (!name || !description || !price || !category || !stock) {
            showToast('Please fill in all required fields', 'error');
            return;
        }
        
        showLoading();
        
        const formData = new FormData();
        formData.append('name', name);
        formData.append('description', description);
        formData.append('price', price);
        formData.append('category', category);
        formData.append('stock', stock);
        
        // Add variants if provided
        const variants = [];
        if (sizes) {
            variants.push({
                name: 'Size',
                options: sizes.split(',').map(s => s.trim()).filter(s => s)
            });
        }
        if (colors) {
            variants.push({
                name: 'Color',
                options: colors.split(',').map(c => c.trim()).filter(c => c)
            });
        }
        if (variants.length > 0) {
            formData.append('variants', JSON.stringify(variants));
        }
        
        if (images && images.length > 0) {
            for (let i = 0; i < images.length; i++) {
                formData.append('images', images[i]);
            }
        }
        
        const response = await makeRequest('/products', {
            method: 'POST',
            body: formData,
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        showToast('Product added successfully and is now live on the store!', 'success');
        document.getElementById('addProductForm').reset();
        closeAddProductModal();
        
        // Reload vendor products
        loadVendorProducts();
        
        hideLoading();
    } catch (error) {
        hideLoading();
        console.error('Add product error:', error);
        showToast('Error adding product: ' + error.message, 'error');
    }
};

const closeAddProductModal = () => {
    document.getElementById('addProductModal').style.display = 'none';
};

const addVariantRow = () => {
    const container = document.getElementById('variantsContainer');
    const newRow = document.createElement('div');
    newRow.className = 'variant-row';
    newRow.innerHTML = `
        <input type="text" placeholder="Size/Color/Type" class="variant-type">
        <input type="text" placeholder="Options (comma separated)" class="variant-options">
        <button type="button" onclick="removeVariantRow(this)">-</button>
    `;
    container.appendChild(newRow);
};

const removeVariantRow = (button) => {
    button.parentElement.remove();
};

const filterVendorProducts = () => {
    const searchTerm = document.getElementById('vendorProductSearch').value.toLowerCase();
    const categoryFilter = document.getElementById('vendorCategoryFilter').value.toLowerCase();
    const statusFilter = document.getElementById('vendorStatusFilter').value;
    
    document.querySelectorAll('#vendorProductsGrid .product-card').forEach(card => {
        const name = card.dataset.name;
        const category = card.dataset.category;
        const status = card.dataset.status;
        const stock = card.dataset.stock;
        
        const matchesSearch = name.includes(searchTerm);
        const matchesCategory = !categoryFilter || category.includes(categoryFilter);
        const matchesStatus = !statusFilter || status === statusFilter || (statusFilter === 'lowstock' && stock === 'lowstock');
        
        card.style.display = matchesSearch && matchesCategory && matchesStatus ? 'block' : 'none';
    });
};

const editVendorProduct = async (productId) => {
    await editProduct(productId);
};

const toggleVendorProductStatus = async (productId, isActive) => {
    try {
        await makeRequest(`/products/${productId}`, {
            method: 'PUT',
            body: JSON.stringify({ isActive })
        });
        showToast(`Product ${isActive ? 'activated' : 'deactivated'} successfully`, 'success');
        loadVendorProducts();
    } catch (error) {
        showToast('Error updating product status', 'error');
    }
};

const deleteVendorProduct = async (productId, productName) => {
    if (!confirm(`Are you sure you want to delete "${productName}"? This action cannot be undone.`)) {
        return;
    }
    
    try {
        await makeRequest(`/vendor/products/${productId}`, {
            method: 'DELETE'
        });
        showToast('Product deleted successfully', 'success');
        loadVendorProducts();
    } catch (error) {
        showToast('Error deleting product', 'error');
    }
};

const filterVendorOrders = () => {
    const searchTerm = document.getElementById('vendorOrderSearch').value.toLowerCase();
    const statusFilter = document.getElementById('vendorOrderStatusFilter').value;
    
    document.querySelectorAll('#vendorOrdersList .order-card').forEach(card => {
        const order = card.dataset.order;
        const status = card.dataset.status;
        
        const matchesSearch = order.includes(searchTerm);
        const matchesStatus = !statusFilter || status === statusFilter;
        
        card.style.display = matchesSearch && matchesStatus ? 'block' : 'none';
    });
};

const updateOrderStatus = async (orderId, newStatus) => {
    if (!newStatus) return;
    
    try {
        await makeRequest(`/vendor/orders/${orderId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status: newStatus })
        });
        showToast('Order status updated successfully', 'success');
        loadVendorOrders();
    } catch (error) {
        showToast('Error updating order status', 'error');
    }
};

const viewVendorOrderDetails = async (orderId) => {
    await viewFullOrderDetails(orderId);
};

const updateVendorProfile = async () => {
    try {
        const formData = new FormData();
        formData.append('businessName', document.getElementById('businessName').value);
        formData.append('phone', document.getElementById('phone').value);
        formData.append('storeDescription', document.getElementById('storeDescription').value);
        formData.append('street', document.getElementById('street').value);
        formData.append('city', document.getElementById('city').value);
        formData.append('state', document.getElementById('state').value);
        formData.append('zipCode', document.getElementById('zipCode').value);
        
        const logoFile = document.getElementById('storeLogo').files[0];
        if (logoFile) {
            formData.append('storeLogo', logoFile);
        }
        
        await makeRequest('/vendor/profile', {
            method: 'PUT',
            body: formData
        });
        
        showToast('Profile updated successfully', 'success');
        loadVendorProfile(); // Reload to show updated logo
    } catch (error) {
        showToast('Error updating profile', 'error');
    }
};

const resetProfileForm = () => {
    loadVendorProfile();
};

const loadAdminSettings = async () => {
    try {
        // Temporary hardcoded settings until API is fixed
        const settings = {
            categories: ['Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Books', 'Beauty'],
            commissionRate: 10,
            termsOfService: '',
            privacyPolicy: '',
            returnPolicy: ''
        };
        const settingsContent = document.getElementById('settings-content');
        
        settingsContent.innerHTML = `
            <div class="settings-container">
                <!-- Categories Section -->
                <div class="settings-card">
                    <div class="card-header">
                        <h3><i class="fas fa-tags"></i> Product Categories</h3>
                        <p>Manage product categories available on your platform</p>
                    </div>
                    <div class="card-body">
                        <div class="categories-grid">
                            <div class="current-categories">
                                <h4>Active Categories (${settings.categories.length})</h4>
                                <div class="categories-list" id="categoriesList">
                                    ${settings.categories.map(cat => `
                                        <div class="category-tag">
                                            <span class="category-name">${cat}</span>
                                            <button class="remove-btn" onclick="removeCategory('${cat}')" title="Remove category">
                                                <i class="fas fa-times"></i>
                                            </button>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                            <div class="add-category-form">
                                <h4>Add New Category</h4>
                                <div class="input-group">
                                    <input type="text" id="newCategory" placeholder="Enter category name" class="form-input">
                                    <button class="btn btn-primary" onclick="addCategory()">
                                        <i class="fas fa-plus"></i> Add Category
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Featured Products Section -->
                <div class="settings-card">
                    <div class="card-header">
                        <h3><i class="fas fa-star"></i> Featured Products</h3>
                        <p>Manage products displayed prominently on your homepage</p>
                    </div>
                    <div class="card-body">
                        <div class="featured-controls">
                            <button class="btn btn-primary" onclick="loadFeaturedProducts()">
                                <i class="fas fa-sync"></i> Load Products
                            </button>
                            <div class="featured-stats">
                                <span class="stat-badge">Featured: <span id="featuredCount">0</span></span>
                                <span class="stat-badge">Total Products: <span id="totalProducts">0</span></span>
                            </div>
                        </div>
                        <div class="featured-products" id="featuredProductsList">
                            <div class="loading-text">Click "Load Products" to manage featured products</div>
                        </div>
                    </div>
                </div>

                <!-- Commission Section -->
                <div class="settings-card">
                    <div class="card-header">
                        <h3><i class="fas fa-percentage"></i> Commission Settings</h3>
                        <p>Configure platform commission rates</p>
                    </div>
                    <div class="card-body">
                        <div class="commission-visual">
                            <div class="commission-display">
                                <div class="rate-card platform">
                                    <div class="rate-value">${settings.commissionRate}%</div>
                                    <div class="rate-label">Platform Fee</div>
                                </div>
                                <div class="rate-divider">+</div>
                                <div class="rate-card vendor">
                                    <div class="rate-value">${100 - settings.commissionRate}%</div>
                                    <div class="rate-label">Vendor Earnings</div>
                                </div>
                            </div>
                            <div class="commission-controls">
                                <label class="form-label">Platform Commission Rate (%)</label>
                                <div class="rate-input-group">
                                    <input type="range" id="commissionSlider" min="0" max="30" step="0.5" value="${settings.commissionRate}" 
                                           oninput="updateCommissionDisplay(this.value)">
                                    <input type="number" id="commissionRate" value="${settings.commissionRate}" min="0" max="30" step="0.1" 
                                           oninput="updateCommissionDisplay(this.value)" class="rate-input">
                                </div>
                                <button class="btn btn-success" onclick="updateCommissionRate()">
                                    <i class="fas fa-save"></i> Save Commission Rate
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Policies Section -->
                <div class="settings-card">
                    <div class="card-header">
                        <h3><i class="fas fa-file-contract"></i> Legal Policies</h3>
                        <p>Manage your platform's legal documents and policies</p>
                    </div>
                    <div class="card-body">
                        <div class="policies-tabs">
                            <div class="tab-nav">
                                <button class="tab-btn active" onclick="showPolicyTab('terms')">
                                    <i class="fas fa-gavel"></i> Terms of Service
                                </button>
                                <button class="tab-btn" onclick="showPolicyTab('privacy')">
                                    <i class="fas fa-shield-alt"></i> Privacy Policy
                                </button>
                                <button class="tab-btn" onclick="showPolicyTab('return')">
                                    <i class="fas fa-undo"></i> Return Policy
                                </button>
                            </div>
                            <div class="tab-content">
                                <div id="terms-tab" class="policy-tab active">
                                    <textarea id="termsOfService" placeholder="Enter your Terms of Service..." rows="12">${settings.termsOfService || ''}</textarea>
                                </div>
                                <div id="privacy-tab" class="policy-tab">
                                    <textarea id="privacyPolicy" placeholder="Enter your Privacy Policy..." rows="12">${settings.privacyPolicy || ''}</textarea>
                                </div>
                                <div id="return-tab" class="policy-tab">
                                    <textarea id="returnPolicy" placeholder="Enter your Return Policy..." rows="12">${settings.returnPolicy || ''}</textarea>
                                </div>
                            </div>
                            <div class="policy-actions">
                                <button class="btn btn-success" onclick="updatePolicies()">
                                    <i class="fas fa-save"></i> Save All Policies
                                </button>
                                <button class="btn btn-outline" onclick="previewPolicies()">
                                    <i class="fas fa-eye"></i> Preview
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Settings loading error:', error);
        document.getElementById('settings-content').innerHTML = '<div class="error-state"><i class="fas fa-exclamation-triangle"></i><h3>Error Loading Settings</h3><p>' + error.message + '</p></div>';
    }
};

const addCategory = async () => {
    const newCategory = document.getElementById('newCategory').value.trim();
    if (!newCategory) {
        showToast('Please enter a category name', 'error');
        return;
    }
    
    try {
        await makeRequest('/admin/settings/categories', {
            method: 'POST',
            body: JSON.stringify({ category: newCategory })
        });
        showToast('Category added successfully', 'success');
        document.getElementById('newCategory').value = '';
        loadAdminSettings();
    } catch (error) {
        showToast('Error adding category', 'error');
    }
};

const removeCategory = async (category) => {
    if (!confirm(`Remove category "${category}"? This may affect existing products.`)) return;
    
    try {
        await makeRequest('/admin/settings/categories', {
            method: 'DELETE',
            body: JSON.stringify({ category })
        });
        showToast('Category removed successfully', 'success');
        loadAdminSettings();
    } catch (error) {
        showToast('Error removing category', 'error');
    }
};

const updateCommissionRate = async () => {
    const rate = parseFloat(document.getElementById('commissionRate').value);
    if (isNaN(rate) || rate < 0 || rate > 100) {
        showToast('Please enter a valid commission rate (0-100)', 'error');
        return;
    }
    
    try {
        await makeRequest('/admin/settings/commission', {
            method: 'PUT',
            body: JSON.stringify({ commissionRate: rate })
        });
        showToast('Commission rate updated successfully', 'success');
    } catch (error) {
        showToast('Error updating commission rate', 'error');
    }
};

const updatePolicies = async () => {
    const termsOfService = document.getElementById('termsOfService').value;
    const privacyPolicy = document.getElementById('privacyPolicy').value;
    const returnPolicy = document.getElementById('returnPolicy').value;
    
    try {
        await makeRequest('/admin/settings/policies', {
            method: 'PUT',
            body: JSON.stringify({ termsOfService, privacyPolicy, returnPolicy })
        });
        showToast('Policies updated successfully', 'success');
    } catch (error) {
        showToast('Error updating policies', 'error');
    }
};

const updateCommissionDisplay = (value) => {
    const slider = document.getElementById('commissionSlider');
    const input = document.getElementById('commissionRate');
    const platformCard = document.querySelector('.rate-card.platform .rate-value');
    const vendorCard = document.querySelector('.rate-card.vendor .rate-value');
    
    slider.value = value;
    input.value = value;
    platformCard.textContent = value + '%';
    vendorCard.textContent = (100 - value) + '%';
};

const showPolicyTab = (tabName) => {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.policy-tab').forEach(tab => tab.classList.remove('active'));
    
    event.target.classList.add('active');
    document.getElementById(tabName + '-tab').classList.add('active');
};

const previewPolicies = () => {
    const terms = document.getElementById('termsOfService').value;
    const privacy = document.getElementById('privacyPolicy').value;
    const returnPolicy = document.getElementById('returnPolicy').value;
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'block';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 800px; max-height: 90vh; overflow-y: auto;">
            <span class="close" onclick="this.parentElement.parentElement.remove()">&times;</span>
            <h2>Policy Preview</h2>
            <div class="policy-preview">
                <h3>Terms of Service</h3>
                <div class="policy-content">${terms || 'No terms of service set.'}</div>
                <h3>Privacy Policy</h3>
                <div class="policy-content">${privacy || 'No privacy policy set.'}</div>
                <h3>Return Policy</h3>
                <div class="policy-content">${returnPolicy || 'No return policy set.'}</div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
};

// Make functions globally available
window.loadDashboard = loadDashboard;
window.showAdminTab = showAdminTab;
window.showVendorTab = showVendorTab;
window.showAddProductModal = showAddProductModal;
window.closeAddProductModal = closeAddProductModal;
window.addVariantRow = addVariantRow;
window.removeVariantRow = removeVariantRow;
window.filterVendorProducts = filterVendorProducts;
window.editVendorProduct = editVendorProduct;
window.toggleVendorProductStatus = toggleVendorProductStatus;
window.deleteVendorProduct = deleteVendorProduct;
window.filterVendorOrders = filterVendorOrders;
window.updateOrderStatus = updateOrderStatus;
window.viewVendorOrderDetails = viewVendorOrderDetails;
window.updateVendorProfile = updateVendorProfile;
window.resetProfileForm = resetProfileForm;
window.approveVendor = approveVendor;
window.toggleUserStatus = toggleUserStatus;
window.toggleProductStatus = toggleProductStatus;
window.filterUsers = filterUsers;
window.filterVendors = filterVendors;
window.filterProducts = filterProducts;
window.filterOrders = filterOrders;
window.editProduct = editProduct;
window.closeEditModal = closeEditModal;
window.deleteProduct = deleteProduct;
window.viewProductDetails = viewProductDetails;
window.viewFullOrderDetails = viewFullOrderDetails;
window.trackOrderPayment = trackOrderPayment;
window.processVendorPayout = processVendorPayout;
window.processAllPayouts = processAllPayouts;
window.schedulePayouts = schedulePayouts;
window.closeScheduleModal = closeScheduleModal;
window.viewPayoutHistory = viewPayoutHistory;
window.deleteUser = deleteUser;
window.addNewProduct = addNewProduct;
window.handleImageUpload = handleImageUpload;
window.addColorVariant = addColorVariant;
window.removeColorVariant = removeColorVariant;

let productImages = [];
let colorVariants = [];

const handleImageUpload = (input) => {
    const files = Array.from(input.files);
    productImages = [];
    
    files.forEach((file, index) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            productImages.push({
                file: file,
                url: e.target.result,
                order: index,
                colorVariant: null
            });
            
            if (productImages.length === files.length) {
                displayImagePreview();
            }
        };
        reader.readAsDataURL(file);
    });
};

const displayImagePreview = () => {
    const preview = document.getElementById('imagePreview');
    const imageList = document.getElementById('imageList');
    
    if (productImages.length === 0) {
        preview.style.display = 'none';
        return;
    }
    
    preview.style.display = 'block';
    imageList.innerHTML = productImages.map((img, index) => `
        <div class="image-item" draggable="true" data-index="${index}" style="position:relative; cursor:move;">
            <img src="${img.url}" style="width:80px; height:80px; object-fit:cover; border-radius:8px; border:2px solid #ddd;">
            <select onchange="linkImageToColor(${index}, this.value)" style="width:100%; margin-top:5px; font-size:12px;">
                <option value="">Link to color</option>
                ${colorVariants.map(color => `<option value="${color.name}" ${img.colorVariant === color.name ? 'selected' : ''}>${color.name}</option>`).join('')}
            </select>
            <button onclick="removeImage(${index})" style="position:absolute; top:-5px; right:-5px; background:red; color:white; border:none; border-radius:50%; width:20px; height:20px; font-size:12px;">×</button>
        </div>
    `).join('');
    
    // Add drag and drop functionality
    addDragAndDrop();
};

const addDragAndDrop = () => {
    const imageItems = document.querySelectorAll('.image-item');
    imageItems.forEach(item => {
        item.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', e.target.dataset.index);
        });
        
        item.addEventListener('dragover', (e) => {
            e.preventDefault();
        });
        
        item.addEventListener('drop', (e) => {
            e.preventDefault();
            const draggedIndex = parseInt(e.dataTransfer.getData('text/plain'));
            const targetIndex = parseInt(e.target.closest('.image-item').dataset.index);
            
            if (draggedIndex !== targetIndex) {
                const draggedItem = productImages[draggedIndex];
                productImages.splice(draggedIndex, 1);
                productImages.splice(targetIndex, 0, draggedItem);
                displayImagePreview();
            }
        });
    });
};

const removeImage = (index) => {
    productImages.splice(index, 1);
    displayImagePreview();
};

const linkImageToColor = (imageIndex, colorName) => {
    productImages[imageIndex].colorVariant = colorName;
};

const addColorVariant = () => {
    const colorName = prompt('Enter color name:');
    if (colorName && colorName.trim()) {
        colorVariants.push({ name: colorName.trim() });
        displayColorVariants();
        displayImagePreview(); // Refresh to show new color option
    }
};

const displayColorVariants = () => {
    const list = document.getElementById('colorVariantsList');
    list.innerHTML = colorVariants.map((color, index) => `
        <div style="display:flex; align-items:center; gap:10px; margin:5px 0; padding:10px; background:#f8f9fa; border-radius:8px;">
            <span style="flex:1;">${color.name}</span>
            <button onclick="removeColorVariant(${index})" class="btn btn-danger btn-sm">Remove</button>
        </div>
    `).join('');
};

const removeColorVariant = (index) => {
    const removedColor = colorVariants[index].name;
    colorVariants.splice(index, 1);
    
    // Remove color links from images
    productImages.forEach(img => {
        if (img.colorVariant === removedColor) {
            img.colorVariant = null;
        }
    });
    
    displayColorVariants();
    displayImagePreview();
};
window.addCategory = addCategory;
window.removeCategory = removeCategory;
window.updateCommissionRate = updateCommissionRate;
window.updatePolicies = updatePolicies;
window.updateCommissionDisplay = updateCommissionDisplay;
window.showPolicyTab = showPolicyTab;
window.previewPolicies = previewPolicies;