# Sidekick Copilot

A powerful Chrome extension that provides a Copilot-like AI assistant in a side panel, capable of reading web pages, answering queries with LLMs, and inserting generated text into focused inputs.

## Features

- **🤖 AI-Powered Chat**: Chat with OpenAI GPT-4o-mini or Ollama models
- **📄 Page Context Awareness**: Read and understand current web page content
- **✂️ Text Selection**: Use highlighted text as context for AI responses
- **⌨️ Smart Insertion**: Insert AI responses directly into focused inputs, textareas, or contenteditable elements
- **🔒 Privacy-First**: No automatic page content sharing - only when you explicitly request it
- **⚙️ Customizable**: Adjust system prompts, temperature, and other LLM parameters
- **💾 Persistent History**: Save and manage your chat conversations
- **🎨 Modern UI**: Clean, responsive interface that works on any screen size

## Installation

### Load as Unpacked Extension

1. **Download/Clone** this repository to your local machine
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer Mode** by toggling the switch in the top right
4. **Click "Load unpacked"** and select the `sidekick-copilot` folder
5. **Pin the extension** to your toolbar for easy access

### Generate Icons (Required)

Before loading the extension, you need to generate PNG icons from the provided SVG:

```bash
cd sidekick-copilot
node generate-icons.js
```

Then manually convert the SVG to PNG files using:
- **Online converters**: [Convertio](https://convertio.co/svg-png/), [CloudConvert](https://cloudconvert.com/svg-to-png)
- **Command line**: ImageMagick (`convert icon.svg icon16.png`)
- **Design tools**: Figma, Sketch, Adobe Illustrator

Required sizes: `16x16`, `32x32`, `48x48`, `128x128`

## Setup

### 1. Configure API Provider

1. **Click the Sidekick Copilot extension icon** in your toolbar
2. **Click "Settings"** to open the configuration panel
3. **Choose your provider**:
   - **OpenAI**: Enter your API key and select a model
   - **Ollama**: Set your local Ollama server URL and model

### 2. API Configuration

#### OpenAI
- **API Key**: Get from [OpenAI Platform](https://platform.openai.com/api-keys)
- **Model**: Defaults to `gpt-4o-mini` (recommended)
- **Temperature**: Controls response creativity (0.0 = focused, 2.0 = creative)
- **Max Tokens**: Maximum response length

#### Ollama
- **Base URL**: Defaults to `http://localhost:11434`
- **Model**: Your installed Ollama model (e.g., `llama3.2`, `mistral`)
- **Install Ollama**: [ollama.ai](https://ollama.ai)

### 3. System Prompt

Customize the AI's behavior with a custom system prompt. Default:
> "You are Sidekick Copilot, a concise assistant. Prefer short, actionable answers with bullets or numbered steps. If the user asked to fill a field, return clean text with no preamble."

## Usage

### Opening the Side Panel

1. **Click the extension icon** and select "Open Side Panel"
2. **Use keyboard shortcut**: `Ctrl+Shift+S` (configurable)
3. **Right-click** on any page and select "Open Sidekick Copilot"

### Basic Chat

1. **Type your question** in the input field
2. **Press Enter** or click "Send"
3. **View the AI response** as it streams in real-time

### Using Page Context

1. **Click "Use page context"** to include visible page content
2. **Click "Use selection only"** to use only highlighted text
3. **Ask questions** about the content or request summaries

### Inserting Responses

1. **Focus on an input field** (text input, textarea, contenteditable)
2. **Click "Insert"** to paste the last AI response
3. **Fallback**: If no focused input, text is copied to clipboard

### Managing Conversations

- **Clear chat**: Start a new conversation
- **Copy responses**: Copy the last AI response to clipboard
- **History**: Chat history is automatically saved (last 30 conversations)

## Privacy & Security

### Data Handling
- **No automatic data collection**: Page content is only read when you explicitly request it
- **Local storage**: Settings and chat history stored locally in your browser
- **No external tracking**: No analytics or user behavior tracking

### API Security
- **API keys stored locally**: Never sent to our servers
- **Direct communication**: Extension communicates directly with OpenAI/Ollama APIs
- **HTTPS only**: All API calls use secure connections

### Content Limits
- **Page context**: Truncated to ~8,000 characters for efficiency
- **Selection**: No size limits on highlighted text
- **History**: Limited to last 30 conversations to manage storage

## Troubleshooting

### Common Issues

#### Extension Won't Load
- **Check manifest.json**: Ensure it's valid JSON
- **Verify icons**: All required PNG icons must be present
- **Developer mode**: Must be enabled in Chrome extensions

#### Side Panel Not Opening
- **Check permissions**: Extension needs `sidePanel` permission
- **Browser version**: Requires Chrome 114+ for side panel API
- **Extension reload**: Try reloading the extension

#### API Calls Failing

**OpenAI Issues:**
- **Invalid API key**: Verify your key is correct and active
- **Rate limits**: Check your OpenAI account usage
- **Model availability**: Ensure the model exists and is accessible

**Ollama Issues:**
- **Server not running**: Start Ollama with `ollama serve`
- **Wrong URL**: Verify the base URL in settings
- **Model not installed**: Install with `ollama pull <model-name>`

#### Content Script Issues
- **Page restrictions**: Some sites block content scripts
- **Shadow DOM**: Complex pages may have limited access
- **Iframes**: Content in iframes may not be accessible

#### Text Insertion Not Working
- **Element type**: Only works with inputs, textareas, and contenteditable
- **Focus state**: Element must be actively focused
- **Page restrictions**: Some sites prevent programmatic text insertion

### Debug Mode

Enable debug logging:
1. **Open DevTools** (F12)
2. **Go to Console tab**
3. **Look for "Sidekick Copilot"** messages
4. **Check for errors** in the background script

### Performance Issues

- **Large pages**: Very long pages may slow down context extraction
- **Many tabs**: Extension runs in each tab - close unused tabs
- **Storage**: Clear old chat history if storage becomes large

## Advanced Features

### Keyboard Shortcuts

- **Ctrl+Enter**: Send message (in chat input)
- **Ctrl+Shift+S**: Open side panel
- **Escape**: Close modals and panels

### Custom System Prompts

Create specialized AI personas:
- **Code Assistant**: "You are a coding expert. Provide clear, commented code examples."
- **Writing Helper**: "You are a writing coach. Help improve clarity and style."
- **Research Assistant**: "You are a research analyst. Summarize and synthesize information."

### Export/Import Data

- **Export**: Download your settings and chat history as JSON
- **Import**: Restore from a previous export
- **Backup**: Regular exports recommended for important conversations

## Development

### Project Structure

```
sidekick-copilot/
├── manifest.json          # Extension configuration
├── background-modular.js  # Service worker (modular)
├── panel.html/css/js      # Side panel UI
├── content.js             # Content script for page interaction
├── shared/                # Shared modules and utilities
├── shared/                # Shared utilities
│   ├── api.js            # LLM API handlers
│   ├── storage.js        # Chrome storage utilities
│   └── util.js           # Common helper functions
├── icons/                 # Extension icons
└── README.md             # This file
```

### Building from Source

1. **Clone the repository**
2. **Install dependencies** (if any are added later)
3. **Generate icons** using the provided script
4. **Load as unpacked extension**

### Contributing

1. **Fork the repository**
2. **Create a feature branch**
3. **Make your changes**
4. **Test thoroughly**
5. **Submit a pull request**

## Browser Compatibility

- **Chrome**: 114+ (side panel API support)
- **Edge**: 114+ (Chromium-based)
- **Opera**: 114+ (Chromium-based)
- **Firefox**: Not supported (different extension API)
- **Safari**: Not supported (different extension API)

## License

This project is open source. See the LICENSE file for details.

## Support

- **GitHub Issues**: Report bugs and request features
- **Documentation**: Check this README and inline code comments
- **Community**: Join discussions in the project repository

## Changelog

### v1.0.0
- Initial release
- Side panel chat interface
- OpenAI and Ollama support
- Page context reading
- Text insertion capabilities
- Settings management
- Chat history persistence

---

**Happy browsing with your AI sidekick! 🚀**
