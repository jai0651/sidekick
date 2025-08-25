// Utility module for Sidekick Copilot
// Common helper functions used across the extension

// Make utilities available globally
window.SidekickUtils = {};

// Debounce function to limit function calls
window.SidekickUtils.debounce = function(func, wait, immediate = false) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      timeout = null;
      if (!immediate) func(...args);
    };
    const callNow = immediate && !timeout;
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
    if (callNow) func(...args);
  };
};

// Throttle function to limit function execution frequency
window.SidekickUtils.throttle = function(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

// Text truncation utilities
window.SidekickUtils.truncateText = function(text, maxLength, suffix = '...') {
  if (!text || text.length <= maxLength) {
    return text;
  }
  
  // Try to truncate at word boundary
  const truncated = text.substring(0, maxLength - suffix.length);
  const lastSpace = truncated.lastIndexOf(' ');
  
  if (lastSpace > (maxLength - suffix.length) * 0.8) {
    return truncated.substring(0, lastSpace) + suffix;
  }
  
  return truncated + suffix;
};

window.SidekickUtils.truncateWords = function(text, maxWords, suffix = '...') {
  if (!text) return text;
  
  const words = text.split(' ');
  if (words.length <= maxWords) {
    return text;
  }
  
  return words.slice(0, maxWords).join(' ') + suffix;
};

// Copy to clipboard utility
window.SidekickUtils.copyToClipboard = async function(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for non-secure contexts
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textArea);
      return success;
    }
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
};

// Toast notification utility
window.SidekickUtils.showToast = function(message, type = 'info', duration = 3000) {
  // Remove existing toasts
  const existingToasts = document.querySelectorAll('.sidekick-toast');
  existingToasts.forEach(toast => toast.remove());
  
  // Create toast element
  const toast = document.createElement('div');
  toast.className = `sidekick-toast sidekick-toast-${type}`;
  toast.textContent = message;
  
  // Style the toast
  Object.assign(toast.style, {
    position: 'fixed',
    top: '20px',
    right: '20px',
    padding: '12px 16px',
    borderRadius: '6px',
    color: 'white',
    fontSize: '14px',
    fontWeight: '500',
    zIndex: '10000',
    maxWidth: '300px',
    wordWrap: 'break-word',
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
    animation: 'sidekick-toast-slide-in 0.3s ease'
  });
  
  // Set background color based on type
  switch (type) {
    case 'error':
      toast.style.background = '#dc3545';
      break;
    case 'warning':
      toast.style.background = '#ffc107';
      toast.style.color = '#212529';
      break;
    case 'success':
      toast.style.background = '#28a745';
      break;
    case 'info':
    default:
      toast.style.background = '#17a2b8';
  }
  
  // Add CSS animation if not already present
  if (!document.querySelector('#sidekick-toast-styles')) {
    const style = document.createElement('style');
    style.id = 'sidekick-toast-styles';
    style.textContent = `
      @keyframes sidekick-toast-slide-in {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      
      @keyframes sidekick-toast-slide-out {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
  
  // Add to page
  document.body.appendChild(toast);
  
  // Remove after duration
  setTimeout(() => {
    if (toast.parentNode) {
      toast.style.animation = 'sidekick-toast-slide-out 0.3s ease';
      setTimeout(() => {
        if (toast.parentNode) {
          toast.remove();
        }
      }, 300);
    }
  }, duration);
  
  return toast;
};

// DOM utility functions
window.SidekickUtils.createElement = function(tag, className, textContent = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (textContent) element.textContent = textContent;
  return element;
};

window.SidekickUtils.addClass = function(element, className) {
  if (element && element.classList) {
    element.classList.add(className);
  }
};

window.SidekickUtils.removeClass = function(element, className) {
  if (element && element.classList) {
    element.classList.remove(className);
  }
};

window.SidekickUtils.toggleClass = function(element, className) {
  if (element && element.classList) {
    element.classList.toggle(className);
  }
};

window.SidekickUtils.hasClass = function(element, className) {
  return element && element.classList && element.classList.contains(className);
};

// String utility functions
window.SidekickUtils.escapeHtml = function(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
};

window.SidekickUtils.unescapeHtml = function(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent;
};

window.SidekickUtils.slugify = function(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Date utility functions
window.SidekickUtils.formatDate = function(date, options = {}) {
  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  
  return new Date(date).toLocaleDateString(undefined, { ...defaultOptions, ...options });
};

window.SidekickUtils.timeAgo = function(date) {
  const now = new Date();
  const diff = now - new Date(date);
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
};

// Validation utility functions
window.SidekickUtils.isValidEmail = function(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

window.SidekickUtils.isValidUrl = function(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

window.SidekickUtils.isEmpty = function(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
};

// Storage utility functions
window.SidekickUtils.getLocalStorage = function(key, defaultValue = null) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return defaultValue;
  }
};

window.SidekickUtils.setLocalStorage = function(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Error writing to localStorage:', error);
    return false;
  }
};

window.SidekickUtils.removeLocalStorage = function(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Error removing from localStorage:', error);
    return false;
  }
};

// Async utility functions
window.SidekickUtils.sleep = function(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
};

window.SidekickUtils.retry = function(fn, maxAttempts = 3, delay = 1000) {
  return async (...args) => {
    let lastError;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn(...args);
      } catch (error) {
        lastError = error;
        
        if (attempt === maxAttempts) {
          throw error;
        }
        
        await window.SidekickUtils.sleep(delay * attempt);
      }
    }
  };
};

// Markdown utility functions (basic)
window.SidekickUtils.markdownToHtml = function(markdown) {
  if (!markdown) return '';
  
  return markdown
    // Headers
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    
    // Bold and italic
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    
    // Code blocks
    .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    
    // Line breaks
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>')
    
    // Wrap in paragraphs
    .replace(/^(.+)$/gm, '<p>$1</p>')
    
    // Clean up empty paragraphs
    .replace(/<p><\/p>/g, '')
    .replace(/<p>(<h[1-6]>.*<\/h[1-6]>)<\/p>/g, '$1');
};

// Color utility functions
window.SidekickUtils.hexToRgb = function(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

window.SidekickUtils.rgbToHex = function(r, g, b) {
  return '#' + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
};

window.SidekickUtils.isLightColor = function(color) {
  const rgb = window.SidekickUtils.hexToRgb(color);
  if (!rgb) return true;
  
  const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
  return brightness > 128;
};
