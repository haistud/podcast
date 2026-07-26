// Global state
let currentRole = 'viewer';
let authMode = 'login';
let socket = null;
let localStream = null;
const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  initializeSocket();
  renderNavbar();
  renderContent();
});

function initializeSocket() {
  socket = io();
  socket.on('connect', () => console.log('Connected to server'));
  socket.on('chat-message', (msg) => handleChatMessage(msg));
  socket.on('stream-start', (data) => handleStreamStart(data));
  socket.on('stream-end', () => handleStreamEnd());
}

function renderNavbar() {
  const navbar = document.querySelector('.navbar');
  navbar.innerHTML = `
    <div class="nav-logo lg:hidden">Superstar Hub</div>
    <div class="hidden lg:block text-sm text-gray-400 font-medium">Welcome to the Stage</div>
    <div class="nav-actions flex items-center gap-4">
      <button class="btn btn-primary btn-small" onclick="openAuthModal('login')">Log In</button>
      <button class="btn btn-success btn-small" onclick="openAuthModal('signup')">Sign Up</button>
    </div>
  `;
}

function renderContent() {
  const mainContent = document.getElementById('mainContent');
  const roleSelector = `
    <header class="page-header">
      <h1 class="page-title">Your Stage. Your Voice. Amplified.</h1>
      <div class="flex justify-center mt-6">
        <div class="relative bg-[#1a1a3e]/80 backdrop-blur-md p-1.5 rounded-2xl flex items-center gap-2 border border-white/10 shadow-xl">
          <button class="role-btn viewer active relative z-10 px-6 py-2.5 rounded-xl font-medium text-sm text-white" onclick="switchToRole('viewer')">Viewer</button>
          <button class="role-btn broadcaster relative z-10 px-6 py-2.5 rounded-xl font-medium text-sm text-gray-400" onclick="switchToRole('broadcaster')">Broadcaster</button>
          <button class="role-btn admin relative z-10 px-6 py-2.5 rounded-xl font-medium text-sm text-gray-400" onclick="switchToRole('admin')">Admin</button>
        </div>
      </div>
    </header>
    <div id="viewer-content" class="main-content active">
      <div id="no-stream-message" class="text-center py-16">
        <h2 class="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-[#fbbf24] via-[#ec4899] to-[#a855f7] mb-4">Superstar Broadcast Hub</h2>
        <p class="text-lg text-gray-400 max-w-lg mx-auto">The stage is currently being prepared. Check back shortly for the next live performance!</p>
      </div>
      <div id="stream-view" class="hidden">
        <div class="broadcast-grid">
          <div class="broadcast-main-col">
            <div class="video-player rounded-xl overflow-hidden">
              <video id="remoteVideo" autoplay playsinline style="width:100%; height:100%; object-fit: cover;"></video>
            </div>
            <div class="chat-container">
              <div class="chat-header">Live Chat</div>
              <div class="chat-messages" id="viewer-chat-messages"></div>
              <div class="chat-input">
                <input type="text" id="viewer-chat-input" placeholder="Say something...">
                <button class="btn btn-success" onclick="sendChatMessage('viewer')">Send</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div id="broadcaster-content" class="main-content hidden">
      <h2 style="text-align: center; font-size: 1.8em; margin-bottom: 25px; color: var(--success-color); font-weight:600;">Broadcaster Dashboard</h2>
      <div class="broadcast-grid">
        <div class="broadcast-main-col">
          <div class="streaming-panel">
            <h3 style="font-size:1.5em; margin-bottom:20px;">Stream Controls</h3>
            <div style="display:flex; gap:20px; flex-wrap:wrap;">
              <button class="btn btn-success" onclick="startStream()">🚀 Start Stream</button>
              <button class="btn btn-danger" onclick="stopStream()">🛑 Stop Stream</button>
              <button class="btn btn-primary" onclick="toggleRecording()">⏺️ Start Recording</button>
            </div>
          </div>
          <div class="video-player rounded-xl overflow-hidden">
            <video id="localVideo" autoplay muted playsinline style="width:100%; height:100%; object-fit: cover;"></video>
          </div>
          <div class="chat-container">
            <div class="chat-header">Live Chat</div>
            <div class="chat-messages" id="broadcaster-chat-messages"></div>
            <div class="chat-input">
              <input type="text" id="broadcaster-chat-input" placeholder="Chat with your viewers...">
              <button class="btn btn-success" onclick="sendChatMessage('broadcaster')">Send</button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div id="admin-content" class="main-content hidden">
      <h2 style="text-align: center; font-size: 1.8em; margin-bottom: 25px;">Admin Dashboard</h2>
      <div class="stats-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(250px, 1fr)); gap:20px;">
        <div class="stat-card card">
          <div class="stat-title">Active Streams</div>
          <div class="stat-value" id="stat-streams">0</div>
        </div>
        <div class="stat-card card">
          <div class="stat-title">Total Users</div>
          <div class="stat-value" id="stat-users">0</div>
        </div>
        <div class="stat-card card">
          <div class="stat-title">Concurrent Viewers</div>
          <div class="stat-value" id="stat-viewers">0</div>
        </div>
      </div>
    </div>
  `;
  mainContent.innerHTML = roleSelector;
}

function switchToRole(role) {
  currentRole = role;
  const contents = document.querySelectorAll('.main-content');
  contents.forEach(c => c.classList.add('hidden'));
  
  switch(role) {
    case 'viewer':
      document.getElementById('viewer-content').classList.remove('hidden');
      break;
    case 'broadcaster':
      document.getElementById('broadcaster-content').classList.remove('hidden');
      break;
    case 'admin':
      document.getElementById('admin-content').classList.remove('hidden');
      break;
  }
}

function sendChatMessage(role) {
  const inputId = role === 'viewer' ? 'viewer-chat-input' : 'broadcaster-chat-input';
  const messagesId = role === 'viewer' ? 'viewer-chat-messages' : 'broadcaster-chat-messages';
  const input = document.getElementById(inputId);
  const messages = document.getElementById(messagesId);
  
  if (input.value.trim()) {
    socket.emit('chat-message', { text: input.value, role });
    const msgEl = document.createElement('div');
    msgEl.className = 'chat-message';
    msgEl.textContent = input.value;
    messages.appendChild(msgEl);
    messages.scrollTop = messages.scrollHeight;
    input.value = '';
  }
}

function handleChatMessage(msg) {
  const messagesId = currentRole === 'viewer' ? 'viewer-chat-messages' : 'broadcaster-chat-messages';
  const messages = document.getElementById(messagesId);
  const msgEl = document.createElement('div');
  msgEl.className = 'chat-message';
  msgEl.textContent = msg.text;
  messages.appendChild(msgEl);
  messages.scrollTop = messages.scrollHeight;
}

function startStream() {
  navigator.mediaDevices.getUserMedia({ video: true, audio: true })
    .then(stream => {
      localStream = stream;
      document.getElementById('localVideo').srcObject = stream;
      document.getElementById('no-stream-message').classList.add('hidden');
      document.getElementById('stream-view').classList.remove('hidden');
      socket.emit('stream-start', { broadcaster: 'current-user' });
    })
    .catch(err => console.error('Error accessing media:', err));
}

function stopStream() {
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    socket.emit('stream-end');
    document.getElementById('no-stream-message').classList.remove('hidden');
    document.getElementById('stream-view').classList.add('hidden');
  }
}

function toggleRecording() {
  console.log('Recording toggled');
}

function handleStreamStart(data) {
  document.getElementById('stream-view').classList.remove('hidden');
  document.getElementById('no-stream-message').classList.add('hidden');
}

function handleStreamEnd() {
  document.getElementById('stream-view').classList.add('hidden');
  document.getElementById('no-stream-message').classList.remove('hidden');
}

function openAuthModal(mode) {
  authMode = mode;
  const authOverlay = document.getElementById('authOverlay');
  authOverlay.innerHTML = `
    <div class="auth-modal">
      <h3 style="font-size: 1.8em; font-weight: 700; margin-bottom: 1rem;">${mode === 'login' ? 'Welcome Back' : 'Create Account'}</h3>
      <form onsubmit="handleAuthSubmit(event, '${mode}')">
        ${mode === 'signup' ? '<input type="text" id="auth-name" placeholder="Full Name" required class="input-field mb-4">' : ''}
        <input type="email" id="auth-email" placeholder="Email" required class="input-field mb-4">
        <input type="password" id="auth-password" placeholder="Password" required class="input-field mb-4">
        <button type="submit" class="btn btn-primary" style="width:100%;">Submit</button>
      </form>
    </div>
  `;
  authOverlay.classList.add('active');
}

function handleAuthSubmit(e, mode) {
  e.preventDefault();
  const endpoint = mode === 'login' ? '/login' : '/register';
  const payload = {
    username: document.getElementById('auth-email').value,
    email: document.getElementById('auth-email').value,
    password: document.getElementById('auth-password').value
  };
  
  if (mode === 'signup') {
    payload.role = 'viewer';
  }
  
  fetch(`${API_BASE}/auth${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  .then(r => r.json())
  .then(data => {
    localStorage.setItem('token', data.access_token);
    document.getElementById('authOverlay').classList.remove('active');
    console.log('Auth successful:', data);
  })
  .catch(err => console.error('Auth error:', err));
}
