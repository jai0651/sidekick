/**
 * UIManager - Handles UI interactions, DOM manipulation, and visual feedback
 */
class UIManager {
  constructor(chatManager, settingsManager) {
    this.chatManager = chatManager;
    this.settingsManager = settingsManager;
    this.backgroundReady = false; // Initialize as not ready
    this.initializeElements();
    this.bindEvents();
  }
  
  setChatManager(chatManager) {
    this.chatManager = chatManager;
  }
  
  initializeElements() {
    // Main elements
    this.chatMessages = document.getElementById('chatMessages');
    this.promptInput = document.getElementById('promptInput');
    this.sendBtn = document.getElementById('sendBtn');
    this.insertBtn = document.getElementById('insertBtn');
    this.typingIndicator = document.getElementById('typingIndicator');
    
    // Context controls
    this.usePageContextBtn = document.getElementById('usePageContext');
    this.useSelectionBtn = document.getElementById('useSelection');
    
    // System prompt
    this.systemPromptToggle = document.getElementById('systemPromptToggle');
    this.systemPromptContainer = document.getElementById('systemPromptContainer');
    
    // Action buttons
    this.copyBtn = document.getElementById('copyBtn');
    this.clearBtn = document.getElementById('clearBtn');
    
    // Settings
    this.settingsBtn = document.getElementById('settingsBtn');
  }
  
  bindEvents() {
    // Send message
    this.sendBtn.addEventListener('click', () => this.handleSendMessage());
    this.promptInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.handleSendMessage();
      }
    });
    
    // Context controls
    this.usePageContextBtn.addEventListener('click', () => this.usePageContext());
    this.useSelectionBtn.addEventListener('click', () => this.useSelection());
    
    // Insert button
    this.insertBtn.addEventListener('click', () => this.insertLastResponse());
    
    // System prompt toggle
    this.systemPromptToggle.addEventListener('click', () => this.toggleSystemPrompt());
    
    // Action buttons
    this.copyBtn.addEventListener('click', () => this.copyLastResponse());
    this.clearBtn.addEventListener('click', () => {
      if (this.chatManager) {
        this.chatManager.clearChat();
      }
    });
    
    // Settings
    this.settingsBtn.addEventListener('click', () => this.settingsManager.openSettings());
  }
  
  async notifyBackground() {
    try {
      console.log('Notifying background that side panel is ready...');
      await chrome.runtime.sendMessage({ type: 'SIDE_PANEL_READY' });
      this.backgroundReady = true;
      console.log('Background notification complete');
    } catch (error) {
      console.warn('Failed to notify background:', error);
      this.backgroundReady = false;
    }
  }
  
  handleSendMessage() {
    const prompt = this.promptInput.value.trim();
    if (!prompt || !this.chatManager || this.chatManager.isCurrentlyTyping()) return;
    
    this.chatManager.sendMessage(prompt);
    this.promptInput.value = '';
  }
  
  async usePageContext() {
    if (!this.backgroundReady) {
      console.log('Background not ready yet, waiting...');
      window.SidekickUtils.showToast('Please wait, initializing...', 'info');
      return;
    }
    
    try {
      console.log('UI sending GET_PAGE_CONTEXT message...');
      const response = await chrome.runtime.sendMessage({ type: 'GET_PAGE_CONTEXT' });
      console.log('UI received response:', response);
      
      if (response && response.success && response.context) {
        const context = `Context:\n${response.context}\n\n`;
        this.promptInput.value = context + this.promptInput.value;
        window.SidekickUtils.showToast('Page context added', 'info');
      } else if (response && response.error) {
        console.log('Response has error:', response.error);
        window.SidekickUtils.showToast(response.error, 'error');
      } else {
        console.log('Response structure:', response);
        window.SidekickUtils.showToast('Failed to get page context - try navigating to a regular website', 'error');
      }
    } catch (error) {
      console.error('Failed to get page context:', error);
      window.SidekickUtils.showToast('Failed to get page context - try navigating to a regular website', 'error');
    }
  }
  
  async useSelection() {
    if (!this.backgroundReady) {
      console.log('Background not ready yet, waiting...');
      window.SidekickUtils.showToast('Please wait, initializing...', 'info');
      return;
    }
    
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_SELECTION' });
      if (response && response.success && response.selection) {
        const selection = `Selection:\n${response.selection}\n\n`;
        this.promptInput.value = selection + this.promptInput.value;
        window.SidekickUtils.showToast('Selection added', 'info');
      } else if (response && response.error) {
        window.SidekickUtils.showToast(response.error, 'error');
      } else {
        window.SidekickUtils.showToast('No text selected', 'info');
      }
    } catch (error) {
      console.error('Failed to get selection:', error);
      window.SidekickUtils.showToast('Failed to get selection', 'error');
    }
  }
  
  async insertLastResponse() {
    if (!this.backgroundReady) {
      console.log('Background not ready yet, waiting...');
      window.SidekickUtils.showToast('Please wait, initializing...', 'info');
      return;
    }
    
    if (!this.chatManager) {
      window.SidekickUtils.showToast('Chat manager not available', 'error');
      return;
    }
    
    const currentThread = this.chatManager.getCurrentThread();
    const lastAssistantMessage = currentThread.messages
      .filter(m => m.role === 'assistant' && !m.isError)
      .pop();
    
    if (!lastAssistantMessage) {
      window.SidekickUtils.showToast('No response to insert', 'info');
      return;
    }
    
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'INSERT_TEXT',
        text: lastAssistantMessage.content
      });
      
      if (response && response.success) {
        window.SidekickUtils.showToast('Text inserted successfully', 'info');
      } else {
        window.SidekickUtils.showToast('Failed to insert text', 'error');
      }
    } catch (error) {
      console.error('Failed to insert text:', error);
      window.SidekickUtils.showToast('Failed to insert text', 'error');
    }
  }
  
  async copyLastResponse() {
    if (!this.chatManager) {
      window.SidekickUtils.showToast('Chat manager not available', 'error');
      return;
    }
    
    const currentThread = this.chatManager.getCurrentThread();
    const lastAssistantMessage = currentThread.messages
      .filter(m => m.role === 'assistant' && !m.isError)
      .pop();
    
    if (!lastAssistantMessage) {
      window.SidekickUtils.showToast('No response to copy', 'info');
      return;
    }
    
    try {
      await window.SidekickUtils.copyToClipboard(lastAssistantMessage.content);
      window.SidekickUtils.showToast('Response copied to clipboard', 'info');
    } catch (error) {
      console.error('Failed to copy text:', error);
      window.SidekickUtils.showToast('Failed to copy text', 'error');
    }
  }
  
  toggleSystemPrompt() {
    this.systemPromptContainer.classList.toggle('hidden');
  }
  
  displayThread(thread) {
    this.chatMessages.innerHTML = '';
    thread.messages.forEach(message => {
      this.addMessageToUI(message);
    });
    this.scrollToBottom();
  }
  
  addMessageToUI(message) {
    const messageElement = this.createMessageElement(message);
    this.chatMessages.appendChild(messageElement);
    this.scrollToBottom();
  }
  
  appendChunkToUI(chunk) {
    // Find or create assistant message element
    let messageElement = this.chatMessages.querySelector('.message.assistant:last-child');
    
    if (!messageElement) {
      // Create new assistant message
      messageElement = this.createMessageElement({
        role: 'assistant',
        content: '',
        timestamp: Date.now()
      });
      this.chatMessages.appendChild(messageElement);
    }
    
    // Append chunk to message content
    const contentElement = messageElement.querySelector('.message-text');
    contentElement.textContent += chunk;
    
    this.scrollToBottom();
  }
  
  createMessageElement(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${message.role}`;
    
    if (message.isError) {
      messageDiv.classList.add('error');
    }
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = message.role === 'user' ? '👤' : (message.isError ? '⚠️' : '🤖');
    
    const content = document.createElement('div');
    content.className = 'message-content';
    
    const text = document.createElement('div');
    text.className = 'message-text';
    text.textContent = message.content;
    
    const meta = document.createElement('div');
    meta.className = 'message-meta';
    meta.textContent = new Date(message.timestamp).toLocaleTimeString();
    
    content.appendChild(text);
    content.appendChild(meta);
    
    // Add retry button for error messages
    if (message.isError && message.role === 'assistant') {
      const retryBtn = document.createElement('button');
      retryBtn.className = 'btn btn-secondary retry-btn';
      retryBtn.textContent = '🔄 Retry';
      retryBtn.title = 'Retry this request';
      retryBtn.addEventListener('click', () => this.chatManager.retryLastRequest());
      content.appendChild(retryBtn);
    }
    
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);
    
    return messageDiv;
  }
  
  showTypingIndicator() {
    this.typingIndicator.classList.remove('hidden');
    this.updateTypingIndicatorText('Thinking...');
    this.scrollToBottom();
  }
  
  hideTypingIndicator() {
    this.typingIndicator.classList.add('hidden');
  }
  
  updateTypingIndicatorText(text) {
    const textElement = this.typingIndicator.querySelector('.typing-text');
    if (textElement) {
      textElement.textContent = text;
    } else {
      // Create text element if it doesn't exist
      const textDiv = document.createElement('div');
      textDiv.className = 'typing-text';
      textDiv.textContent = text;
      this.typingIndicator.appendChild(textDiv);
    }
  }
  
  setInsertButtonEnabled(enabled) {
    this.insertBtn.disabled = !enabled;
  }
  
  setInputValue(value) {
    this.promptInput.value = value;
  }
  
  scrollToBottom() {
    this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
  }
}

// Export for use in other modules
if (typeof window !== 'undefined') {
  window.UIManager = UIManager;
}
