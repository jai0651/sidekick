/**
 * ContentScriptManager - Handles content script communication and URL validation
 */
class ContentScriptManager {
  constructor() {}
  
  // Check if URL is accessible for content scripts
  isUrlAccessible(url) {
    if (!url) return false;
    
    // Block chrome://, chrome-extension://, and other restricted URLs
    const restrictedProtocols = [
      'chrome://',
      'chrome-extension://',
      'moz-extension://',
      'edge://',
      'about:',
      'view-source:',
      'data:',
      'file://'
    ];
    
    return !restrictedProtocols.some(protocol => url.startsWith(protocol));
  }
  
  // Forward messages to content scripts
  async forwardToContentScript(message, tabId) {
    if (!tabId) {
      return { error: 'No active tab found' };
    }
    
    // Get tab info to check URL
    let tab;
    try {
      tab = await chrome.tabs.get(tabId);
    } catch (error) {
      console.error('Error getting tab info:', error);
      return { error: 'Failed to get tab information' };
    }
    
    // Check if URL is accessible
    if (!this.isUrlAccessible(tab.url)) {
      return { 
        error: 'Cannot access this page. Please navigate to a regular website (not chrome://, settings, etc.)' 
      };
    }
    
    try {
      // First try to send the message (in case content script is already loaded)
      console.log('Attempting to send message to content script...');
      const response = await chrome.tabs.sendMessage(tabId, message);
      console.log('ContentScriptManager received response:', response);
      return response;
    } catch (error) {
      console.log('Content script not loaded, injecting it... Error:', error.message);
      
      // Inject content script manually
      try {
        console.log('Injecting content script...');
        
        // Check if the tab is ready for injection
        const tabInfo = await chrome.tabs.get(tabId);
        if (tabInfo.status !== 'complete') {
          console.log('Tab not ready, waiting for completion...');
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        await chrome.scripting.executeScript({
          target: { tabId: tabId },
          files: ['content.js']
        });
        console.log('Content script injected successfully');
        
        // Wait a moment for the script to initialize
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Try sending the message again
        console.log('Attempting to send message after injection...');
        const response = await chrome.tabs.sendMessage(tabId, message);
        console.log('ContentScriptManager received response after injection:', response);
        return response;
      } catch (injectionError) {
        console.error('Error injecting content script:', injectionError);
        return { error: `Failed to communicate with page - content script injection failed: ${injectionError.message}` };
      }
    }
  }
}

// Export for use in other modules
self.ContentScriptManager = ContentScriptManager;
