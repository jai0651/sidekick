/**
 * Background Service Worker - Modular Version
 * This file orchestrates all the services and managers
 */

// Import services and managers
importScripts('shared/services/LLMService.js');
importScripts('shared/managers/MessageHandler.js');
importScripts('shared/managers/ContentScriptManager.js');

// Initialize services and managers
const llmService = new self.LLMService();
const contentScriptManager = new self.ContentScriptManager();
const messageHandler = new self.MessageHandler(llmService, contentScriptManager);

// Handle side panel connection - check if API is available
if (typeof chrome.sidePanel !== 'undefined') {
  try {
    // Prefer native behavior: open side panel on action icon click
    if (chrome.sidePanel.setPanelBehavior) {
      chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((error) => {
        console.warn('Failed to set side panel behavior:', error);
      });
    }

    // Only add listener if the API is available
    if (chrome.sidePanel.onOpened) {
      chrome.sidePanel.onOpened.addListener((tab) => {
        console.log('Side panel opened for tab:', tab.id);
      });
    }
  } catch (error) {
    console.warn('Side panel API not available:', error);
  }
} else {
  console.warn('Side panel API not available in this Chrome version');
}

// Handle messages from side panel and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  return messageHandler.handleMessage(message, sender, sendResponse);
});

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('Sidekick Copilot installed');
  
  // Set default settings
  chrome.storage.local.set({
    settings: {
      provider: 'openai',
      openai: {
        apiKey: '',
        model: 'gpt-4o-mini',
        temperature: 0.7,
        maxTokens: 1000
      },
      ollama: {
        baseUrl: 'http://localhost:11434',
        model: 'llama3.2',
        temperature: 0.7,
        maxTokens: 1000
      },
      autoSendPageContent: false,
      systemPrompt: 'You are Sidekick Copilot, a concise assistant. Prefer short, actionable answers with bullets or numbered steps. If the user asked to fill a field, return clean text with no preamble.'
    },
    history: []
  });

  // Ensure action click opens side panel by default (for supported Chrome versions)
  if (typeof chrome.sidePanel !== 'undefined' && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((error) => {
      console.warn('Failed to set side panel behavior on install:', error);
    });
  }
});

// Handle tab updates to reset current port
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'loading') {
    llmService.setCurrentPort(null);
  }
});

// Fallback: If setPanelBehavior is unavailable, open the side panel manually on action click
chrome.action.onClicked.addListener(async (tab) => {
  try {
    if (typeof chrome.sidePanel === 'undefined') {
      console.warn('Side panel API not available');
      return;
    }

    if (chrome.sidePanel.setOptions && tab?.id) {
      await chrome.sidePanel.setOptions({ tabId: tab.id, path: 'panel.html', enabled: true });
    }

    if (chrome.sidePanel.open) {
      // Prefer opening for the current window if available
      await chrome.sidePanel.open({ windowId: tab.windowId });
    }
  } catch (error) {
    console.error('Error opening side panel on action click:', error);
  }
});
