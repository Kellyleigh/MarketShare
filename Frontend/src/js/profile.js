// Profile Management
document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login.html';
        return;
    }

    loadProfile();
    loadOrderHistory();
});

// Load user profile
async function loadProfile() {
    try {
        const response = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await response.json();
        const user = data.user;
        
        document.getElementById('userName').value = user.name || '';
        document.getElementById('userEmail').value = user.email || '';
        
        // Handle address object
        let addressText = '';
        if (user.address && typeof user.address === 'object') {
            const parts = [];
            if (user.address.street) parts.push(user.address.street);
            if (user.address.city) parts.push(user.address.city);
            if (user.address.state) parts.push(user.address.state);
            if (user.address.zipCode) parts.push(user.address.zipCode);
            if (user.address.country) parts.push(user.address.country);
            addressText = parts.join(', ');
        } else if (typeof user.address === 'string') {
            addressText = user.address;
        }
        document.getElementById('userAddress').value = addressText;
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

// Update profile
async function updateProfile() {
    const name = document.getElementById('userName').value;
    const address = document.getElementById('userAddress').value;

    try {
        const response = await fetch('/api/users/profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ name, address })
        });

        if (response.ok) {
            alert('Profile updated successfully');
        } else {
            alert('Failed to update profile');
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        alert('Error updating profile');
    }
}

// Load order history
async function loadOrderHistory() {
    try {
        const response = await fetch('/api/orders/my-orders', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch orders');
        }
        
        const orders = await response.json();
        const ordersList = document.getElementById('ordersList');
        
        if (!orders || orders.length === 0) {
            ordersList.innerHTML = `
                <div class="empty-orders">
                    <i class="fas fa-shopping-bag" style="font-size: 3rem; color: #ccc; margin-bottom: 1rem;"></i>
                    <h3>No Orders Yet</h3>
                    <p>You haven't placed any orders yet.</p>
                    <a href="/" class="btn-primary" style="display: inline-block; margin-top: 1rem; text-decoration: none;">Start Shopping</a>
                </div>
            `;
            return;
        }
        
        ordersList.innerHTML = orders.map(order => {
            const overallStatus = getOverallOrderStatus(order.items);
            const itemCount = order.items.length;
            
            return `
                <div class="order-card">
                    <div class="order-card-header">
                        <div class="order-info">
                            <h3>Order #${order.orderNumber || order._id.slice(-8)}</h3>
                            <p class="order-date">
                                <i class="fas fa-calendar"></i> 
                                ${new Date(order.createdAt).toLocaleDateString('en-US', { 
                                    year: 'numeric', 
                                    month: 'long', 
                                    day: 'numeric' 
                                })}
                            </p>
                        </div>
                        <div class="order-status">
                            <span class="status-badge ${overallStatus.class}">
                                <i class="fas fa-${overallStatus.icon}"></i>
                                ${overallStatus.text}
                            </span>
                        </div>
                    </div>
                    
                    <div class="order-summary">
                        <div class="summary-item">
                            <i class="fas fa-box"></i>
                            <span>${itemCount} item${itemCount !== 1 ? 's' : ''}</span>
                        </div>
                        <div class="summary-item">
                            <i class="fas fa-credit-card"></i>
                            <span>R${order.totalAmount.toFixed(2)}</span>
                        </div>
                        <div class="summary-item">
                            <i class="fas fa-${order.paymentStatus === 'paid' ? 'check-circle' : 'clock'}"></i>
                            <span>${order.paymentStatus}</span>
                        </div>
                    </div>
                    
                    <div class="order-items-preview">
                        ${order.items.slice(0, 2).map(item => `
                            <div class="item-preview">
                                <span class="item-name">${item.product?.name || 'Product'}</span>
                                <span class="item-qty">×${item.quantity}</span>
                            </div>
                        `).join('')}
                        ${order.items.length > 2 ? `
                            <div class="more-items">+${order.items.length - 2} more item${order.items.length - 2 !== 1 ? 's' : ''}</div>
                        ` : ''}
                    </div>
                    
                    <div class="order-actions">
                        <button onclick="viewOrderDetails('${order._id}')" class="btn-outline">
                            <i class="fas fa-eye"></i> Details
                        </button>
                        <button onclick="trackOrder('${order._id}')" class="btn-primary">
                            <i class="fas fa-truck"></i> Track
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading orders:', error);
        const ordersList = document.getElementById('ordersList');
        ordersList.innerHTML = `
            <div class="empty-orders">
                <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #dc3545; margin-bottom: 1rem;"></i>
                <h3>Error Loading Orders</h3>
                <p>Unable to load your order history. Please try again.</p>
                <button onclick="loadOrderHistory()" class="btn-primary" style="margin-top: 1rem;">Retry</button>
            </div>
        `;
    }
}

// View order details
async function viewOrderDetails(orderId) {
    try {
        const response = await fetch(`/api/orders/${orderId}`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch order details');
        }
        
        const order = await response.json();
        showOrderModal(order, 'details');
    } catch (error) {
        console.error('Error loading order details:', error);
        alert('Error loading order details');
    }
}

// Track order
async function trackOrder(orderId) {
    try {
        const response = await fetch(`/api/orders/${orderId}`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch order tracking');
        }
        
        const order = await response.json();
        showOrderModal(order, 'tracking');
    } catch (error) {
        console.error('Error loading order tracking:', error);
        alert('Error loading order tracking');
    }
}

// Show order modal
function showOrderModal(order, type) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'orderModal';
    
    const isTracking = type === 'tracking';
    const title = isTracking ? 'Order Tracking' : 'Order Details';
    
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <span class="close" onclick="closeOrderModal()">&times;</span>
            <h2><i class="fas fa-${isTracking ? 'truck' : 'receipt'}"></i> ${title}</h2>
            
            <div class="order-info">
                <div class="info-row">
                    <strong>Order Number:</strong> ${order.orderNumber}
                </div>
                <div class="info-row">
                    <strong>Order Date:</strong> ${new Date(order.createdAt).toLocaleDateString()}
                </div>
                <div class="info-row">
                    <strong>Total Amount:</strong> R${order.totalAmount.toFixed(2)}
                </div>
                <div class="info-row">
                    <strong>Payment Status:</strong> 
                    <span class="status-badge ${order.paymentStatus}">${order.paymentStatus}</span>
                </div>
            </div>
            
            ${isTracking ? `
                <div class="tracking-section">
                    <h3>Delivery Tracking</h3>
                    ${order.items.map(item => `
                        <div class="tracking-item">
                            <div class="product-name">${item.product?.name}</div>
                            <div class="tracking-progress">
                                <div class="progress-step ${['placed', 'confirmed', 'shipped', 'delivered'].indexOf(item.status) >= 0 ? 'completed' : ''}">
                                    <div class="step-icon"><i class="fas fa-shopping-cart"></i></div>
                                    <div class="step-label">Placed</div>
                                </div>
                                <div class="progress-line ${['confirmed', 'shipped', 'delivered'].indexOf(item.status) >= 0 ? 'completed' : ''}"></div>
                                <div class="progress-step ${['confirmed', 'shipped', 'delivered'].indexOf(item.status) >= 0 ? 'completed' : ''}">
                                    <div class="step-icon"><i class="fas fa-check"></i></div>
                                    <div class="step-label">Confirmed</div>
                                </div>
                                <div class="progress-line ${['shipped', 'delivered'].indexOf(item.status) >= 0 ? 'completed' : ''}"></div>
                                <div class="progress-step ${['shipped', 'delivered'].indexOf(item.status) >= 0 ? 'completed' : ''}">
                                    <div class="step-icon"><i class="fas fa-truck"></i></div>
                                    <div class="step-label">Shipped</div>
                                </div>
                                <div class="progress-line ${item.status === 'delivered' ? 'completed' : ''}"></div>
                                <div class="progress-step ${item.status === 'delivered' ? 'completed' : ''}">
                                    <div class="step-icon"><i class="fas fa-home"></i></div>
                                    <div class="step-label">Delivered</div>
                                </div>
                            </div>
                            <div class="current-status">
                                Current Status: <strong class="status-${item.status}">${item.status.toUpperCase()}</strong>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : `
                <div class="order-details-section">
                    <h3>Order Items</h3>
                    <div class="items-list">
                        ${order.items.map(item => `
                            <div class="detail-item">
                                <div class="item-info">
                                    <strong>${item.product?.name}</strong>
                                    <div>Quantity: ${item.quantity}</div>
                                    <div>Price: R${item.price.toFixed(2)} each</div>
                                    <div>Subtotal: R${(item.price * item.quantity).toFixed(2)}</div>
                                </div>
                                <div class="item-status">
                                    <span class="status-badge ${item.status}">${item.status}</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    
                    ${order.shippingAddress ? `
                        <h3>Shipping Address</h3>
                        <div class="address-info">
                            ${order.shippingAddress.street}<br>
                            ${order.shippingAddress.city}, ${order.shippingAddress.state}<br>
                            ${order.shippingAddress.zipCode}, ${order.shippingAddress.country}
                        </div>
                    ` : ''}
                </div>
            `}
            
            <div class="modal-actions">
                <button onclick="closeOrderModal()" class="btn-secondary">Close</button>
                ${!isTracking ? `<button onclick="trackOrder('${order._id}')" class="btn-primary">Track Order</button>` : ''}
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    modal.style.display = 'block';
    
    // Close on outside click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeOrderModal();
        }
    });
}

// Close order modal
function closeOrderModal() {
    const modal = document.getElementById('orderModal');
    if (modal) {
        modal.remove();
    }
}

// Get overall order status
function getOverallOrderStatus(items) {
    const statuses = items.map(item => item.status);
    
    if (statuses.every(status => status === 'delivered')) {
        return { text: 'Delivered', class: 'delivered', icon: 'check-circle' };
    } else if (statuses.some(status => status === 'shipped')) {
        return { text: 'In Transit', class: 'shipped', icon: 'truck' };
    } else if (statuses.some(status => status === 'confirmed')) {
        return { text: 'Processing', class: 'confirmed', icon: 'cog' };
    } else {
        return { text: 'Order Placed', class: 'placed', icon: 'shopping-cart' };
    }
}

// Tab switching
function showProfileTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Update tab content
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');
    
    // Load orders if switching to orders tab
    if (tabName === 'orders') {
        loadOrderHistory();
    }
}

// Make showProfileTab globally available
window.showProfileTab = showProfileTab;

// Logout function
function logout() {
    localStorage.removeItem('token');
    window.location.href = '/login.html';
}