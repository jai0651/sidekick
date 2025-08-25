/**
 * SettingsManager - Handles settings loading, saving, and form management
 */
class SettingsManager {
  constructor() {
    this.settings = null;
    this.initializeElements();
    this.bindEvents();
    this.loadSettings();
  }
  
  initializeElements() {
    // Settings modal
    this.settingsModal = document.getElementById('settingsModal');
    this.providerSelect = document.getElementById('providerSelect');
    this.openaiSettings = document.getElementById('openaiSettings');
    this.ollamaSettings = document.getElementById('ollamaSettings');
    this.saveSettingsBtn = document.getElementById('saveSettings');
    this.cancelSettingsBtn = document.getElementById('cancelSettings');
    
    // Settings form elements
    this.openaiApiKey = document.getElementById('openaiApiKey');
    this.openaiModel = document.getElementById('openaiModel');
    this.ollamaBaseUrl = document.getElementById('ollamaBaseUrl');
    this.ollamaModel = document.getElementById('ollamaModel');
    this.temperature = document.getElementById('temperature');
    this.temperatureValue = document.getElementById('temperatureValue');
    this.maxTokens = document.getElementById('maxTokens');
    this.autoSendPageContent = document.getElementById('autoSendPageContent');
    this.systemPromptInput = document.getElementById('systemPromptInput');
  }
  
  bindEvents() {
    // Settings
    this.providerSelect.addEventListener('change', () => this.toggleProviderSettings());
    this.saveSettingsBtn.addEventListener('click', () => this.saveSettings());
    this.cancelSettingsBtn.addEventListener('click', () => this.closeSettings());
    
    // Close settings button
    const closeSettingsBtn = document.getElementById('closeSettings');
    if (closeSettingsBtn) {
      closeSettingsBtn.addEventListener('click', () => this.closeSettings());
    }
    
    // Temperature slider
    this.temperature.addEventListener('input', () => {
      this.temperatureValue.textContent = this.temperature.value;
    });
    
    // Close settings on outside click
    this.settingsModal.addEventListener('click', (e) => {
      if (e.target === this.settingsModal) {
        this.closeSettings();
      }
    });
  }
  
  async loadSettings() {
    try {
      this.settings = await window.SidekickStorage.getSettings();
      this.populateSettingsForm();
    } catch (error) {
      console.error('Failed to load settings:', error);
      this.settings = window.SidekickStorage.defaultSettings;
    }
  }
  
  populateSettingsForm() {
    if (!this.settings) return;
    
    this.providerSelect.value = this.settings.provider;
    this.openaiApiKey.value = this.settings.openai.apiKey;
    this.openaiModel.value = this.settings.openai.model;
    this.ollamaBaseUrl.value = this.settings.ollama.baseUrl;
    this.ollamaModel.value = this.settings.ollama.model;
    this.temperature.value = this.settings.openai.temperature;
    this.temperatureValue.textContent = this.settings.openai.temperature;
    this.maxTokens.value = this.settings.openai.maxTokens;
    this.autoSendPageContent.checked = this.settings.autoSendPageContent;
    this.systemPromptInput.value = this.settings.systemPrompt;
    
    this.toggleProviderSettings();
  }
  
  toggleProviderSettings() {
    const provider = this.providerSelect.value;
    this.openaiSettings.classList.toggle('hidden', provider !== 'openai');
    this.ollamaSettings.classList.toggle('hidden', provider !== 'ollama');
  }
  
  openSettings() {
    this.settingsModal.classList.remove('hidden');
  }
  
  closeSettings() {
    this.settingsModal.classList.add('hidden');
  }
  
  async saveSettings() {
    try {
      const newSettings = {
        provider: this.providerSelect.value,
        openai: {
          apiKey: this.openaiApiKey.value,
          model: this.openaiModel.value,
          temperature: parseFloat(this.temperature.value),
          maxTokens: parseInt(this.maxTokens.value)
        },
        ollama: {
          baseUrl: this.ollamaBaseUrl.value,
          model: this.ollamaModel.value,
          temperature: parseFloat(this.temperature.value),
          maxTokens: parseInt(this.maxTokens.value)
        },
        autoSendPageContent: this.autoSendPageContent.checked,
        systemPrompt: this.systemPromptInput.value
      };
      
      await window.SidekickStorage.saveSettings(newSettings);
      this.settings = newSettings;
      this.closeSettings();
      window.SidekickUtils.showToast('Settings saved', 'info');
      
    } catch (error) {
      console.error('Failed to save settings:', error);
      window.SidekickUtils.showToast('Failed to save settings', 'error');
    }
  }
  
  getSettings() {
    return this.settings;
  }
  
  updateSettings(newSettings) {
    this.settings = newSettings;
  }
}

// Export for use in other modules
if (typeof window !== 'undefined') {
  window.SettingsManager = SettingsManager;
}
