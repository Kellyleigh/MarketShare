// Shopping Cart Management

let cart = [];

// Initialize cart based on user authentication
const initializeCart = () => {
    if (currentUser) {
        // Load user-specific cart
        const userCart = localStorage.getItem(`cart_${currentUser.id}`);
        cart = userCart ? JSON.parse(userCart) : [];
    } else {
        // Clear cart if no user is logged in
        cart = [];
    }
    updateCartUI();
};

// Add product to cart
const addToCart = async (productId, quantity = 1, variant = null) => {
    try {
        // Get product details
        const data = await makeRequest(`/products/${productId}`);
        const product = data.product;
        
        if (product.stock < quantity) {
            showToast('Insufficient stock available', 'error');
            return;
        }
        
        // Check if product already in cart
        const existingItemIndex = cart.findIndex(item => 
            item.productId === productId && item.variant === variant
        );
        
        if (existingItemIndex > -1) {
            // Update quantity
            const newQuantity = cart[existingItemIndex].quantity + quantity;
            if (newQuantity > product.stock) {
                showToast('Cannot add more items than available stock', 'error');
                return;
            }
            cart[existingItemIndex].quantity = newQuantity;
        } else {
            // Add new item
            cart.push({
                productId,
                name: product.name,
                price: product.price,
                image: product.images?.[0] || null,
                vendor: product.vendor?.businessName || product.vendor?.name,
                vendorId: product.vendor?._id,
                quantity,
                variant,
                stock: product.stock
            });
        }
        
        updateCartStorage();
        updateCartUI();
        showToast('Product added to cart', 'success');
        
    } catch (error) {
        showToast('Error adding product to cart', 'error');
        console.error('Error adding to cart:', error);
    }
};

// Remove item from cart
const removeFromCart = (productId, variant = null) => {
    const variantToMatch = variant === 'null' || variant === '' ? null : variant;
    
    cart = cart.filter(item => {
        const itemVariant = item.variant === 'null' || item.variant === '' ? null : item.variant;
        return !(item.productId === productId && itemVariant === variantToMatch);
    });
    
    updateCartStorage();
    updateCartUI();
    loadCart(); // Refresh cart display
    showToast('Item removed from cart', 'success');
};

// Update item quantity
const updateCartQuantity = (productId, newQuantity, variant = null) => {
    const variantToMatch = variant === 'null' || variant === '' ? null : variant;
    
    const itemIndex = cart.findIndex(item => {
        const itemVariant = item.variant === 'null' || item.variant === '' ? null : item.variant;
        return item.productId === productId && itemVariant === variantToMatch;
    });
    
    if (itemIndex > -1) {
        if (newQuantity <= 0) {
            removeFromCart(productId, variant);
            return;
        }
        
        if (newQuantity > cart[itemIndex].stock) {
            showToast('Cannot exceed available stock', 'error');
            return;
        }
        
        cart[itemIndex].quantity = newQuantity;
        updateCartStorage();
        updateCartUI();
        loadCart(); // Refresh cart display
    }
};

// Update cart in localStorage
const updateCartStorage = () => {
    if (currentUser) {
        localStorage.setItem(`cart_${currentUser.id}`, JSON.stringify(cart));
    }
    // Remove generic cart storage
    localStorage.removeItem('cart');
};

// Update cart UI (cart count in navigation)
const updateCartUI = () => {
    const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
    const cartCountElement = document.getElementById('cartCount');
    if (cartCountElement) {
        cartCountElement.textContent = cartCount;
    }
};

// Calculate cart total
const calculateCartTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
};

// Load and display cart
const loadCart = () => {
    const cartItemsContainer = document.getElementById('cartItems');
    const cartTotalElement = document.getElementById('cartTotal');
    
    if (!cartItemsContainer) return;
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart" style="font-size: 4rem; color: #ccc; margin-bottom: 1rem;"></i>
                <h3>Your cart is empty</h3>
                <p>Add some products to get started!</p>
                <button class="btn-primary" onclick="showPage('productsPage'); loadProducts()">
                    Continue Shopping
                </button>
            </div>
        `;
        if (cartTotalElement) cartTotalElement.textContent = '0.00';
        return;
    }
    
    cartItemsContainer.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-image">
                ${item.image 
                    ? `<img src="${item.image}" alt="${item.name}">` 
                    : '<i class="fas fa-image"></i>'
                }
            </div>
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <p>by ${item.vendor}</p>
                ${item.variant ? `<p><small>Variant: ${item.variant}</small></p>` : ''}
                <p class="item-price">R${item.price.toFixed(2)} each</p>
            </div>
            <div class="cart-item-controls">
                <button class="quantity-btn" onclick="updateCartQuantity('${item.productId}', ${item.quantity - 1}, ${item.variant ? `'${item.variant}'` : 'null'})">
                    -
                </button>
                <span class="quantity">${item.quantity}</span>
                <button class="quantity-btn" onclick="updateCartQuantity('${item.productId}', ${item.quantity + 1}, ${item.variant ? `'${item.variant}'` : 'null'})">
                    +
                </button>
                <button class="remove-btn" onclick="removeFromCart('${item.productId}', ${item.variant ? `'${item.variant}'` : 'null'})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
            <div class="item-total">
                R${(item.price * item.quantity).toFixed(2)}
            </div>
        </div>
    `).join('');
    
    const total = calculateCartTotal();
    if (cartTotalElement) {
        cartTotalElement.textContent = total.toFixed(2);
    }
    
    // Update checkout total as well
    const checkoutTotalElement = document.getElementById('checkoutTotal');
    if (checkoutTotalElement) {
        checkoutTotalElement.textContent = total.toFixed(2);
    }
};

// Clear entire cart
const clearCart = () => {
    if (confirm('Are you sure you want to clear your cart?')) {
        cart = [];
        updateCartStorage();
        updateCartUI();
        loadCart();
        showToast('Cart cleared', 'success');
    }
};

// Proceed to checkout
const proceedToCheckout = () => {
    if (!currentUser) {
        showToast('Please login to proceed to checkout', 'error');
        document.getElementById('loginModal').style.display = 'block';
        return;
    }
    
    if (cart.length === 0) {
        showToast('Your cart is empty', 'error');
        return;
    }
    
    showPage('checkoutPage');
    loadCheckout();
};

// Load checkout page
const loadCheckout = () => {
    const checkoutItemsContainer = document.getElementById('checkoutItems');
    const checkoutTotalElement = document.getElementById('checkoutTotal');
    
    if (!checkoutItemsContainer) return;
    
    // Group items by vendor
    const itemsByVendor = cart.reduce((groups, item) => {
        const vendorId = item.vendorId || 'unknown';
        if (!groups[vendorId]) {
            groups[vendorId] = {
                vendor: item.vendor,
                items: []
            };
        }
        groups[vendorId].items.push(item);
        return groups;
    }, {});
    
    checkoutItemsContainer.innerHTML = Object.entries(itemsByVendor).map(([vendorId, group]) => `
        <div class="vendor-group">
            <h4>Items from ${group.vendor}</h4>
            ${group.items.map(item => `
                <div class="checkout-item">
                    <div class="item-info">
                        <span class="item-name">${item.name}</span>
                        ${item.variant ? `<small>(${item.variant})</small>` : ''}
                    </div>
                    <div class="item-quantity">Qty: ${item.quantity}</div>
                    <div class="item-price">R${(item.price * item.quantity).toFixed(2)}</div>
                </div>
            `).join('')}
        </div>
    `).join('');
    
    const total = calculateCartTotal();
    if (checkoutTotalElement) {
        checkoutTotalElement.textContent = total.toFixed(2);
    }
    
    // Update subtotal as well
    const checkoutSubtotalElement = document.getElementById('checkoutSubtotal');
    if (checkoutSubtotalElement) {
        checkoutSubtotalElement.textContent = total.toFixed(2);
    }
    
    // Initialize Stripe Elements
    initializeStripeElements();
};

// Handle checkout form submission
const handleCheckout = async (event) => {
    event.preventDefault();
    
    if (!currentUser) {
        showToast('Please login to place an order', 'error');
        return;
    }
    
    if (cart.length === 0) {
        showToast('Your cart is empty', 'error');
        return;
    }
    
    const formData = new FormData(event.target);
    const paymentMethod = formData.get('paymentMethod');
    
    // Validate shipping information
    const shippingAddress = {
        street: formData.get('street'),
        city: formData.get('city'),
        state: formData.get('province'),
        zipCode: formData.get('zipCode'),
        country: formData.get('country')
    };
    
    // Check if all shipping fields are filled
    const missingFields = Object.entries(shippingAddress)
        .filter(([key, value]) => !value || value.trim() === '')
        .map(([key]) => key);
    
    if (missingFields.length > 0) {
        showToast('Please fill in all shipping information', 'error');
        return;
    }
    
    if (paymentMethod === 'paypal') {
        // PayPal payment will be handled by PayPal buttons
        showToast('Please complete payment using PayPal', 'info');
        return;
    }
    
    if (paymentMethod === 'test') {
        // Process test payment immediately
        processTestPayment(shippingAddress);
        return;
    }
    
    // Handle card payment
    try {
        showLoading();
        
        // Prepare order items with prices
        const items = cart.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            variant: item.variant,
            price: item.price
        }));
        
        const totalAmount = calculateCartTotal();
        
        // Create payment intent
        const paymentResponse = await makeRequest('/payments/create-payment-intent', {
            method: 'POST',
            body: JSON.stringify({ amount: totalAmount })
        });
        
        // Process payment with Stripe
        const { error, paymentIntent } = await stripe.confirmCardPayment(paymentResponse.clientSecret, {
            payment_method: {
                card: cardElement,
                billing_details: {
                    name: currentUser.name,
                    email: currentUser.email
                }
            }
        });
        
        if (error) {
            throw new Error(error.message);
        }
        
        // Confirm payment and create order
        const orderData = {
            items,
            shippingAddress
        };
        
        const response = await makeRequest('/payments/confirm-payment', {
            method: 'POST',
            body: JSON.stringify({
                paymentIntentId: paymentIntent.id,
                orderData
            })
        });
        
        // Clear cart after successful order
        cart = [];
        updateCartStorage();
        updateCartUI();
        
        showToast('Order placed successfully!', 'success');
        showOrderConfirmation(response.order);
        
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast(error.message || 'Error placing order', 'error');
    }
};

// Show order confirmation
const showOrderConfirmation = (order) => {
    const confirmationModal = document.createElement('div');
    confirmationModal.className = 'modal';
    confirmationModal.id = 'orderConfirmationModal';
    confirmationModal.innerHTML = `
        <div class="modal-content">
            <span class="close">&times;</span>
            <div class="order-confirmation">
                <i class="fas fa-check-circle" style="font-size: 4rem; color: #28a745; margin-bottom: 1rem;"></i>
                <h2>Order Confirmed!</h2>
                <p>Your order has been placed successfully.</p>
                <div class="order-details">
                    <p><strong>Order Number:</strong> ${order.orderNumber}</p>
                    <p><strong>Total Amount:</strong> R${order.totalAmount.toFixed(2)}</p>
                    <p><strong>Estimated Delivery:</strong> 3-5 business days</p>
                </div>
                <div class="confirmation-actions">
                    <button class="btn-primary" onclick="showPage('homePage'); closeOrderConfirmation()">
                        Continue Shopping
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(confirmationModal);
    confirmationModal.style.display = 'block';
    
    // Add close event listener
    confirmationModal.querySelector('.close').addEventListener('click', closeOrderConfirmation);
    confirmationModal.addEventListener('click', (e) => {
        if (e.target === confirmationModal) {
            closeOrderConfirmation();
        }
    });
};

const closeOrderConfirmation = () => {
    const confirmationModal = document.getElementById('orderConfirmationModal');
    if (confirmationModal) {
        confirmationModal.remove();
    }
};

const viewOrderDetails = async (orderId) => {
    try {
        showLoading();
        const order = await makeRequest(`/orders/${orderId}`);
        
        // Show order details (implement as needed)
        showToast('Order details loaded', 'success');
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast('Error loading order details', 'error');
    }
};

// Stripe integration
let stripe, elements, cardElement;

const initializeStripeElements = () => {
    if (!window.Stripe) {
        console.error('Stripe.js not loaded');
        return;
    }
    
    stripe = window.Stripe(window.STRIPE_PUBLISHABLE_KEY);
    elements = stripe.elements();
    
    cardElement = elements.create('card', {
        style: {
            base: {
                fontSize: '16px',
                color: '#424770',
                '::placeholder': {
                    color: '#aab7c4',
                },
            },
        },
    });
    
    const cardElementContainer = document.getElementById('card-element');
    if (cardElementContainer) {
        cardElement.mount('#card-element');
        
        cardElement.on('change', ({error}) => {
            const displayError = document.getElementById('card-errors');
            if (error) {
                displayError.textContent = error.message;
            } else {
                displayError.textContent = '';
            }
        });
    }
};

// Make initializeCart globally available
window.initializeCart = initializeCart;

// Initialize cart functionality
document.addEventListener('DOMContentLoaded', () => {
    initializeCart();
    
    // Setup checkout form handler
    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', handleCheckout);
    }
    
    // Setup checkout button
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', proceedToCheckout);
    }
    
    // Setup payment method switching
    setupPaymentMethods();
});

const setupPaymentMethods = () => {
    const paymentMethods = document.querySelectorAll('input[name="paymentMethod"]');
    paymentMethods.forEach(method => {
        method.addEventListener('change', (e) => {
            const cardPayment = document.getElementById('card-payment');
            const paypalPayment = document.getElementById('paypal-payment');
            const testPayment = document.getElementById('test-payment');
            
            if (e.target.value === 'paypal') {
                cardPayment.style.display = 'none';
                paypalPayment.style.display = 'block';
                if (testPayment) testPayment.style.display = 'none';
                initializePayPal();
            } else if (e.target.value === 'card') {
                cardPayment.style.display = 'block';
                paypalPayment.style.display = 'none';
                if (testPayment) testPayment.style.display = 'none';
                // Reinitialize Stripe elements if needed
                if (!cardElement) {
                    initializeStripeElements();
                }
            } else if (e.target.value === 'test') {
                cardPayment.style.display = 'none';
                paypalPayment.style.display = 'none';
                if (testPayment) testPayment.style.display = 'block';
            }
        });
    });
    
    // Initialize with card payment by default
    const cardPayment = document.getElementById('card-payment');
    const paypalPayment = document.getElementById('paypal-payment');
    const testPayment = document.getElementById('test-payment');
    if (cardPayment && paypalPayment) {
        cardPayment.style.display = 'block';
        paypalPayment.style.display = 'none';
        if (testPayment) testPayment.style.display = 'none';
    }
};

const initializePayPal = () => {
    const container = document.getElementById('paypal-button-container');
    if (!container || container.children.length > 0) return;
    
    paypal.Buttons({
        createOrder: (data, actions) => {
            const total = calculateCartTotal();
            return actions.order.create({
                purchase_units: [{
                    amount: {
                        value: total.toFixed(2)
                    }
                }]
            });
        },
        onApprove: (data, actions) => {
            return actions.order.capture().then((details) => {
                processPayPalPayment(details);
            });
        },
        onError: (err) => {
            showToast('PayPal payment failed', 'error');
            console.error('PayPal error:', err);
        }
    }).render('#paypal-button-container');
};

const processPayPalPayment = async (paymentDetails) => {
    try {
        showLoading();
        
        const formData = new FormData(document.getElementById('checkoutForm'));
        const shippingAddress = {
            street: formData.get('street'),
            city: formData.get('city'),
            state: formData.get('province'),
            zipCode: formData.get('zipCode'),
            country: formData.get('country')
        };
        
        // Validate shipping information
        const missingFields = Object.entries(shippingAddress)
            .filter(([key, value]) => !value || value.trim() === '')
            .map(([key]) => key);
        
        if (missingFields.length > 0) {
            hideLoading();
            showToast('Please fill in all shipping information before payment', 'error');
            return;
        }
        
        const items = cart.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            variant: item.variant,
            price: item.price
        }));
        
        const orderData = {
            items,
            shippingAddress,
            paymentId: paymentDetails.id,
            paymentMethod: 'paypal',
            paymentDetails: paymentDetails
        };
        
        const response = await makeRequest('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
        
        cart = [];
        updateCartStorage();
        updateCartUI();
        
        showToast('PayPal payment successful!', 'success');
        showOrderConfirmation(response);
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast('Error processing PayPal payment', 'error');
        console.error('PayPal payment error:', error);
    }
};

const processTestPayment = async (shippingAddress) => {
    try {
        showLoading();
        
        const items = cart.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            variant: item.variant,
            price: item.price
        }));
        
        const orderData = {
            items,
            shippingAddress,
            paymentId: 'test_payment_' + Date.now(),
            paymentMethod: 'test',
            paymentDetails: { status: 'completed', test: true }
        };
        
        const response = await makeRequest('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
        
        cart = [];
        updateCartStorage();
        updateCartUI();
        
        showToast('Test payment successful!', 'success');
        showOrderConfirmation(response);
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast('Error processing test payment', 'error');
        console.error('Test payment error:', error);
    }
};

