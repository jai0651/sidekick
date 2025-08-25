/**
 * LLMService - Handles AI API calls, streaming, and error management
 */
class LLMService {
  constructor() {
    this.currentPort = null;
  }
  
  setCurrentPort(port) {
    this.currentPort = port;
  }
  
  async handleLLMRequest(data) {
    try {
      const { provider, options } = data;
      
      let responseStream;
      
      if (provider === 'openai') {
        // Check if API key is set
        if (!options.apiKey || options.apiKey.trim() === '') {
          // Provide demo response when no API key is set
          responseStream = this.generateDemoResponse(options.messages);
        } else {
          responseStream = this.callOpenAI(options);
        }
      } else if (provider === 'ollama') {
        responseStream = this.callOllama(options);
      } else {
        throw new Error(`Unknown provider: ${provider}`);
      }
      
      // Collect the full response
      let fullResponse = '';
      
      try {
        for await (const chunk of responseStream) {
          fullResponse += chunk;
        }
        
        return { success: true, response: fullResponse };
        
      } catch (streamError) {
        console.error('Streaming error:', streamError);
        throw streamError;
      }
      
    } catch (error) {
      console.error('LLM request failed:', error);
      throw error;
    }
  }
  
  // Generate demo response when no API key is set
  async* generateDemoResponse(messages) {
    const lastMessage = messages[messages.length - 1];
    const userInput = lastMessage?.content || '';
    
    // Simple demo responses based on common queries
    let demoResponse = '';
    
    if (userInput.toLowerCase().includes('hello') || userInput.toLowerCase().includes('hi')) {
      demoResponse = "Hello! I'm Sidekick Copilot in demo mode. To use the full AI features, please set your OpenAI API key in Settings. You can get one for free at https://platform.openai.com/api-keys";
    } else if (userInput.toLowerCase().includes('help') || userInput.toLowerCase().includes('what can you do')) {
      demoResponse = "I'm Sidekick Copilot! I can help you with:\n\n• Reading and analyzing web pages\n• Answering questions about content\n• Writing and editing text\n• Filling out forms\n• Code assistance\n\nTo unlock full AI capabilities, add your OpenAI API key in Settings.";
    } else if (userInput.toLowerCase().includes('demo') || userInput.toLowerCase().includes('test')) {
      demoResponse = "This is a demo response! The extension is working correctly. To use real AI features:\n\n1. Go to Settings (⚙️ icon)\n2. Add your OpenAI API key\n3. Start chatting with full AI capabilities";
    } else {
      demoResponse = "I'm currently in demo mode. This is a sample response to show the extension is working. To use real AI features, please set your OpenAI API key in Settings. Get one at https://platform.openai.com/api-keys";
    }
    
    // Simulate streaming response
    const words = demoResponse.split(' ');
    for (const word of words) {
      yield word + ' ';
      await new Promise(resolve => setTimeout(resolve, 50)); // 50ms delay between words
    }
  }
  
  // OpenAI API function
  async* callOpenAI({ apiKey, model, system, messages, temperature, maxTokens, signal }) {
    if (!apiKey || apiKey.trim() === '') {
      throw new Error('OpenAI API key is required. Please go to Settings and add your API key from https://platform.openai.com/api-keys');
    }
    
    const requestBody = {
      model: model || 'gpt-4o-mini',
      messages: messages || [],
      temperature: temperature || 0.7,
      max_tokens: maxTokens || 1000,
      stream: true
    };
    
    // Add system message if provided
    if (system) {
      requestBody.messages.unshift({ role: 'system', content: system });
    }
    
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(requestBody),
        signal
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`OpenAI API error: ${response.status} ${response.statusText} - ${errorData.error?.message || 'Unknown error'}`);
      }
      
      if (!response.body) {
        throw new Error('Response body is not available for streaming');
      }
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              
              if (data === '[DONE]') {
                return;
              }
              
              try {
                const parsed = JSON.parse(data);
                if (parsed.choices && parsed.choices[0]?.delta?.content) {
                  yield parsed.choices[0].delta.content;
                }
              } catch (parseError) {
                // Skip malformed JSON chunks
                continue;
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
      
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request was aborted');
      }
      throw error;
    }
  }
  
  // Ollama API function
  async* callOllama({ baseUrl, model, system, messages, temperature, maxTokens, signal }) {
    const url = `${baseUrl || 'http://localhost:11434'}/api/chat`;
    
    const requestBody = {
      model: model || 'llama3.2',
      messages: messages || [],
      stream: true,
      options: {
        temperature: temperature || 0.7,
        num_predict: maxTokens || 1000
      }
    };
    
    // Add system message if provided
    if (system) {
      requestBody.messages.unshift({ role: 'system', content: system });
    }
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody),
        signal
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Ollama API error: ${response.status} ${response.statusText} - ${errorData.error || 'Unknown error'}`);
      }
      
      if (!response.body) {
        throw new Error('Response body is not available for streaming');
      }
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.trim() === '') continue;
            
            try {
              const parsed = JSON.parse(line);
              if (parsed.message?.content) {
                yield parsed.message.content;
              }
              if (parsed.done) {
                return;
              }
            } catch (parseError) {
              // Skip malformed JSON chunks
              continue;
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
      
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request was aborted');
      }
      throw error;
    }
  }
}

// Export for use in other modules
self.LLMService = LLMService;
