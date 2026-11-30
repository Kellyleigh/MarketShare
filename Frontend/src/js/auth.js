// Authentication Functions

// Login Form Handler
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const customerRegisterForm = document.getElementById('customerRegisterForm');
    const vendorRegisterForm = document.getElementById('vendorRegisterForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    if (customerRegisterForm) {
        customerRegisterForm.addEventListener('submit', handleCustomerRegister);
    }
    
    if (vendorRegisterForm) {
        vendorRegisterForm.addEventListener('submit', handleVendorRegister);
    }
});

const handleLogin = async (event) => {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const loginData = {
        email: formData.get('email'),
        password: formData.get('password')
    };
    
    const rememberMe = formData.get('remember');
    if (rememberMe) {
        handleRememberMe(loginData.email, true);
    } else {
        handleRememberMe(loginData.email, false);
    }
    
    try {
        showLoading();
        const response = await makeRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify(loginData)
        });
        
        // Store token and user data
        localStorage.setItem('token', response.token);
        currentUser = response.user;
        
        // Redirect to home page
        window.location.href = '/';
        
        // Show appropriate message based on user status
        if (currentUser.role === 'vendor' && !currentUser.isApproved) {
            showToast('Login successful! Your vendor account is pending approval.', 'info');
        } else if (!currentUser.isVerified) {
            showToast('Login successful! Please verify your email address.', 'info');
        } else {
            showToast(`Welcome back, ${currentUser.name}!`, 'success');
        }
        
        // Redirect based on role
        if (currentUser.role === 'admin') {
            showPage('dashboardPage');
            loadDashboard();
        } else if (currentUser.role === 'vendor' && currentUser.isApproved) {
            showPage('dashboardPage');
            loadDashboard();
        }
        
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast(error.message || 'Login failed', 'error');
    }
};

const handleCustomerRegister = async (event) => {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const registerData = {
        name: formData.get('name'),
        email: formData.get('email'),
        password: formData.get('password')
    };
    
    // Basic validation
    if (!registerData.name || !registerData.email || !registerData.password) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    if (registerData.password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }
    
    try {
        showLoading();
        await makeRequest('/auth/register/customer', {
            method: 'POST',
            body: JSON.stringify(registerData)
        });
        
        showToast('Registration successful! Please check your email to verify your account.', 'success');
        setTimeout(() => {
            window.location.href = '/login.html';
        }, 2000);
        
        // Clear form
        event.target.reset();
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast(error.message || 'Registration failed', 'error');
    }
};

const handleVendorRegister = async (event) => {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const password = formData.get('password');
    const confirmPassword = formData.get('confirmPassword');
    
    // Password confirmation check
    if (password !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
    }
    
    const registerData = {
        name: formData.get('name'),
        businessName: formData.get('businessName'),
        email: formData.get('email'),
        password: password
    };
    
    // Basic validation
    if (!registerData.name || !registerData.businessName || !registerData.email || !registerData.password) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    if (registerData.password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }
    
    try {
        showLoading();
        await makeRequest('/auth/register/vendor', {
            method: 'POST',
            body: JSON.stringify(registerData)
        });
        
        showToast('Vendor registration successful! Please verify your email and wait for admin approval.', 'success');
        setTimeout(() => {
            window.location.href = '/login.html';
        }, 2000);
        
        // Clear form
        event.target.reset();
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast(error.message || 'Registration failed', 'error');
    }
};

// Email verification handler
const handleEmailVerification = async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (token) {
        try {
            showLoading();
            await makeRequest(`/auth/verify-email/${token}`);
            showToast('Email verified successfully! You can now login.', 'success');
            
            // Remove token from URL
            window.history.replaceState({}, document.title, window.location.pathname);
            hideLoading();
        } catch (error) {
            hideLoading();
            showToast('Email verification failed. The link may be expired.', 'error');
        }
    }
};

// Check for email verification on page load
document.addEventListener('DOMContentLoaded', () => {
    handleEmailVerification();
});

// Password strength checker
const checkPasswordStrength = (password) => {
    const strength = {
        score: 0,
        feedback: []
    };
    
    if (password.length >= 8) {
        strength.score += 1;
    } else {
        strength.feedback.push('Use at least 8 characters');
    }
    
    if (/[a-z]/.test(password)) {
        strength.score += 1;
    } else {
        strength.feedback.push('Include lowercase letters');
    }
    
    if (/[A-Z]/.test(password)) {
        strength.score += 1;
    } else {
        strength.feedback.push('Include uppercase letters');
    }
    
    if (/\d/.test(password)) {
        strength.score += 1;
    } else {
        strength.feedback.push('Include numbers');
    }
    
    if (/[^a-zA-Z\d]/.test(password)) {
        strength.score += 1;
    } else {
        strength.feedback.push('Include special characters');
    }
    
    return strength;
};

// Add password strength indicator
const addPasswordStrengthIndicator = (passwordInput, indicatorElement) => {
    passwordInput.addEventListener('input', (e) => {
        const password = e.target.value;
        const strength = checkPasswordStrength(password);
        
        let strengthText = '';
        let strengthClass = '';
        
        if (password.length === 0) {
            strengthText = '';
        } else if (strength.score <= 2) {
            strengthText = 'Weak';
            strengthClass = 'weak';
        } else if (strength.score <= 3) {
            strengthText = 'Medium';
            strengthClass = 'medium';
        } else {
            strengthText = 'Strong';
            strengthClass = 'strong';
        }
        
        if (indicatorElement) {
            indicatorElement.textContent = strengthText;
            indicatorElement.className = `password-strength ${strengthClass}`;
        }
    });
};

// Form validation helpers
const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

const validateForm = (formData, requiredFields) => {
    const errors = [];
    
    requiredFields.forEach(field => {
        if (!formData.get(field) || formData.get(field).trim() === '') {
            errors.push(`${field} is required`);
        }
    });
    
    // Email validation
    if (formData.get('email') && !validateEmail(formData.get('email'))) {
        errors.push('Please enter a valid email address');
    }
    
    return errors;
};

// Auto-login after successful registration (optional)
const autoLogin = async (email, password) => {
    try {
        const response = await makeRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        
        localStorage.setItem('token', response.token);
        currentUser = response.user;
        updateNavigation();
        
        return true;
    } catch (error) {
        console.error('Auto-login failed:', error);
        return false;
    }
};

// Session management
const checkSession = async () => {
    const token = localStorage.getItem('token');
    if (!token) return false;
    
    try {
        const userData = await makeRequest('/auth/me');
        currentUser = userData.user;
        updateNavigation();
        return true;
    } catch (error) {
        localStorage.removeItem('token');
        currentUser = null;
        updateNavigation();
        return false;
    }
};

// Logout with confirmation
const confirmLogout = () => {
    if (confirm('Are you sure you want to logout?')) {
        logout();
    }
};

// Remember me functionality
const handleRememberMe = (email, remember) => {
    if (remember) {
        localStorage.setItem('rememberedEmail', email);
    } else {
        localStorage.removeItem('rememberedEmail');
    }
};

// Load remembered email on page load
const loadRememberedEmail = () => {
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
        const emailInput = document.querySelector('#loginForm input[name="email"]');
        if (emailInput) {
            emailInput.value = rememberedEmail;
        }
    }
};

// Password visibility toggle
const togglePassword = (button) => {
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

// Initialize auth features
document.addEventListener('DOMContentLoaded', () => {
    loadRememberedEmail();
});