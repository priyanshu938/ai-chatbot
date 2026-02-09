# AI Chatbot (Groq + Tavily)

Minimal chat UI with an Express API that calls Groq for LLM responses and Tavily for web search when needed.

**What’s Inside**
- `frontend/index.html`: Tailwind CDN UI shell and input area.
- `frontend/script.js`: Frontend chat logic, fetches `POST /chat`, renders messages, stores `conversationId`.
- `server.js`: Express API with `/chat` endpoint and CORS enabled.
- `chatbot.js`: LLM orchestration, system prompt with few-shot examples, tool calling for `webSearch`.
- `architecture.md`: Detailed architecture, components, and data flow.

**Requirements**
- Node.js 18+ (recommended)
- `GROQ_API_KEY` environment variable
- `TAVILY_API_KEY` environment variable
- `node-cache` for server-side conversation history

**Setup**
1. Install dependencies.
```
npm install
```
2. Create environment variables.
```
export GROQ_API_KEY="your_groq_key"
export TAVILY_API_KEY="your_tavily_key"
```
3. Start the server.
```
node server.js
```
4. Open the UI.
Open `frontend/index.html` in a browser.

**API**
- `POST /chat` on `http://localhost:3001`
- Request body:
```
{
  "message": "Hello!",
  "conversationId": "optional-client-id"
}
```
- Response body:
```
{
  "reply": "Assistant response text",
  "conversationHistory": [ ...updatedMessages ],
  "conversationId": "server-issued-id"
}
```

**Notes**
- The frontend sends requests directly to `http://localhost:3001/chat` and expects the server to be running.
- `conversationHistory` is stored server-side in memory using `node-cache`; the client only needs to send `conversationId`.
- CORS is enabled in `server.js` to allow local frontend access.
