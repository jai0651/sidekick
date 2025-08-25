/**
 * MessageHandler - Handles message routing and communication
 */
class MessageHandler {
  constructor(llmService, contentScriptManager) {
    this.llmService = llmService;
    this.contentScriptManager = contentScriptManager;
    this.lastActiveTabId = null;
    this.initializeTabTracking();
  }
  
  initializeTabTracking() {
    // Track tab activation to know which tab was last active
    chrome.tabs.onActivated.addListener((activeInfo) => {
      this.lastActiveTabId = activeInfo.tabId;
    });
    
    // Track tab updates to keep track of the last valid tab
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === 'complete' && 
          tab.url && 
          !tab.url.startsWith('chrome-extension://') &&
          !tab.url.startsWith('chrome://') &&
          !tab.url.startsWith('about:')) {
        this.lastActiveTabId = tabId;
      }
    });
  }
  
  handleMessage(message, sender, sendResponse) {
    console.log('Background received message:', message.type, 'from:', sender);
    
    switch (message.type) {
      case 'LLM_REQUEST':
        return this.handleLLMRequest(message.data, sendResponse);
        
      case 'GET_PAGE_CONTEXT':
        console.log('Handling GET_PAGE_CONTEXT...');
        return this.handleGetPageContext(sender, sendResponse);
        
      case 'GET_SELECTION':
        return this.handleGetSelection(sender, sendResponse);
        
      case 'INSERT_TEXT':
        return this.handleInsertText(message.data, sender, sendResponse);
        
      case 'SIDE_PANEL_READY':
        return this.handleSidePanelReady(sender, sendResponse);
        
      default:
        console.warn('Unknown message type:', message.type);
        sendResponse({ error: 'Unknown message type' });
        return false;
    }
  }
  
  handleLLMRequest(data, sendResponse) {
    console.log('Handling LLM request with data:', data);
    
    this.llmService.handleLLMRequest(data).then(result => {
      console.log('LLM request completed successfully:', result);
      sendResponse(result);
    }).catch(error => {
      console.error('LLM request failed:', error);
      sendResponse({ error: error.message });
    });
    return true; // Keep message channel open for async response
  }
  
  handleGetPageContext(sender, sendResponse) {
    this.getActiveTab().then(activeTab => {
      console.log('Active tab found:', activeTab);
      
      if (!activeTab) {
        sendResponse({ error: 'No web page tab found. Please navigate to a regular website.' });
        return;
      }
      
      this.contentScriptManager.forwardToContentScript(
        { type: 'GET_PAGE_CONTEXT' },
        activeTab.id
      ).then(response => {
        console.log('MessageHandler sending response:', response);
        sendResponse(response);
      }).catch(error => {
        console.error('Error in content script communication:', error);
        sendResponse({ error: error.message });
      });
    }).catch(error => {
      console.error('Error in handleGetPageContext:', error);
      sendResponse({ error: error.message });
    });
    
    return true; // Keep message channel open for async response
  }
  
  handleGetSelection(sender, sendResponse) {
    this.getActiveTab().then(activeTab => {
      if (!activeTab) {
        sendResponse({ error: 'No web page tab found. Please navigate to a regular website.' });
        return;
      }
      
      this.contentScriptManager.forwardToContentScript(
        { type: 'GET_SELECTION' },
        activeTab.id
      ).then(response => {
        sendResponse(response);
      }).catch(error => {
        sendResponse({ error: error.message });
      });
    }).catch(error => {
      sendResponse({ error: error.message });
    });
    
    return true; // Keep message channel open for async response
  }
  
  handleInsertText(data, sender, sendResponse) {
    this.getActiveTab().then(activeTab => {
      if (!activeTab) {
        sendResponse({ error: 'No web page tab found. Please navigate to a regular website.' });
        return;
      }
      
      this.contentScriptManager.forwardToContentScript(
        { type: 'INSERT_TEXT', text: data.text },
        activeTab.id
      ).then(response => {
        sendResponse(response);
      }).catch(error => {
        sendResponse({ error: error.message });
      });
    }).catch(error => {
      sendResponse({ error: error.message });
    });
    
    return true; // Keep message channel open for async response
  }
  
  handleSidePanelReady(sender, sendResponse) {
    // Store port for streaming responses
    if (sender.tab) {
      this.llmService.setCurrentPort(sender.tab);
    }
    sendResponse({ success: true });
    return false;
  }
  
  async getActiveTab() {
    try {
      // Priority 1: Try to use the last tracked active tab
      if (this.lastActiveTabId) {
        try {
          const lastTab = await chrome.tabs.get(this.lastActiveTabId);
          if (lastTab && 
              lastTab.url && 
              !lastTab.url.startsWith('chrome-extension://') &&
              !lastTab.url.startsWith('chrome://') &&
              !lastTab.url.startsWith('about:') &&
              lastTab.status === 'complete') {
            console.log('Using last tracked active tab:', lastTab);
            return lastTab;
          }
        } catch (error) {
          console.log('Last tracked tab no longer exists');
        }
      }
      
      // Priority 2: Get all tabs and find a web page tab
      const tabs = await chrome.tabs.query({ currentWindow: true });
      console.log('All tabs found:', tabs.map(t => ({ id: t.id, url: t.url, active: t.active, status: t.status })));
      
      // Find tabs that are web pages (not extension, chrome://, or side panel)
      const webTabs = tabs.filter(tab => 
        tab.url && 
        !tab.url.startsWith('chrome-extension://') &&
        !tab.url.startsWith('chrome://') &&
        !tab.url.startsWith('about:') &&
        !tab.url.startsWith('view-source:') &&
        !tab.url.startsWith('data:') &&
        tab.status === 'complete'
      );
      
      console.log('Web tabs found:', webTabs.map(t => ({ id: t.id, url: t.url, active: t.active })));
      
      // Priority 3: Find a web tab that's not currently active (likely the main page)
      const nonActiveWebTab = webTabs.find(tab => !tab.active);
      
      if (nonActiveWebTab) {
        console.log('Found non-active web tab:', nonActiveWebTab);
        return nonActiveWebTab;
      }
      
      // Priority 4: If no non-active web tab, take the first web tab
      if (webTabs.length > 0) {
        console.log('Using first web tab:', webTabs[0]);
        return webTabs[0];
      }
      
      console.log('No suitable tab found');
      return null;
    } catch (error) {
      console.error('Error getting active tab:', error);
      return null;
    }
  }
}

// Export for use in other modules
self.MessageHandler = MessageHandler;
