// Currency formatting utility
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-ZA', {
        style: 'currency',
        currency: 'ZAR',
        minimumFractionDigits: 2
    }).format(amount);
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { formatCurrency };
}