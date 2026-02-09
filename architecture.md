# Architecture

This project is a simple client-server chatbot composed of a static frontend, an Express API, and an LLM orchestration layer that can call a web search tool.

**High-Level Flow**
1. The user types a prompt in the browser UI.
2. The frontend `frontend/script.js` sends a `POST /chat` request with the user message and `conversationHistory`.
3. The Express server in `server.js` validates the request and calls `chat()` in `chatbot.js`.
4. The LLM (Groq) generates a response. If it requests the `webSearch` tool, the server executes Tavily search and feeds results back into the LLM.
5. The server stores updated `conversationHistory` in memory via `node-cache`.
6. The server returns the assistant reply and `conversationId` to the frontend.
7. The frontend renders the assistant reply and stores the `conversationId` in `localStorage`.

**Components**
- **Frontend (Static UI)**
  - File: `frontend/index.html`
  - Logic: `frontend/script.js`
  - Responsibilities:
    - Capture user input and render chat bubbles.
    - Store and send `conversationId` for the current browser session.
    - Call `http://localhost:3001/chat` with JSON body `{ message, conversationId }`.
    - Display loading state and basic error message when the server is unreachable.

- **Backend (Express API)**
  - File: `server.js`
  - Responsibilities:
    - Provide `POST /chat` endpoint.
    - Validate that `message` is provided; return 400 if missing.
    - Retrieve and store `conversationHistory` in `node-cache`.
    - Enforce a max history size (last 20 messages) and a TTL (2 hours).
    - Call the LLM orchestration function `chat()`.
    - Return `{ reply, conversationHistory, conversationId }` on success; 500 on errors.
    - Enable CORS for local frontend access.

- **LLM Orchestration**
  - File: `chatbot.js`
  - Responsibilities:
    - Build a `messages` array with:
      - A system prompt and few-shot examples.
      - The prior `conversationHistory`.
      - The current user message.
    - Call Groq chat completions using model `llama-3.3-70b-versatile` with `tool_choice: 'auto'`.
    - If the model requests `webSearch`, execute Tavily search and append tool results.
    - Continue until no tool calls remain, then return the final assistant message.
    - Update `conversationHistory` with the latest user and assistant messages.

- **Web Search Tool**
  - Provider: Tavily (`@tavily/core`)
  - Function: `webSearch(query)`
  - Behavior:
    - Executes Tavily search and returns a JSON string with the top 3 results.
    - Each result includes `title` and `content`.
    - On failure, returns a simple error string.

**Data Flow and Contracts**
- **Request (Frontend to Backend)**
  - URL: `POST http://localhost:3001/chat`
  - Body:
    - `message`: string (required)
    - `conversationId`: string (optional)

- **Response (Backend to Frontend)**
  - Body:
    - `reply`: string
    - `conversationHistory`: updated array of `{ role, content }`
    - `conversationId`: string

- **Conversation History**
  - Stored in memory on the server using `node-cache`.
  - The client sends a `conversationId`; the server retrieves history by this key.
  - Not persisted to disk and cleared when the server restarts.

**Tool-Calling Sequence**
1. LLM produces a tool call: `webSearch({ query })`.
2. Server executes Tavily search and appends a `tool` message with results.
3. LLM is called again with the augmented message list.
4. Final answer is returned when no tool calls remain.

**Runtime Requirements**
- Node.js 18+ recommended.
- Environment variables:
  - `GROQ_API_KEY`
  - `TAVILY_API_KEY`
  - In-memory cache: `node-cache`

**Limitations and Notes**
- No authentication or rate limiting.
- No persistence layer or database.
- CORS is enabled globally for ease of local development.
- Only the first tool call in a response is handled; if the model returns multiple tool calls at once, only the first is processed.
