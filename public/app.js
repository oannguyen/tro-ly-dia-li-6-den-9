const form = document.getElementById('chat-form');
const input = document.getElementById('question');
const grade = document.getElementById('grade');
const messagesEl = document.getElementById('messages');
const sendButton = document.getElementById('send');
const clearButton = document.getElementById('clear');
let history = [];

function addMessage(role, text, extraClass = '') {
  const article = document.createElement('article');
  article.className = `message ${role} ${extraClass}`;
  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = role === 'user' ? 'EM' : 'AI';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  // Render as plain text to avoid interpreting model output as HTML.
  bubble.textContent = text;
  article.append(avatar, bubble);
  messagesEl.append(article);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return article;
}

function resetChat() {
  history = [];
  messagesEl.replaceChildren();
  const article = document.createElement('article');
  article.className = 'message assistant';
  const avatar = document.createElement('div'); avatar.className = 'avatar'; avatar.textContent = 'AI';
  const bubble = document.createElement('div'); bubble.className = 'bubble';
  const strong = document.createElement('strong'); strong.textContent = 'Mình sẵn sàng hỗ trợ em!';
  const p = document.createElement('p'); p.textContent = `Em đang ôn Địa lí lớp ${grade.value}. Hãy gửi câu hỏi cụ thể nhé.`;
  bubble.append(strong,p); article.append(avatar,bubble); messagesEl.append(article);
}

async function ask(question) {
  const text = question.trim();
  if (!text || sendButton.disabled) return;
  addMessage('user', text);
  history.push({ role: 'user', content: text });
  input.value = '';
  sendButton.disabled = true;
  sendButton.textContent = '...';
  const typing = addMessage('assistant', 'Mình đang tìm trong tài liệu ôn tập và chuẩn bị câu trả lời…', 'typing');
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grade: grade.value, messages: history.slice(-10) })
    });
    const data = await response.json();
    typing.remove();
    if (!response.ok) throw new Error(data.error || 'Không gửi được câu hỏi.');
    addMessage('assistant', data.answer || 'Mình chưa có câu trả lời. Em thử hỏi lại nhé.');
    history.push({ role: 'assistant', content: data.answer || '' });
    history = history.slice(-10);
  } catch (error) {
    typing.remove();
    addMessage('assistant', error.message || 'Có lỗi xảy ra. Em thử lại sau nhé.', 'error');
    history.pop();
  } finally {
    sendButton.disabled = false;
    sendButton.textContent = 'Gửi';
    input.focus();
  }
}

form.addEventListener('submit', event => { event.preventDefault(); ask(input.value); });
clearButton.addEventListener('click', resetChat);
grade.addEventListener('change', resetChat);
input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); }
});
document.querySelectorAll('[data-question]').forEach(button => {
  button.addEventListener('click', () => ask(button.dataset.question));
});
