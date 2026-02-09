import express from 'express';
import cors from 'cors';
import { randomUUID } from 'crypto';
import NodeCache from 'node-cache';
import { chat } from './chatbot.js';

const app = express();
const port = 3001;
// In-memory cache for conversation history with a 24-hour TTL.
const cache = new NodeCache({ stdTTL: 60 * 60 * 24 });
// Keep only the most recent N messages per conversation.
const MAX_HISTORY_MESSAGES = 100;

app.use(express.json());
app.use(cors());

app.post('/chat', async (req, res) => {
  const { message, conversationId } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    // Create or reuse a conversation id and load prior history from cache.
    const id = conversationId || randomUUID();
    const history = cache.get(id) || [];
    // Call the LLM orchestrator with the prior history.
    const result = await chat(message, history);
    const trimmedHistory =
      result.conversationHistory.length > MAX_HISTORY_MESSAGES
        ? result.conversationHistory.slice(-MAX_HISTORY_MESSAGES)
        : result.conversationHistory;

    // Persist trimmed history back to cache for next turn.
    cache.set(id, trimmedHistory);

    res.json({
      reply: result.reply,
      conversationHistory: trimmedHistory,
      conversationId: id,
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.listen(port, () => {
  console.log(`🚀 Server running on ${process.env.SERVER_URL}`);
});
