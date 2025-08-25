// Storage utility module for Sidekick Copilot
// Handles chrome.storage.local operations for settings and history

// Make storage available globally
window.SidekickStorage = {};

window.SidekickStorage.defaultSettings = {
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
};

// Settings management
window.SidekickStorage.getSettings = async function() {
  try {
    const result = await chrome.storage.local.get('settings');
    return result.settings || window.SidekickStorage.defaultSettings;
  } catch (error) {
    console.error('Failed to get settings:', error);
    return window.SidekickStorage.defaultSettings;
  }
};

window.SidekickStorage.saveSettings = async function(settings) {
  try {
    await chrome.storage.local.set({ settings });
    return true;
  } catch (error) {
    console.error('Failed to save settings:', error);
    return false;
  }
};

window.SidekickStorage.updateSettings = async function(updates) {
  try {
    const currentSettings = await window.SidekickStorage.getSettings();
    const newSettings = { ...currentSettings, ...updates };
    await window.SidekickStorage.saveSettings(newSettings);
    return newSettings;
  } catch (error) {
    console.error('Failed to update settings:', error);
    return null;
  }
};

window.SidekickStorage.resetSettings = async function() {
  try {
    await window.SidekickStorage.saveSettings(window.SidekickStorage.defaultSettings);
    return true;
  } catch (error) {
    console.error('Failed to reset settings:', error);
    return false;
  }
};

// History management
window.SidekickStorage.getHistory = async function() {
  try {
    const result = await chrome.storage.local.get('history');
    return result.history || [];
  } catch (error) {
    console.error('Failed to get history:', error);
    return [];
  }
};

window.SidekickStorage.saveHistory = async function(history) {
  try {
    await chrome.storage.local.set({ history });
    return true;
  } catch (error) {
    console.error('Failed to save history:', error);
    return false;
  }
};

window.SidekickStorage.appendMessage = async function(threadId, message) {
  try {
    const history = await window.SidekickStorage.getHistory();
    const threadIndex = history.findIndex(t => t.id === threadId);
    
    if (threadIndex >= 0) {
      history[threadIndex].messages.push(message);
      history[threadIndex].timestamp = Date.now();
    } else {
      // Create new thread if not found
      const newThread = {
        id: threadId,
        title: message.content.substring(0, 50) + (message.content.length > 50 ? '...' : ''),
        messages: [message],
        timestamp: Date.now()
      };
      history.push(newThread);
    }
    
    // Keep only last 30 threads
    if (history.length > 30) {
      history.splice(0, history.length - 30);
    }
    
    await window.SidekickStorage.saveHistory(history);
    return true;
    
  } catch (error) {
    console.error('Failed to append message:', error);
    return false;
  }
};

window.SidekickStorage.newThread = async function() {
  try {
    const threadId = Date.now().toString();
    const thread = {
      id: threadId,
      title: 'New Chat',
      messages: [],
      timestamp: Date.now()
    };
    
    const history = await window.SidekickStorage.getHistory();
    history.push(thread);
    
    // Keep only last 30 threads
    if (history.length > 30) {
      history.splice(0, history.length - 30);
    }
    
    await window.SidekickStorage.saveHistory(history);
    return thread;
    
  } catch (error) {
    console.error('Failed to create new thread:', error);
    return null;
  }
};

window.SidekickStorage.updateThread = async function(threadId, updates) {
  try {
    const history = await window.SidekickStorage.getHistory();
    const threadIndex = history.findIndex(t => t.id === threadId);
    
    if (threadIndex >= 0) {
      history[threadIndex] = { ...history[threadIndex], ...updates };
      await window.SidekickStorage.saveHistory(history);
      return true;
    }
    
    return false;
    
  } catch (error) {
    console.error('Failed to update thread:', error);
    return false;
  }
};

window.SidekickStorage.deleteThread = async function(threadId) {
  try {
    const history = await window.SidekickStorage.getHistory();
    const filteredHistory = history.filter(t => t.id !== threadId);
    
    if (filteredHistory.length !== history.length) {
      await window.SidekickStorage.saveHistory(filteredHistory);
      return true;
    }
    
    return false;
    
  } catch (error) {
    console.error('Failed to delete thread:', error);
    return false;
  }
};

window.SidekickStorage.clearHistory = async function() {
  try {
    await chrome.storage.local.remove('history');
    return true;
  } catch (error) {
    console.error('Failed to clear history:', error);
    return false;
  }
};

// Export/Import functionality
window.SidekickStorage.exportData = async function() {
  try {
    const [settings, history] = await Promise.all([
      window.SidekickStorage.getSettings(),
      window.SidekickStorage.getHistory()
    ]);
    
    const exportData = {
      version: '1.0.0',
      timestamp: Date.now(),
      settings,
      history
    };
    
    return JSON.stringify(exportData, null, 2);
    
  } catch (error) {
    console.error('Failed to export data:', error);
    return null;
  }
};

window.SidekickStorage.importData = async function(jsonString) {
  try {
    const importData = JSON.parse(jsonString);
    
    if (!importData.version || !importData.settings || !importData.history) {
      throw new Error('Invalid export format');
    }
    
    // Validate and import settings
    if (importData.settings) {
      await window.SidekickStorage.saveSettings(importData.settings);
    }
    
    // Validate and import history
    if (Array.isArray(importData.history)) {
      await window.SidekickStorage.saveHistory(importData.history);
    }
    
    return true;
    
  } catch (error) {
    console.error('Failed to import data:', error);
    return false;
  }
};

// Utility functions
window.SidekickStorage.getStorageUsage = async function() {
  try {
    const result = await chrome.storage.local.getBytesInUse();
    return result;
  } catch (error) {
    console.error('Failed to get storage usage:', error);
    return 0;
  }
};

window.SidekickStorage.cleanupOldData = async function() {
  try {
    const history = await window.SidekickStorage.getHistory();
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    
    const filteredHistory = history.filter(thread => 
      thread.timestamp > thirtyDaysAgo
    );
    
    if (filteredHistory.length !== history.length) {
      await window.SidekickStorage.saveHistory(filteredHistory);
      return history.length - filteredHistory.length;
    }
    
    return 0;
    
  } catch (error) {
    console.error('Failed to cleanup old data:', error);
    return 0;
  }
};
