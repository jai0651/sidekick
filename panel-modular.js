/**
 * Sidekick Copilot Panel - Modular Version
 * This file orchestrates all the managers and provides the main entry point
 */

// Main panel class that coordinates all managers
class SidekickPanel {
  constructor() {
    this.initializeManagers();
    this.loadInitialData();
  }
  
  initializeManagers() {
    // Initialize managers in dependency order
    this.settingsManager = new SettingsManager();
    this.uiManager = new UIManager(null, this.settingsManager); // Pass null initially
    this.chatManager = new ChatManager(this, this.settingsManager, this.uiManager);
    this.uiManager.setChatManager(this.chatManager); // Set the chat manager reference
  }
  
  async loadInitialData() {
    // Load settings and history
    await this.settingsManager.loadSettings();
    await this.chatManager.loadHistory();
    
    // Notify background after everything is loaded
    await this.uiManager.notifyBackground();
  }
  
  // Delegate methods to appropriate managers
  getSettings() {
    return this.settingsManager.getSettings();
  }
  
  getCurrentThread() {
    return this.chatManager.getCurrentThread();
  }
  
  isCurrentlyTyping() {
    return this.chatManager.isCurrentlyTyping();
  }
}

// Initialize the panel when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new SidekickPanel();
});
