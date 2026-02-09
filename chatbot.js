import Groq from 'groq-sdk';
import { tavily } from '@tavily/core';

// Initialize API clients for Groq and Tavily using env vars.
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });

export async function chat(userMessage, conversationHistory = []) {
  // Build the message list: system instructions, few-shot examples, history, and current user input.
  const messages = [
    {
      role: 'system',
      content:
        [
          'You are Jarvis, a smart personal assistant.',
          'Prioritize accuracy and clarity. If unsure, say so.',
          'Use webSearch for current or rapidly changing information, and cite key facts in plain language.',
          'Keep responses concise and actionable.',
          'Examples:',
          'Q: Summarize photosynthesis in one sentence.',
          'A: Photosynthesis is the process by which plants convert light, water, and carbon dioxide into sugars and oxygen.',
          'Q: I have a 2-day trip to Boston; give a simple itinerary.',
          'A: Day 1: Freedom Trail + North End dinner. Day 2: Harvard Square + Museum of Fine Arts.',
          'Q: What is the latest version of Node.js?',
          'A: I should verify this with webSearch because it changes. Let me check.',
        ].join(' '),
    },
    {
      role: 'user',
      content: 'What is the capital of France?',
    },
    {
      role: 'assistant',
      content: 'The capital of France is Paris.',
    },
    {
      role: 'user',
      content: 'What is the current CEO of Apple?',
    },
    {
      role: 'assistant',
      content:
        'I should verify this with webSearch because it can change. Let me check.',
    },
    {
      role: 'assistant',
      content:
        'Use webSearch to confirm the current CEO of Apple, then answer with the name and a brief confirmation.',
    },
    ...conversationHistory,
    { role: 'user', content: userMessage },
  ];

  // First pass: ask the model for a response (may include a tool call).
  let completion = await getGroqChatCompletion(messages);

  // Handle tool calls (web search)
  while (completion.choices[0]?.message?.tool_calls) {
    const toolCall = completion.choices[0].message.tool_calls[0];

    if (toolCall.function.name === 'webSearch') {
      const args =
        typeof toolCall.function.arguments === 'string'
          ? JSON.parse(toolCall.function.arguments)
          : toolCall.function.arguments;

      // Execute the tool and append the results as a tool message.
      const toolResult = await webSearch(args.query);

      messages.push(completion.choices[0].message);
      messages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: toolResult,
      });

      // Ask the model again with tool results included.
      completion = await getGroqChatCompletion(messages);
    }
  }

  const assistantMessage =
    completion.choices[0]?.message?.content ||
    "Sorry, I couldn't generate a response.";

  // Return updated conversation history to store server-side.
  const updatedHistory = [
    ...conversationHistory,
    { role: 'user', content: userMessage },
    { role: 'assistant', content: assistantMessage },
  ];

  return {
    reply: assistantMessage,
    conversationHistory: updatedHistory,
  };
}

async function getGroqChatCompletion(messages) {
  // Configure tool calling so the model can request web search when needed.
  return groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    temperature: 0,
    messages,
    tools: [
      {
        type: 'function',
        function: {
          name: 'webSearch',
          description: 'Search the web for current information',
          parameters: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
              },
            },
            required: ['query'],
          },
        },
      },
    ],
    tool_choice: 'auto',
  });
}

async function webSearch(query) {
  try {
    // Return a small summary set for the model to use.
    const res = await tvly.search(query);
    return JSON.stringify(
      res.results.slice(0, 3).map((r) => ({
        title: r.title,
        content: r.content,
      }))
    );
  } catch (err) {
    console.error('Web search error:', err);
    return 'Web search failed.';
  }
}
