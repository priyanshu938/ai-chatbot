const input = document.getElementById('input');
const chatContainer = document.getElementById('chat-container');
const messages = document.getElementById('messages');
const askBtn = document.getElementById('ask');

// Persist conversation id across page reloads.
const CONVERSATION_ID_KEY = 'conversationId';
let conversationId = localStorage.getItem(CONVERSATION_ID_KEY) || '';
// Read server URL from a global if provided, otherwise default to localhost.
const SERVER_URL = window.SERVER_URL || 'http://localhost:3001';

input?.addEventListener('keydown', handleEnter);
askBtn?.addEventListener('click', handleAsk);

// Render a chat bubble for a given role.
function appendMessage(text, role) {
  const msg = document.createElement('div');
  const isUser = role === 'user';
  msg.className = isUser
    ? 'my-4 bg-blue-600 p-3 rounded-xl ml-auto max-w-fit'
    : 'my-4 bg-neutral-700 p-3 rounded-xl mr-auto max-w-fit';
  msg.textContent = text;
  messages?.appendChild(msg);
  chatContainer?.scrollTo({ top: chatContainer.scrollHeight, behavior: 'smooth' });
}

// Toggle input/button loading state.
function setLoading(isLoading) {
  if (askBtn) {
    askBtn.disabled = isLoading;
    askBtn.classList.toggle('opacity-60', isLoading);
    askBtn.textContent = isLoading ? 'Thinking...' : 'Ask';
  }
  if (input) {
    input.disabled = isLoading;
  }
}

// Add/remove a temporary loading message for the assistant.
function appendLoading() {
  const holder = document.createElement('div');
  holder.id = 'assistant-loading';
  holder.className = 'my-4 bg-neutral-700 p-3 rounded-xl mr-auto max-w-fit animate-pulse';
  holder.textContent = 'Thinking...';
  messages?.appendChild(holder);
  return holder;
}

function removeLoading() {
  const holder = document.getElementById('assistant-loading');
  holder?.remove();
}

// Send the user's message to the server and render the response.
async function sendMessage(text) {
  appendMessage(text, 'user');
  input.value = '';
  setLoading(true);
  appendLoading();

  try {
    const res = await fetch(`${SERVER_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        conversationId,
      }),
    });

    if (!res.ok) {
      throw new Error(`Request failed: ${res.status}`);
    }

    const data = await res.json();
    removeLoading();
    appendMessage(data.reply || 'No response received.', 'assistant');
    // Save the conversation id the server returns (or keep the existing one).
    if (data.conversationId && data.conversationId !== conversationId) {
      conversationId = data.conversationId;
      localStorage.setItem(CONVERSATION_ID_KEY, conversationId);
    }
  } catch (err) {
    removeLoading();
    appendMessage('Error: Unable to reach server.', 'assistant');
    console.error(err);
  } finally {
    setLoading(false);
  }
}

// Click handler for the Ask button.
function handleAsk() {
  const text = input?.value.trim();

  if (!text) {
    return;
  }

  sendMessage(text);
}

// Submit on Enter without shift; allow multiline with Shift+Enter.
function handleEnter(event) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    const text = input?.value.trim();

    if (!text) {
      return;
    }

    sendMessage(text);
  }
}
