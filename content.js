// Sidekick Copilot Content Script
class SidekickContentScript {
  constructor() {
    this.initializeMessageListener();
  }
  
  initializeMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('Content script received message:', message.type);
      
      switch (message.type) {
        case 'GET_PAGE_CONTEXT':
          this.getPageContext().then(sendResponse);
          return true; // Keep message channel open
          
        case 'GET_SELECTION':
          this.getSelectionText().then(sendResponse);
          return true;
          
        case 'INSERT_TEXT':
          this.insertAtCursor(message.text).then(sendResponse);
          return true;
          
        default:
          sendResponse({ error: 'Unknown message type' });
      }
    });
  }
  
  async getPageContext() {
    try {
      const context = {
        title: document.title,
        url: window.location.href,
        metaDescription: this.getMetaDescription(),
        visibleText: this.collectVisibleText(),
        articleText: this.getArticleText()
      };
      
      // Combine all text and truncate to ~8k characters
      let fullContext = '';
      if (context.title) fullContext += `Title: ${context.title}\n\n`;
      if (context.metaDescription) fullContext += `Description: ${context.metaDescription}\n\n`;
      if (context.articleText) fullContext += `Article: ${context.articleText}\n\n`;
      if (context.visibleText) fullContext += `Page Content: ${context.visibleText}`;
      
      // Truncate to ~8k characters
      const truncatedContext = this.truncateText(fullContext, 8000);
      
      return {
        success: true,
        context: truncatedContext
      };
      
    } catch (error) {
      console.error('Error getting page context:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
  
  getMetaDescription() {
    const metaDesc = document.querySelector('meta[name="description"]');
    return metaDesc ? metaDesc.getAttribute('content') : '';
  }
  
  collectVisibleText() {
    try {
      // Get all text nodes from the body
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode: (node) => {
            // Skip hidden elements and scripts
            const element = node.parentElement;
            if (!element) return NodeFilter.FILTER_REJECT;
            
            const style = window.getComputedStyle(element);
            if (style.display === 'none' || style.visibility === 'hidden') {
              return NodeFilter.FILTER_REJECT;
            }
            
            // Skip script, style, and other non-content elements
            const tagName = element.tagName.toLowerCase();
            if (['script', 'style', 'noscript', 'iframe', 'svg'].includes(tagName)) {
              return NodeFilter.FILTER_REJECT;
            }
            
            // Skip if parent is hidden
            if (element.offsetParent === null && element !== document.body) {
              return NodeFilter.FILTER_REJECT;
            }
            
            return NodeFilter.FILTER_ACCEPT;
          }
        }
      );
      
      const textNodes = [];
      let node;
      while (node = walker.nextNode()) {
        const text = node.textContent.trim();
        if (text && text.length > 10) { // Only include substantial text
          textNodes.push(text);
        }
      }
      
      return textNodes.join(' ');
      
    } catch (error) {
      console.error('Error collecting visible text:', error);
      return '';
    }
  }
  
  getArticleText() {
    try {
      // Look for article tags or common content containers
      const selectors = [
        'article',
        '[role="main"]',
        '.content',
        '.post-content',
        '.entry-content',
        '.article-content',
        'main'
      ];
      
      for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element) {
          const text = element.textContent.trim();
          if (text.length > 100) { // Only return if substantial content
            return text;
          }
        }
      }
      
      return '';
      
    } catch (error) {
      console.error('Error getting article text:', error);
      return '';
    }
  }
  
  async getSelectionText() {
    try {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) {
        return {
          success: false,
          selection: '',
          message: 'No text selected'
        };
      }
      
      const text = selection.toString().trim();
      if (!text) {
        return {
          success: false,
          selection: '',
          message: 'No text selected'
        };
      }
      
      return {
        success: true,
        selection: text
      };
      
    } catch (error) {
      console.error('Error getting selection:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
  
  async insertAtCursor(text) {
    try {
      const focusedElement = document.activeElement;
      
      if (!focusedElement) {
        // No focused element, copy to clipboard and show toast
        await this.copyToClipboard(text);
        this.showToast('Text copied to clipboard (no focused input)', 'info');
        return { success: true, method: 'clipboard' };
      }
      
      // Check if element is editable
      if (this.isEditableElement(focusedElement)) {
        const success = this.insertIntoElement(focusedElement, text);
        if (success) {
          this.showToast('Text inserted successfully', 'info');
          return { success: true, method: 'insert' };
        }
      }
      
      // Fallback to clipboard
      await this.copyToClipboard(text);
      this.showToast('Text copied to clipboard', 'info');
      return { success: true, method: 'clipboard' };
      
    } catch (error) {
      console.error('Error inserting text:', error);
      this.showToast('Failed to insert text', 'error');
      return { success: false, error: error.message };
    }
  }
  
  isEditableElement(element) {
    const tagName = element.tagName.toLowerCase();
    const isInput = ['input', 'textarea'].includes(tagName);
    const isContentEditable = element.contentEditable === 'true';
    const isReadOnly = element.readOnly || element.disabled;
    
    return (isInput || isContentEditable) && !isReadOnly;
  }
  
  insertIntoElement(element, text) {
    try {
      const tagName = element.tagName.toLowerCase();
      
      if (tagName === 'input') {
        // Handle input elements
        const input = element;
        const start = input.selectionStart || 0;
        const end = input.selectionEnd || 0;
        
        const before = input.value.substring(0, start);
        const after = input.value.substring(end);
        
        input.value = before + text + after;
        input.selectionStart = input.selectionEnd = start + text.length;
        
        // Trigger input event
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        
        return true;
        
      } else if (tagName === 'textarea') {
        // Handle textarea elements
        const textarea = element;
        const start = textarea.selectionStart || 0;
        const end = textarea.selectionEnd || 0;
        
        const before = textarea.value.substring(0, start);
        const after = textarea.value.substring(end);
        
        textarea.value = before + text + after;
        textarea.selectionStart = textarea.selectionEnd = start + text.length;
        
        // Trigger input event
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        
        return true;
        
      } else if (element.contentEditable === 'true') {
        // Handle contenteditable elements
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          range.deleteContents();
          range.insertNode(document.createTextNode(text));
          
          // Move cursor to end of inserted text
          range.collapse(false);
          selection.removeAllRanges();
          selection.addRange(range);
          
          // Trigger input event
          element.dispatchEvent(new Event('input', { bubbles: true }));
          
          return true;
        }
      }
      
      return false;
      
    } catch (error) {
      console.error('Error inserting into element:', error);
      return false;
    }
  }
  
  async copyToClipboard(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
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
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      throw error;
    }
  }
  
  showToast(message, type = 'info') {
    try {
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
        case 'info':
          toast.style.background = '#17a2b8';
          break;
        default:
          toast.style.background = '#28a745';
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
        `;
        document.head.appendChild(style);
      }
      
      // Add to page
      document.body.appendChild(toast);
      
      // Remove after 3 seconds
      setTimeout(() => {
        if (toast.parentNode) {
          toast.remove();
        }
      }, 3000);
      
    } catch (error) {
      console.error('Error showing toast:', error);
    }
  }
  
  truncateText(text, maxLength) {
    if (text.length <= maxLength) {
      return text;
    }
    
    // Try to truncate at word boundary
    const truncated = text.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    
    if (lastSpace > maxLength * 0.8) { // If we can find a space in the last 20%
      return truncated.substring(0, lastSpace) + '...';
    }
    
    return truncated + '...';
  }
}

// Initialize the content script
new SidekickContentScript();
