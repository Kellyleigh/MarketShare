// Stripe checkout functionality
const stripe = Stripe('pk_test_your_publishable_key_here'); // Replace with your Stripe publishable key
const elements = stripe.elements();

// Create card element
const cardElement = elements.create('card', {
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

cardElement.mount('#card-element');

// Handle form submission
document.getElementById('payment-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    
    const submitButton = document.getElementById('submit-payment');
    const spinner = document.getElementById('spinner');
    const buttonText = document.getElementById('button-text');
    
    submitButton.disabled = true;
    spinner.classList.remove('hidden');
    buttonText.textContent = 'Processing...';
    
    try {
        // Get cart items
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        // Create payment intent
        const response = await fetch('/api/payments/create-payment-intent', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ amount: total })
        });
        
        const { clientSecret } = await response.json();
        
        // Confirm payment
        const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
            payment_method: {
                card: cardElement,
                billing_details: {
                    name: 'Customer Name',
                },
            }
        });
        
        if (error) {
            document.getElementById('card-errors').textContent = error.message;
        } else {
            // Payment succeeded, create order
            await createOrder(paymentIntent.id);
        }
    } catch (error) {
        console.error('Payment error:', error);
        document.getElementById('card-errors').textContent = 'Payment failed. Please try again.';
    }
    
    submitButton.disabled = false;
    spinner.classList.add('hidden');
    buttonText.textContent = 'Pay Now';
});

async function createOrder(paymentIntentId) {
    try {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const shippingAddress = {
            street: document.getElementById('street').value,
            city: document.getElementById('city').value,
            state: document.getElementById('province').value,
            zipCode: document.getElementById('zipCode').value,
            country: document.getElementById('country').value
        };
        
        const orderData = {
            items: cart.map(item => ({
                productId: item.id,
                quantity: item.quantity,
                variant: item.variant
            })),
            shippingAddress,
            paymentId: paymentIntentId
        };
        
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(orderData)
        });
        
        if (response.ok) {
            const order = await response.json();
            
            // Process payment
            await fetch('/api/payments/process-payment', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    orderId: order._id,
                    paymentIntentId
                })
            });
            
            // Clear cart
            localStorage.removeItem('cart');
            
            // Redirect to success page
            alert('Order placed successfully!');
            window.location.href = '/profile.html';
        }
    } catch (error) {
        console.error('Order creation error:', error);
        alert('Failed to create order. Please contact support.');
    }
}

// Load order summary
function loadOrderSummary() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const orderItems = document.getElementById('order-items');
    const totalAmount = document.getElementById('total-amount');
    
    let total = 0;
    orderItems.innerHTML = '';
    
    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        
        orderItems.innerHTML += `
            <div class="order-item">
                <span>${item.name} x ${item.quantity}</span>
                <span>${formatCurrency(itemTotal)}</span>
            </div>
        `;
    });
    
    totalAmount.textContent = formatCurrency(total);
}

// Initialize page
document.addEventListener('DOMContentLoaded', loadOrderSummary);