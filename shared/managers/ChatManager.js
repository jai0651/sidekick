/**
 * ChatManager - Handles chat functionality, message processing, and streaming
 */
class ChatManager {
  constructor(panel, settingsManager, uiManager) {
    this.panel = panel;
    this.settingsManager = settingsManager;
    this.uiManager = uiManager;
    this.currentThread = null;
    this.isTyping = false;
    this.abortController = null;
    this.loadingTimeout = null;
    this.responseTimeout = 30000; // 30 seconds timeout
    
    this.bindEvents();
  }
  
  bindEvents() {
    // No longer need to listen for LLM chunks since we handle responses directly
  }
  
  async loadHistory() {
    try {
      const history = await window.SidekickStorage.getHistory();
      
      if (history.length > 0) {
        this.currentThread = history[history.length - 1];
        if (this.uiManager && this.uiManager.displayThread) {
          this.uiManager.displayThread(this.currentThread);
        }
      } else {
        this.startNewThread();
      }
    } catch (error) {
      console.error('Failed to load history:', error);
      this.startNewThread();
    }
  }
  
  startNewThread() {
    this.currentThread = {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: [],
      timestamp: Date.now()
    };
    
    // Show welcome message if no API key is set
    const settings = this.settingsManager.getSettings();
    if (settings && settings.provider === 'openai' && (!settings.openai.apiKey || settings.openai.apiKey.trim() === '')) {
      const welcomeMessage = {
        role: 'assistant',
        content: "👋 Welcome to Sidekick Copilot!\n\nI'm currently in demo mode. To unlock full AI capabilities:\n\n1. Click the ⚙️ Settings button\n2. Add your OpenAI API key\n3. Get a free key at https://platform.openai.com/api-keys\n\nTry saying 'hello' or 'help' to see demo responses!",
        timestamp: Date.now()
      };
      this.currentThread.messages.push(welcomeMessage);
      if (this.uiManager && this.uiManager.addMessageToUI) {
        this.uiManager.addMessageToUI(welcomeMessage);
      }
    }
  }
  
  async sendMessage(prompt) {
    if (!prompt || this.isTyping) return;
    
    // Add user message
    const userMessage = {
      role: 'user',
      content: prompt,
      timestamp: Date.now()
    };
    
    if (this.uiManager && this.uiManager.addMessageToUI) {
      this.uiManager.addMessageToUI(userMessage);
    }
    this.currentThread.messages.push(userMessage);
    
    // Show typing indicator with timeout
    if (this.uiManager && this.uiManager.showTypingIndicator) {
      this.uiManager.showTypingIndicator();
    }
    this.isTyping = true;
    
    // Set timeout to hide typing indicator if no response
    this.loadingTimeout = setTimeout(() => {
      if (this.isTyping) {
        this.uiManager.hideTypingIndicator();
        this.isTyping = false;
        this.showTimeoutMessage();
      }
    }, this.responseTimeout);
    
    // Prepare LLM request
    const settings = this.settingsManager.getSettings();
    const messages = [
      { role: 'system', content: settings.systemPrompt },
      ...this.currentThread.messages.map(m => ({ role: m.role, content: m.content }))
    ];
    
    const options = {
      messages,
      temperature: settings[settings.provider].temperature,
      maxTokens: settings[settings.provider].maxTokens
    };
    
    if (settings.provider === 'openai') {
      options.apiKey = settings.openai.apiKey;
      options.model = settings.openai.model;
    } else if (settings.provider === 'ollama') {
      options.baseUrl = settings.ollama.baseUrl;
      options.model = settings.ollama.model;
    }
    
    try {
      // Create abort controller for this request
      this.abortController = new AbortController();
      
      // Send LLM request and wait for response
      const response = await chrome.runtime.sendMessage({
        type: 'LLM_REQUEST',
        data: {
          provider: settings.provider,
          options
        }
      });
      
      // Clear timeout since we received a response
      this.clearLoadingTimeout();
      
      if (this.uiManager && this.uiManager.hideTypingIndicator) {
        this.uiManager.hideTypingIndicator();
      }
      this.isTyping = false;
      
      if (response && response.success) {
        // Add assistant message
        const assistantMessage = {
          role: 'assistant',
          content: response.response,
          timestamp: Date.now(),
          isError: false
        };
        
        if (this.uiManager && this.uiManager.addMessageToUI) {
          this.uiManager.addMessageToUI(assistantMessage);
        }
        this.currentThread.messages.push(assistantMessage);
        
        // Enable insert button
        if (this.uiManager && this.uiManager.setInsertButtonEnabled) {
          this.uiManager.setInsertButtonEnabled(true);
        }
      } else {
        // Handle error response
        const errorMessage = {
          role: 'assistant',
          content: response?.error || 'Failed to get response',
          timestamp: Date.now(),
          isError: true
        };
        
        if (this.uiManager && this.uiManager.addMessageToUI) {
          this.uiManager.addMessageToUI(errorMessage);
        }
        this.currentThread.messages.push(errorMessage);
        
        // Disable insert button for errors
        if (this.uiManager && this.uiManager.setInsertButtonEnabled) {
          this.uiManager.setInsertButtonEnabled(false);
        }
      }
      
      // Update thread title if it's the first message
      if (this.currentThread.messages.length === 1) {
        this.currentThread.title = prompt.substring(0, 50) + (prompt.length > 50 ? '...' : '');
      }
      
      // Save to history
      await this.saveHistory();
      
    } catch (error) {
      console.error('Failed to send message:', error);
      this.clearLoadingTimeout();
      if (this.uiManager && this.uiManager.hideTypingIndicator) {
        this.uiManager.hideTypingIndicator();
      }
      this.isTyping = false;
      this.showErrorMessage(error.message || 'Failed to send message');
    }
  }
  
  // Removed handleLLMChunk method - no longer using streaming responses
  
  clearLoadingTimeout() {
    if (this.loadingTimeout) {
      clearTimeout(this.loadingTimeout);
      this.loadingTimeout = null;
    }
  }
  
  showTimeoutMessage() {
    const timeoutMessage = {
      role: 'assistant',
      content: '⚠️ Request timed out. The response is taking longer than expected. Please try again or check your connection.',
      timestamp: Date.now(),
      isError: true
    };
    
    if (this.uiManager && this.uiManager.addMessageToUI) {
      this.uiManager.addMessageToUI(timeoutMessage);
    }
    this.currentThread.messages.push(timeoutMessage);
    this.saveHistory();
  }
  
  showErrorMessage(errorText) {
    const errorMessage = {
      role: 'assistant',
      content: `❌ Error: ${errorText}\n\n💡 Try:\n• Check your internet connection\n• Verify your API key in Settings\n• Try again in a moment`,
      timestamp: Date.now(),
      isError: true
    };
    
    if (this.uiManager && this.uiManager.addMessageToUI) {
      this.uiManager.addMessageToUI(errorMessage);
    }
    this.currentThread.messages.push(errorMessage);
    this.saveHistory();
  }
  
  async retryLastRequest() {
    // Find the last user message before the error
    const lastUserMessage = this.currentThread.messages
      .filter(m => m.role === 'user')
      .pop();
    
    if (!lastUserMessage) {
      window.SidekickUtils.showToast('No request to retry', 'info');
      return;
    }
    
    // Remove the error message
    this.currentThread.messages = this.currentThread.messages.filter(m => !m.isError);
    
    // Redisplay the thread without the error
    if (this.uiManager && this.uiManager.displayThread) {
      this.uiManager.displayThread(this.currentThread);
    }
    
    // Set the input to the last user message
    if (this.uiManager && this.uiManager.setInputValue) {
      this.uiManager.setInputValue(lastUserMessage.content);
    }
    
    // Send the message again
    await this.sendMessage(lastUserMessage.content);
  }
  
  async clearChat() {
    if (confirm('Are you sure you want to clear this chat?')) {
          this.startNewThread();
    if (this.uiManager && this.uiManager.displayThread) {
      this.uiManager.displayThread(this.currentThread);
    }
    if (this.uiManager && this.uiManager.setInsertButtonEnabled) {
      this.uiManager.setInsertButtonEnabled(false);
    }
    await this.saveHistory();
    }
  }
  
  async saveHistory() {
    try {
      const result = await window.SidekickStorage.getHistory();
      let history = result || [];
      
      // Find existing thread or add new one
      const existingIndex = history.findIndex(t => t.id === this.currentThread.id);
      if (existingIndex >= 0) {
        history[existingIndex] = this.currentThread;
      } else {
        history.push(this.currentThread);
      }
      
      // Keep only last 30 threads
      if (history.length > 30) {
        history = history.slice(-30);
      }
      
      await window.SidekickStorage.saveHistory(history);
      
    } catch (error) {
      console.error('Failed to save history:', error);
    }
  }
  
  getCurrentThread() {
    return this.currentThread;
  }
  
  isCurrentlyTyping() {
    return this.isTyping;
  }
}

// Export for use in other modules
if (typeof window !== 'undefined') {
  window.ChatManager = ChatManager;
}
