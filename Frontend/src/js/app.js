// Main App Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Global state
let currentUser = null;
let currentPage = 'home';

// Utility Functions
const showLoading = () => {
    document.getElementById('loadingSpinner').style.display = 'flex';
};

const hideLoading = () => {
    document.getElementById('loadingSpinner').style.display = 'none';
};

const showToast = (message, type = 'info') => {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    document.getElementById('toastContainer').appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 5000);
};

const showPage = (pageId) => {
    console.log('Showing page:', pageId);
    
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add('active');
        currentPage = pageId.replace('Page', '');
        console.log('Page shown successfully:', pageId);
    } else {
        console.error('Page not found:', pageId);
    }
};

const makeRequest = async (url, options = {}) => {
    const token = localStorage.getItem('token');
    
    const defaultOptions = {
        headers: {
            ...(token && { Authorization: `Bearer ${token}` })
        }
    };
    
    // Don't set Content-Type for FormData - let browser set it
    if (!(options.body instanceof FormData)) {
        defaultOptions.headers['Content-Type'] = 'application/json';
    }
    
    const finalOptions = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}${url}`, finalOptions);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Request failed');
        }
        
        return data;
    } catch (error) {
        console.error('Request error:', error);
        throw error;
    }
};

// Navigation Functions
const updateNavigation = () => {
    const authLinks = document.querySelector('.auth-links');
    const userMenu = document.getElementById('userMenu');
    const loginLink = document.getElementById('loginLink');
    const registerLink = document.getElementById('registerLink');
    
    if (currentUser) {
        loginLink.style.display = 'none';
        registerLink.style.display = 'none';
        userMenu.style.display = 'block';
        document.getElementById('userName').textContent = currentUser.name;
        
        // Show/hide dashboard link based on role and approval
        const dashboardLink = document.getElementById('dashboardLink');
        if (currentUser.role === 'admin' || (currentUser.role === 'vendor' && currentUser.isApproved)) {
            dashboardLink.style.display = 'block';
        } else {
            dashboardLink.style.display = 'none';
        }
    } else {
        loginLink.style.display = 'block';
        registerLink.style.display = 'block';
        userMenu.style.display = 'none';
    }
};

// Initialize App
const initApp = async () => {
    // Check for stored token
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const userData = await makeRequest('/auth/me');
            currentUser = userData.user;
            updateNavigation();
        } catch (error) {
            localStorage.removeItem('token');
            console.error('Token validation failed:', error);
        }
    }
    
    // Initialize cart after authentication check
    if (typeof initializeCart === 'function') {
        initializeCart();
    }
    
    // Load initial data
    await loadCategories();
    await loadFeaturedProducts();
    
    // Setup event listeners
    setupEventListeners();
    
    hideLoading();
};

const setupEventListeners = () => {
    // Navigation
    document.getElementById('homeLink').addEventListener('click', (e) => {
        e.preventDefault();
        showPage('homePage');
    });
    
    document.getElementById('cartLink').addEventListener('click', (e) => {
        e.preventDefault();
        showPage('cartPage');
        loadCart();
    });
    
    document.getElementById('loginLink').addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = '/login.html';
    });
    
    document.getElementById('registerLink').addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = '/register.html';
    });
    
    document.getElementById('profileLink').addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = '/profile.html';
    });
    
    document.getElementById('dashboardLink').addEventListener('click', (e) => {
        e.preventDefault();
        console.log('Dashboard link clicked, current user:', currentUser);
        showPage('dashboardPage');
        if (typeof loadDashboard === 'function') {
            loadDashboard();
        } else {
            console.error('loadDashboard function not found');
            showToast('Dashboard function not available', 'error');
        }
    });
    
    document.getElementById('logoutLink').addEventListener('click', (e) => {
        e.preventDefault();
        logout();
    });
    
    // Search
    document.getElementById('searchBtn').addEventListener('click', performSearch);
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            performSearch();
        }
    });
    
    // Shop Now button
    document.getElementById('shopNowBtn').addEventListener('click', () => {
        showPage('productsPage');
        loadProducts();
    });
    
    // Modal close buttons
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', (e) => {
            e.target.closest('.modal').style.display = 'none';
        });
    });
    
    // Click outside modal to close
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
    
    // Register tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.target.dataset.tab;
            
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.register-form').forEach(f => f.classList.remove('active'));
            
            e.target.classList.add('active');
            document.getElementById(`${tab}RegisterForm`).classList.add('active');
        });
    });
    
    // Show register from login
    document.getElementById('showRegister').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('loginModal').style.display = 'none';
        document.getElementById('registerModal').style.display = 'block';
    });
    
    // Show login from register
    document.getElementById('showLogin').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('registerModal').style.display = 'none';
        document.getElementById('loginModal').style.display = 'block';
    });
    
    // Mobile menu
    document.getElementById('mobileMenuBtn').addEventListener('click', () => {
        const navLinks = document.querySelector('.nav-links');
        navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
    });
};

const performSearch = async () => {
    const query = document.getElementById('searchInput').value.trim();
    if (query) {
        showPage('productsPage');
        await loadProducts({ search: query });
    }
};

const loadCategories = async () => {
    // Mock categories for now
    const categories = [
        { name: 'Electronics', icon: 'fas fa-laptop' },
        { name: 'Clothing', icon: 'fas fa-tshirt' },
        { name: 'Home & Garden', icon: 'fas fa-home' },
        { name: 'Sports', icon: 'fas fa-football-ball' },
        { name: 'Books', icon: 'fas fa-book' },
        { name: 'Beauty', icon: 'fas fa-heart' }
    ];
    
    const categoryGrid = document.getElementById('categoryGrid');
    categoryGrid.innerHTML = categories.map(category => `
        <div class="category-card" onclick="filterByCategory('${category.name}')">
            <i class="${category.icon}"></i>
            <h3>${category.name}</h3>
        </div>
    `).join('');
    
    // Populate category filter
    const categoryFilter = document.getElementById('categoryFilter');
    categoryFilter.innerHTML = '<option value="">All Categories</option>' +
        categories.map(cat => `<option value="${cat.name}">${cat.name}</option>`).join('');
};

const filterByCategory = (category) => {
    showPage('productsPage');
    loadProducts({ category });
};

const loadFeaturedProducts = async () => {
    try {
        const data = await makeRequest('/products?featured=true&limit=8');
        displayProducts(data.products, 'featuredProducts');
    } catch (error) {
        console.error('Error loading featured products:', error);
        const container = document.getElementById('featuredProducts');
        if (container) {
            container.innerHTML = '<p>Unable to load products at this time.</p>';
        }
    }
};

const displayProducts = (products, containerId) => {
    const container = document.getElementById(containerId);
    
    if (!products || products.length === 0) {
        container.innerHTML = '<p>No products found.</p>';
        return;
    }
    
    container.innerHTML = products.map(product => `
        <div class="product-card" onclick="showProductDetail('${product._id}')">
            <div class="product-image">
                ${product.images && product.images.length > 0 
                    ? `<img src="${product.images[0]}" alt="${product.name}" onerror="this.style.display='none'">` 
                    : '<i class="fas fa-image" style="font-size: 3rem; color: #ccc;"></i>'
                }
            </div>
            <div class="product-info">
                <h3>${product.name}</h3>
                <div class="product-price">R${product.price.toFixed(2)}</div>
                <div class="product-vendor">by ${product.vendor?.businessName || product.vendor?.name || 'Unknown Vendor'}</div>
                <div class="product-rating">
                    <div class="stars">${generateStars(product.rating || 0)}</div>
                    <span>(${product.reviewCount || 0})</span>
                </div>
                <button class="btn-primary" onclick="event.stopPropagation(); addToCart('${product._id}')">
                    Add to Cart
                </button>
            </div>
        </div>
    `).join('');
};

const generateStars = (rating) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    let stars = '';
    
    for (let i = 0; i < fullStars; i++) {
        stars += '<i class="fas fa-star"></i>';
    }
    
    if (hasHalfStar) {
        stars += '<i class="fas fa-star-half-alt"></i>';
    }
    
    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
        stars += '<i class="far fa-star"></i>';
    }
    
    return stars;
};

const showProductDetail = async (productId) => {
    try {
        showLoading();
        const data = await makeRequest(`/products/${productId}`);
        const { product, reviews } = data;
        
        const productDetailPage = document.getElementById('productDetailPage');
        productDetailPage.innerHTML = `
            <div class="product-detail">
                <div class="breadcrumb">
                    <a href="#" onclick="showPage('homePage')">Home</a> > 
                    <a href="#" onclick="showPage('productsPage'); loadProducts()">Products</a> > 
                    <span>${product.name}</span>
                </div>
                
                <div class="product-detail-container">
                    <div class="product-images">
                        <div class="main-image">
                            ${product.images && product.images.length > 0 
                                ? `<img src="${product.images[0]}" alt="${product.name}" id="mainProductImage">` 
                                : '<div class="no-image"><i class="fas fa-image"></i></div>'
                            }
                        </div>
                        ${product.images && product.images.length > 1 ? `
                            <div class="image-thumbnails">
                                ${product.images.map((img, index) => `
                                    <img src="${img}" alt="${product.name}" onclick="changeMainImage('${img}')" 
                                         class="thumbnail ${index === 0 ? 'active' : ''}">
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="product-info">
                        <div class="product-header">
                            <h1>${product.name}</h1>
                            <div class="product-rating">
                                <div class="stars">${generateStars(product.rating || 0)}</div>
                                <span class="rating-text">(${product.reviewCount || 0} reviews)</span>
                            </div>
                        </div>
                        
                        <div class="price-section">
                            <div class="product-price">R${product.price.toFixed(2)}</div>
                            <div class="stock-info ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}">
                                ${product.stock > 0 ? `✓ ${product.stock} in stock` : '✗ Out of stock'}
                            </div>
                        </div>
                        
                        <div class="vendor-info">
                            <div class="vendor-badge">
                                <i class="fas fa-store"></i>
                                <span>Sold by <strong>${product.vendor?.businessName || product.vendor?.name}</strong></span>
                            </div>
                        </div>
                        
                        ${product.variants && product.variants.length > 0 ? `
                            <div class="product-variants">
                                ${product.variants.map(variant => `
                                    <div class="variant-group">
                                        <label class="variant-label">${variant.name}:</label>
                                        <select id="variant-${variant.name}" class="variant-select">
                                            ${variant.options.map(option => `
                                                <option value="${option}">${option}</option>
                                            `).join('')}
                                        </select>
                                    </div>
                                `).join('')}
                            </div>
                        ` : ''}
                        
                        <div class="quantity-section">
                            <label class="quantity-label">Quantity:</label>
                            <div class="quantity-controls">
                                <button class="qty-btn" onclick="changeQuantity(-1)">-</button>
                                <input type="number" id="quantity" value="1" min="1" max="${product.stock}" class="qty-input">
                                <button class="qty-btn" onclick="changeQuantity(1)">+</button>
                            </div>
                        </div>
                        
                        <div class="product-actions">
                            <button class="btn-primary add-to-cart" onclick="addToCartWithVariants('${product._id}')" ${product.stock === 0 ? 'disabled' : ''}>
                                <i class="fas fa-shopping-cart"></i>
                                ${product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                            </button>
                            <button class="btn-secondary" onclick="showPage('productsPage'); loadProducts()">
                                <i class="fas fa-arrow-left"></i>
                                Continue Shopping
                            </button>
                        </div>
                    </div>
                </div>
                
                <div class="product-tabs">
                    <div class="tab-nav">
                        <button class="tab-btn active" onclick="showProductTab('description')">Description</button>
                        <button class="tab-btn" onclick="showProductTab('reviews')">Reviews (${product.reviewCount || 0})</button>
                    </div>
                    
                    <div class="tab-content">
                        <div id="description-tab" class="tab-pane active">
                            <div class="description-content">
                                <p>${product.description}</p>
                            </div>
                        </div>
                        
                        <div id="reviews-tab" class="tab-pane">
                            <div class="reviews-container">
                                ${reviews && reviews.length > 0 ? `
                                    <div class="reviews-summary">
                                        <div class="rating-overview">
                                            <div class="overall-rating">
                                                <span class="rating-number">${product.rating ? product.rating.toFixed(1) : '0.0'}</span>
                                                <div class="rating-stars">${generateStars(product.rating || 0)}</div>
                                                <p class="rating-text">Based on ${product.reviewCount || 0} review${product.reviewCount !== 1 ? 's' : ''}</p>
                                            </div>
                                        </div>
                                    </div>
                                ` : ''}
                                
                                ${currentUser && currentUser.role === 'customer' ? `
                                    <div class="add-review-section">
                                        <div class="review-form-header">
                                            <h4><i class="fas fa-star"></i> Write a Review</h4>
                                            <p>Share your experience to help other customers</p>
                                        </div>
                                        <form id="reviewForm" onsubmit="submitReview(event, '${product._id}')" class="review-form">
                                            <div class="form-row">
                                                <div class="rating-input-group">
                                                    <label class="form-label">Your Rating *</label>
                                                    <div class="star-rating-input">
                                                        <input type="radio" name="rating" value="5" id="star5">
                                                        <label for="star5" class="star-label">★</label>
                                                        <input type="radio" name="rating" value="4" id="star4">
                                                        <label for="star4" class="star-label">★</label>
                                                        <input type="radio" name="rating" value="3" id="star3">
                                                        <label for="star3" class="star-label">★</label>
                                                        <input type="radio" name="rating" value="2" id="star2">
                                                        <label for="star2" class="star-label">★</label>
                                                        <input type="radio" name="rating" value="1" id="star1">
                                                        <label for="star1" class="star-label">★</label>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="form-row">
                                                <label class="form-label" for="reviewComment">Your Review</label>
                                                <textarea name="comment" id="reviewComment" placeholder="Tell us about your experience with this product. What did you like or dislike?" rows="4" class="review-textarea"></textarea>
                                            </div>
                                            <div class="form-actions">
                                                <button type="submit" class="btn-primary review-submit">
                                                    <i class="fas fa-paper-plane"></i>
                                                    Submit Review
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                ` : `
                                    <div class="login-prompt">
                                        <i class="fas fa-user-circle"></i>
                                        <p>Please <a href="/login.html">login</a> to write a review</p>
                                    </div>
                                `}
                                
                                <div class="reviews-list">
                                    ${reviews && reviews.length > 0 ? `
                                        <div class="reviews-header">
                                            <h4>Customer Reviews</h4>
                                        </div>
                                        ${reviews.map(review => `
                                            <div class="review-card">
                                                <div class="review-header">
                                                    <div class="reviewer-avatar">
                                                        <i class="fas fa-user-circle"></i>
                                                    </div>
                                                    <div class="reviewer-details">
                                                        <div class="reviewer-name">${review.customer?.name || 'Anonymous Customer'}</div>
                                                        <div class="review-meta">
                                                            <div class="review-rating">${generateStars(review.rating)}</div>
                                                            <span class="review-date">${new Date(review.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                ${review.comment ? `
                                                    <div class="review-content">
                                                        <p>${review.comment}</p>
                                                    </div>
                                                ` : ''}
                                            </div>
                                        `).join('')}
                                    ` : `
                                        <div class="no-reviews-state">
                                            <div class="no-reviews-icon">
                                                <i class="fas fa-comments"></i>
                                            </div>
                                            <h4>No Reviews Yet</h4>
                                            <p>Be the first to share your experience with this product!</p>
                                            ${!currentUser || currentUser.role !== 'customer' ? `
                                                <a href="/login.html" class="btn-secondary">
                                                    Login to Review
                                                </a>
                                            ` : ''}
                                        </div>
                                    `}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        showPage('productDetailPage');
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast('Error loading product details', 'error');
        console.error('Error loading product detail:', error);
    }
};

const changeMainImage = (imageSrc) => {
    const mainImg = document.getElementById('mainProductImage');
    if (mainImg) {
        mainImg.src = imageSrc;
    }
    document.querySelectorAll('.thumbnail').forEach(img => {
        img.classList.remove('active');
    });
    event.target.classList.add('active');
};

// Product tab switching
const showProductTab = (tabName) => {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    
    event.target.classList.add('active');
    document.getElementById(`${tabName}-tab`).classList.add('active');
};

// Make showProductTab globally available
window.showProductTab = showProductTab;

const changeQuantity = (delta) => {
    const quantityInput = document.getElementById('quantity');
    const currentValue = parseInt(quantityInput.value);
    const newValue = currentValue + delta;
    const max = parseInt(quantityInput.max);
    
    if (newValue >= 1 && newValue <= max) {
        quantityInput.value = newValue;
    }
};

const submitReview = async (event, productId) => {
    event.preventDefault();
    
    if (!currentUser) {
        showToast('Please login to submit a review', 'error');
        return;
    }
    
    try {
        showLoading();
        const formData = new FormData(event.target);
        const reviewData = {
            rating: parseInt(formData.get('rating')),
            comment: formData.get('comment')
        };
        
        if (!reviewData.rating) {
            showToast('Please select a rating', 'error');
            hideLoading();
            return;
        }
        
        await makeRequest(`/products/${productId}/reviews`, {
            method: 'POST',
            body: JSON.stringify(reviewData)
        });
        
        showToast('Review submitted successfully', 'success');
        event.target.reset();
        
        // Reload product details to show new review
        await showProductDetail(productId);
        // Switch to reviews tab to show the new review
        setTimeout(() => {
            const reviewsTab = document.querySelector('[onclick="showProductTab(\'reviews\')"]');
            if (reviewsTab) {
                reviewsTab.click();
            }
        }, 100);
        
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast(error.message || 'Error submitting review', 'error');
    }
};

// Make submitReview globally available
window.submitReview = submitReview;

// Add to cart with variants
const addToCartWithVariants = (productId) => {
    const quantity = parseInt(document.getElementById('quantity')?.value || 1);
    
    // Collect selected variants
    const variants = {};
    const variantSelects = document.querySelectorAll('.variant-select');
    variantSelects.forEach(select => {
        const variantName = select.id.replace('variant-', '');
        variants[variantName] = select.value;
    });
    
    // Create variant string for storage
    const variantString = Object.keys(variants).length > 0 
        ? Object.entries(variants).map(([key, value]) => `${key}: ${value}`).join(', ')
        : null;
    
    addToCart(productId, quantity, variantString);
};

// Make addToCartWithVariants globally available
window.addToCartWithVariants = addToCartWithVariants;

const logout = () => {
    localStorage.removeItem('token');
    currentUser = null;
    updateNavigation();
    
    // Clear cart when logging out
    if (typeof initializeCart === 'function') {
        initializeCart();
    }
    
    showPage('homePage');
    showToast('Logged out successfully', 'success');
};

// Password visibility toggle (global function)
window.togglePassword = (button) => {
    const input = button.previousElementSibling;
    const icon = button.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.className = 'fas fa-eye-slash';
    } else {
        input.type = 'password';
        icon.className = 'fas fa-eye';
    }
};

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', initApp);