// Products Management

let currentProducts = [];
let currentFilters = {};
let currentPageNum = 1;

// Load products with filters
const loadProducts = async (filters = {}) => {
    try {
        showLoading();
        
        // Merge with current filters
        currentFilters = { ...currentFilters, ...filters };
        
        // Build query string
        const queryParams = new URLSearchParams();
        
        if (currentFilters.category) queryParams.append('category', currentFilters.category);
        if (currentFilters.search) queryParams.append('search', currentFilters.search);
        if (currentFilters.minPrice) queryParams.append('minPrice', currentFilters.minPrice);
        if (currentFilters.maxPrice) queryParams.append('maxPrice', currentFilters.maxPrice);
        queryParams.append('page', currentPageNum);
        queryParams.append('limit', 12);
        
        const data = await makeRequest(`/products?${queryParams.toString()}`);
        currentProducts = data.products;
        
        displayProducts(currentProducts, 'productGrid');
        displayPagination(data.currentPage, data.totalPages);
        
        hideLoading();
    } catch (error) {
        hideLoading();
        const productGrid = document.getElementById('productGrid');
        if (productGrid) {
            productGrid.innerHTML = '<p>Unable to load products. Please try again later.</p>';
        }
        showToast('Error loading products', 'error');
        console.error('Error loading products:', error);
    }
};

// Display pagination
const displayPagination = (currentPage, totalPages) => {
    const paginationContainer = document.getElementById('pagination');
    
    if (totalPages <= 1) {
        paginationContainer.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    if (currentPage > 1) {
        paginationHTML += `<button onclick="changePage(${currentPage - 1})">Previous</button>`;
    }
    
    // Page numbers
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    if (startPage > 1) {
        paginationHTML += `<button onclick="changePage(1)">1</button>`;
        if (startPage > 2) {
            paginationHTML += `<span>...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `<button onclick="changePage(${i})" ${i === currentPage ? 'class="active"' : ''}>${i}</button>`;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += `<span>...</span>`;
        }
        paginationHTML += `<button onclick="changePage(${totalPages})">${totalPages}</button>`;
    }
    
    // Next button
    if (currentPage < totalPages) {
        paginationHTML += `<button onclick="changePage(${currentPage + 1})">Next</button>`;
    }
    
    paginationContainer.innerHTML = paginationHTML;
};

// Change page
const changePage = (page) => {
    currentPageNum = page;
    loadProducts();
};

// Setup product filters
document.addEventListener('DOMContentLoaded', () => {
    const applyFiltersBtn = document.getElementById('applyFilters');
    if (applyFiltersBtn) {
        applyFiltersBtn.addEventListener('click', applyFilters);
    }
    
    // Load products when products page is shown
    const productsPageLink = document.getElementById('productsPageLink');
    if (productsPageLink) {
        productsPageLink.addEventListener('click', () => {
            showPage('productsPage');
            loadProducts();
        });
    }
});

const applyFilters = () => {
    const category = document.getElementById('categoryFilter').value;
    const minPrice = document.getElementById('minPrice').value;
    const maxPrice = document.getElementById('maxPrice').value;
    
    currentPageNum = 1; // Reset to first page
    currentFilters = {
        category: category || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined
    };
    
    loadProducts();
};

// Clear filters
const clearFilters = () => {
    document.getElementById('categoryFilter').value = '';
    document.getElementById('minPrice').value = '';
    document.getElementById('maxPrice').value = '';
    
    currentFilters = {};
    currentPageNum = 1;
    loadProducts();
};

// Sort products
const sortProducts = (sortBy) => {
    let sortedProducts = [...currentProducts];
    
    switch (sortBy) {
        case 'price-low':
            sortedProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            sortedProducts.sort((a, b) => b.price - a.price);
            break;
        case 'name':
            sortedProducts.sort((a, b) => a.name.localeCompare(b.name));
            break;
        case 'rating':
            sortedProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));
            break;
        case 'newest':
            sortedProducts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
        default:
            break;
    }
    
    displayProducts(sortedProducts, 'productGrid');
};

// Product quick view modal
const showQuickView = async (productId) => {
    try {
        showLoading();
        const data = await makeRequest(`/products/${productId}`);
        const product = data.product;
        
        const quickViewModal = document.createElement('div');
        quickViewModal.className = 'modal';
        quickViewModal.id = 'quickViewModal';
        quickViewModal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <span class="close">&times;</span>
                <div class="quick-view-content">
                    <div class="quick-view-image">
                        ${product.images && product.images.length > 0 
                            ? `<img src="${product.images[0]}" alt="${product.name}">` 
                            : '<div class="no-image"><i class="fas fa-image"></i></div>'
                        }
                    </div>
                    <div class="quick-view-info">
                        <h2>${product.name}</h2>
                        <div class="product-price">R${product.price.toFixed(2)}</div>
                        <div class="product-vendor">by ${product.vendor?.businessName || product.vendor?.name}</div>
                        <div class="product-rating">
                            <div class="stars">${generateStars(product.rating || 0)}</div>
                            <span>(${product.reviewCount || 0} reviews)</span>
                        </div>
                        <p class="product-description">${product.description}</p>
                        <div class="product-stock">Stock: ${product.stock} available</div>
                        <div class="quick-view-actions">
                            <button class="btn-primary" onclick="addToCart('${product._id}'); closeQuickView()">
                                Add to Cart
                            </button>
                            <button class="btn-secondary" onclick="showProductDetail('${product._id}'); closeQuickView()">
                                View Details
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(quickViewModal);
        quickViewModal.style.display = 'block';
        
        // Add close event listener
        quickViewModal.querySelector('.close').addEventListener('click', closeQuickView);
        quickViewModal.addEventListener('click', (e) => {
            if (e.target === quickViewModal) {
                closeQuickView();
            }
        });
        
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast('Error loading product details', 'error');
    }
};

const closeQuickView = () => {
    const quickViewModal = document.getElementById('quickViewModal');
    if (quickViewModal) {
        quickViewModal.remove();
    }
};

// Product comparison
let comparisonList = [];

const addToComparison = (productId) => {
    if (comparisonList.length >= 3) {
        showToast('You can compare up to 3 products', 'error');
        return;
    }
    
    if (comparisonList.includes(productId)) {
        showToast('Product already in comparison', 'error');
        return;
    }
    
    comparisonList.push(productId);
    updateComparisonUI();
    showToast('Product added to comparison', 'success');
};

const removeFromComparison = (productId) => {
    comparisonList = comparisonList.filter(id => id !== productId);
    updateComparisonUI();
    showToast('Product removed from comparison', 'success');
};

const updateComparisonUI = () => {
    const comparisonBtn = document.getElementById('comparisonBtn');
    if (comparisonBtn) {
        comparisonBtn.textContent = `Compare (${comparisonList.length})`;
        comparisonBtn.style.display = comparisonList.length > 0 ? 'block' : 'none';
    }
};

const showComparison = async () => {
    if (comparisonList.length < 2) {
        showToast('Add at least 2 products to compare', 'error');
        return;
    }
    
    try {
        showLoading();
        const products = await Promise.all(
            comparisonList.map(id => makeRequest(`/products/${id}`))
        );
        
        const comparisonModal = document.createElement('div');
        comparisonModal.className = 'modal';
        comparisonModal.id = 'comparisonModal';
        comparisonModal.innerHTML = `
            <div class="modal-content" style="max-width: 1000px;">
                <span class="close">&times;</span>
                <h2>Product Comparison</h2>
                <div class="comparison-table">
                    <table>
                        <thead>
                            <tr>
                                <th>Feature</th>
                                ${products.map(p => `<th>${p.product.name}</th>`).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td><strong>Image</strong></td>
                                ${products.map(p => `
                                    <td>
                                        ${p.product.images && p.product.images.length > 0 
                                            ? `<img src="${p.product.images[0]}" alt="${p.product.name}" style="width: 100px; height: 100px; object-fit: cover;">` 
                                            : '<div class="no-image">No Image</div>'
                                        }
                                    </td>
                                `).join('')}
                            </tr>
                            <tr>
                                <td><strong>Price</strong></td>
                                ${products.map(p => `<td>R${p.product.price.toFixed(2)}</td>`).join('')}
                            </tr>
                            <tr>
                                <td><strong>Vendor</strong></td>
                                ${products.map(p => `<td>${p.product.vendor?.businessName || p.product.vendor?.name}</td>`).join('')}
                            </tr>
                            <tr>
                                <td><strong>Rating</strong></td>
                                ${products.map(p => `<td>${generateStars(p.product.rating || 0)} (${p.product.reviewCount || 0})</td>`).join('')}
                            </tr>
                            <tr>
                                <td><strong>Stock</strong></td>
                                ${products.map(p => `<td>${p.product.stock}</td>`).join('')}
                            </tr>
                            <tr>
                                <td><strong>Actions</strong></td>
                                ${products.map(p => `
                                    <td>
                                        <button class="btn-primary" onclick="addToCart('${p.product._id}')">Add to Cart</button>
                                        <button class="btn-secondary" onclick="showProductDetail('${p.product._id}'); closeComparison()">View Details</button>
                                    </td>
                                `).join('')}
                            </tr>
                        </tbody>
                    </table>
                </div>
                <button class="btn-secondary" onclick="clearComparison()">Clear Comparison</button>
            </div>
        `;
        
        document.body.appendChild(comparisonModal);
        comparisonModal.style.display = 'block';
        
        // Add close event listener
        comparisonModal.querySelector('.close').addEventListener('click', closeComparison);
        comparisonModal.addEventListener('click', (e) => {
            if (e.target === comparisonModal) {
                closeComparison();
            }
        });
        
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast('Error loading comparison', 'error');
    }
};

const closeComparison = () => {
    const comparisonModal = document.getElementById('comparisonModal');
    if (comparisonModal) {
        comparisonModal.remove();
    }
};

const clearComparison = () => {
    comparisonList = [];
    updateComparisonUI();
    closeComparison();
    showToast('Comparison cleared', 'success');
};

// Wishlist functionality
let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];

const addToWishlist = (productId) => {
    if (!currentUser) {
        showToast('Please login to add to wishlist', 'error');
        return;
    }
    
    if (wishlist.includes(productId)) {
        showToast('Product already in wishlist', 'error');
        return;
    }
    
    wishlist.push(productId);
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    updateWishlistUI();
    showToast('Product added to wishlist', 'success');
};

const removeFromWishlist = (productId) => {
    wishlist = wishlist.filter(id => id !== productId);
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    updateWishlistUI();
    showToast('Product removed from wishlist', 'success');
};

const updateWishlistUI = () => {
    // Update wishlist button text/icon
    const wishlistBtn = document.getElementById('wishlistBtn');
    if (wishlistBtn) {
        wishlistBtn.textContent = `Wishlist (${wishlist.length})`;
    }
    
    // Update heart icons on product cards
    document.querySelectorAll('.wishlist-btn').forEach(btn => {
        const productId = btn.dataset.productId;
        const icon = btn.querySelector('i');
        if (wishlist.includes(productId)) {
            icon.className = 'fas fa-heart';
            icon.style.color = '#e74c3c';
        } else {
            icon.className = 'far fa-heart';
            icon.style.color = '#333';
        }
    });
};

// Initialize products page
document.addEventListener('DOMContentLoaded', () => {
    updateWishlistUI();
    updateComparisonUI();
});