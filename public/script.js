const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const sendButton = form.querySelector('button');

// This array will store the entire conversation history to provide context to the AI.
const chatHistory = [];

/**
 * Appends a new message to the chat box UI.
 * @param {string} sender - The sender of the message, used for styling ('user' or 'bot').
 * @param {string} text - The content of the message.
 * @returns {HTMLElement} The newly created message element, to allow for later updates.
 */
function appendMessage(sender, text) {
  const msgDiv = document.createElement('div');
  msgDiv.classList.add('message', sender);
  msgDiv.textContent = text;
  chatBox.appendChild(msgDiv);
  // Automatically scroll to the newest message.
  chatBox.scrollTop = chatBox.scrollHeight;
  return msgDiv;
}

// Attach the main chat logic to the form's submit event.
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) {
    return; // Don't send empty messages.
  }

  // 1. Display the user's message immediately and add it to the history.
  appendMessage('user', userMessage);
  // The Gemini API expects roles of 'user' and 'model'.
  chatHistory.push({ role: 'user', content: userMessage });
  input.value = ''; // Clear the input field.

  // 2. Disable the form and show a "Thinking..." placeholder to indicate the bot is working.
  input.disabled = true;
  sendButton.disabled = true;
  // Create the bot message element with the "thinking" animation
  const botMessageElement = appendMessage('bot', 'Thinking');
  botMessageElement.classList.add('thinking');
  // Create and append the animated dots using a loop for cleaner code
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('span');
    dot.textContent = '.';
    botMessageElement.appendChild(dot);
  }

  try {
    // 3. Send the entire chat history to the backend API.
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages: chatHistory }),
    });

    if (!response.ok) {
      // Try to get a specific error message from the server, or use a default.
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || 'Failed to get response from server.');
    }

    const data = await response.json();
    const aiResponse = data.result;

    if (!aiResponse) {
      throw new Error('Sorry, no response received.');
    }

    // 4. Replace the "Thinking..." placeholder with the actual response from the AI.
    botMessageElement.classList.remove('thinking');
    // Parse the Markdown response from the AI and sanitize it to prevent XSS attacks.
    // This allows for rich formatting like lists, code blocks, etc.
    botMessageElement.innerHTML = DOMPurify.sanitize(marked.parse(aiResponse));
    // Add the AI's response to the history for future context.
    chatHistory.push({ role: 'model', content: aiResponse });

  } catch (error) {
    console.error('Error fetching AI response:', error);
    botMessageElement.classList.remove('thinking');
    // 5. If an error occurs, update the placeholder to show the error message.
    botMessageElement.textContent = error.message;
    // Optional: Add a specific class to style error messages differently.
    // botMessageElement.classList.add('error');
  } finally {
    // 6. Re-enable the form controls so the user can send another message.
    input.disabled = false;
    sendButton.disabled = false;
    input.focus();
  }
});
