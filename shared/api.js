// Shared API module for Sidekick Copilot
// Handles OpenAI and Ollama API calls with streaming support

export async function* callOpenAI({ apiKey, model, system, messages, temperature, maxTokens, signal }) {
  if (!apiKey) {
    throw new Error('OpenAI API key is required');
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

export async function* callOllama({ baseUrl, model, system, messages, temperature, maxTokens, signal }) {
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
      const errorText = await response.text();
      throw new Error(`Ollama API error: ${response.status} ${response.statusText} - ${errorText}`);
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
          if (line.trim()) {
            try {
              const parsed = JSON.parse(line);
              if (parsed.message?.content) {
                yield parsed.message.content;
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

export async function callLLM(provider, options) {
  switch (provider) {
    case 'openai':
      return callOpenAI(options);
    case 'ollama':
      return callOllama(options);
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}

// Fallback non-streaming functions for compatibility
export async function callOpenAINonStreaming({ apiKey, model, system, messages, temperature, maxTokens, signal }) {
  if (!apiKey) {
    throw new Error('OpenAI API key is required');
  }
  
  const requestBody = {
    model: model || 'gpt-4o-mini',
    messages: messages || [],
    temperature: temperature || 0.7,
    max_tokens: maxTokens || 1000,
    stream: false
  };
  
  if (system) {
    requestBody.messages.unshift({ role: 'system', content: system });
  }
  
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
  
  const data = await response.json();
  return data.choices[0]?.message?.content || '';
}

export async function callOllamaNonStreaming({ baseUrl, model, system, messages, temperature, maxTokens, signal }) {
  const url = `${baseUrl || 'http://localhost:11434'}/api/chat`;
  
  const requestBody = {
    model: model || 'llama3.2',
    messages: messages || [],
    stream: false,
    options: {
      temperature: temperature || 0.7,
      num_predict: maxTokens || 1000
    }
  };
  
  if (system) {
    requestBody.messages.unshift({ role: 'system', content: system });
  }
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody),
    signal
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Ollama API error: ${response.status} ${response.statusText} - ${errorText}`);
  }
  
  const data = await response.json();
  return data.message?.content || '';
}
