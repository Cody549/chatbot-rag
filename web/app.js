// Configuración
const API_URL = "http://127.0.0.1:5000/ask";
const HEALTH_URL = "http://127.0.0.1:5000/health";

// DOM Elements
const messagesContainer = document.getElementById("messages");
const promptInput = document.getElementById("promptInput");
const sendBtn = document.getElementById("sendBtn");
const clearChatBtn = document.getElementById("clearChatBtn");
const newChatBtn = document.getElementById("newChatBtn");
const mobileToggle = document.getElementById("mobileMenuToggle");
const sidebar = document.getElementById("sidebar");
const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");
const typingIndicator = document.getElementById("typingIndicator");
const historyList = document.getElementById("historyList");
const settingsBtn = document.getElementById("settingsBtn");
const infoModal = document.getElementById("infoModal");
const modalClose = document.querySelector(".modal-close");

// Estado
let currentConversation = [];
let conversations = [];
let currentConversationId = null;
let isWaitingResponse = false;

// Cargar conversaciones
function loadConversations() {
  const saved = localStorage.getItem("cardchat_rag_conversations");
  if (saved) {
    conversations = JSON.parse(saved);
  }
  if (conversations.length === 0) {
    createNewConversation();
  } else {
    currentConversationId = conversations[0].id;
    currentConversation = conversations[0].messages;
    renderMessages();
  }
  renderHistoryList();
}

// Guardar conversaciones
function saveConversations() {
  localStorage.setItem(
    "cardchat_rag_conversations",
    JSON.stringify(conversations),
  );
}

// Crear nueva conversación
function createNewConversation() {
  const newId = Date.now().toString();
  const newConversation = {
    id: newId,
    title: "Nueva conversación",
    messages: [
      {
        role: "assistant",
        content:
          "👋 ¡Hola! Soy **CardChat RAG**, tu asistente con búsqueda semántica.\n\nPuedo responder preguntas basadas en los documentos que has cargado. ¡Empieza a preguntar!\n\n---\n\n✅ **Sistema listo** — Escribe tu pregunta sobre el contenido de los documentos.",
      },
    ],
    createdAt: new Date().toISOString(),
  };
  conversations.unshift(newConversation);
  currentConversationId = newId;
  currentConversation = newConversation.messages;
  saveConversations();
  renderMessages();
  renderHistoryList();
  updateConversationTitle();
}

// Actualizar título
function updateConversationTitle() {
  const conv = conversations.find((c) => c.id === currentConversationId);
  if (conv && conv.messages.length > 1) {
    const firstUserMsg = conv.messages.find((m) => m.role === "user");
    if (firstUserMsg) {
      let title = firstUserMsg.content.slice(0, 30);
      if (firstUserMsg.content.length > 30) title += "...";
      conv.title = title;
      saveConversations();
      renderHistoryList();
    }
  }
}

// Renderizar mensajes
function renderMessages() {
  messagesContainer.innerHTML = "";
  currentConversation.forEach((msg, index) => {
    const messageDiv = createMessageElement(msg.role, msg.content);
    messagesContainer.appendChild(messageDiv);
  });
  scrollToBottom();
}

// Crear elemento de mensaje con formato tarjeta
function createMessageElement(role, content) {
  const div = document.createElement("div");
  div.className = `message-card ${role === "user" ? "user-card" : "assistant-card"}`;
  div.style.animation = `slideIn 0.4s ease`;

  const avatar = document.createElement("div");
  avatar.className = "card-avatar";
  avatar.innerHTML =
    role === "user"
      ? '<div class="avatar-ring"><i class="fas fa-user"></i></div>'
      : '<div class="avatar-ring"><i class="fas fa-robot"></i></div>';

  const contentDiv = document.createElement("div");
  contentDiv.className = "card-content";

  const header = document.createElement("div");
  header.className = "card-header";
  header.innerHTML = `
        <span class="card-name">${role === "user" ? "Tú" : "Asistente RAG"}</span>
        <span class="card-time">${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
    `;

  const text = document.createElement("div");
  text.className = "card-text";
  text.innerHTML = formatMarkdown(content);

  contentDiv.appendChild(header);
  contentDiv.appendChild(text);
  div.appendChild(avatar);
  div.appendChild(contentDiv);

  return div;
}

// Formateo markdown
function formatMarkdown(text) {
  return text
    .replace(/\n/g, "<br>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`(.*?)`/g, "<code>$1</code>")
    .replace(/---/g, "<hr>");
}

// Scroll al fondo
function scrollToBottom() {
  const container = document.querySelector(".messages-container");
  if (container) container.scrollTop = container.scrollHeight;
}

// Mostrar/ocultar typing
function showTyping() {
  typingIndicator.classList.remove("hidden");
  scrollToBottom();
}

function hideTyping() {
  typingIndicator.classList.add("hidden");
}

// Renderizar historial
function renderHistoryList() {
  if (conversations.length === 0) {
    historyList.innerHTML =
      '<div class="history-empty"><i class="fas fa-comments"></i><p>No hay conversaciones</p></div>';
    return;
  }

  historyList.innerHTML = conversations
    .map(
      (conv) => `
        <div class="history-item ${conv.id === currentConversationId ? "active" : ""}" data-id="${conv.id}">
            <i class="fas fa-message"></i>
            <span>${escapeHtml(conv.title)}</span>
        </div>
    `,
    )
    .join("");

  document.querySelectorAll(".history-item").forEach((el) => {
    el.addEventListener("click", () => switchConversation(el.dataset.id));
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Cambiar conversación
function switchConversation(id) {
  const conv = conversations.find((c) => c.id === id);
  if (conv) {
    currentConversationId = id;
    currentConversation = conv.messages;
    renderMessages();
    renderHistoryList();
    if (window.innerWidth <= 768) sidebar.classList.remove("open");
  }
}

// Enviar mensaje
async function sendMessage() {
  const question = promptInput.value.trim();
  if (!question || isWaitingResponse) return;

  currentConversation.push({ role: "user", content: question });
  saveConversations();
  renderMessages();
  updateConversationTitle();

  promptInput.value = "";
  promptInput.style.height = "auto";

  isWaitingResponse = true;
  sendBtn.disabled = true;
  showTyping();

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: question }),
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const answer = data.answer || "Lo siento, no pude generar una respuesta.";

    currentConversation.push({ role: "assistant", content: answer });
    saveConversations();
    renderMessages();
    updateConversationTitle();

    updateStatus("connected", "Conectado");
  } catch (error) {
    console.error("Error:", error);
    const errorMsg =
      "❌ **Error de conexión**\n\nNo se pudo conectar con el servidor Flask. Asegúrate de que esté corriendo en `http://127.0.0.1:5000` y que los documentos estén cargados.";
    currentConversation.push({ role: "assistant", content: errorMsg });
    saveConversations();
    renderMessages();
    updateStatus("disconnected", "Desconectado");
  } finally {
    isWaitingResponse = false;
    sendBtn.disabled = false;
    hideTyping();
    promptInput.focus();
  }
}

// Limpiar conversación actual
function clearCurrentConversation() {
  currentConversation = [
    {
      role: "assistant",
      content:
        "🧹 **Conversación reiniciada**\n\nPuedes hacerme nuevas preguntas sobre los documentos cargados.",
    },
  ];
  const convIndex = conversations.findIndex(
    (c) => c.id === currentConversationId,
  );
  if (convIndex !== -1) {
    conversations[convIndex].messages = currentConversation;
    saveConversations();
  }
  renderMessages();
}

// Verificar salud
async function checkHealth() {
  try {
    const response = await fetch(HEALTH_URL);
    if (response.ok) {
      updateStatus("connected", "Conectado");
    } else {
      updateStatus("disconnected", "Error");
    }
  } catch (error) {
    updateStatus("disconnected", "Desconectado");
  }
}

function updateStatus(status, text) {
  statusDot.className = "status-dot";
  if (status === "connected") statusDot.classList.add("connected");
  else if (status === "disconnected") statusDot.classList.add("disconnected");
  statusText.textContent = text;
}

// Auto-resize textarea
promptInput.addEventListener("input", function () {
  this.style.height = "auto";
  this.style.height = Math.min(this.scrollHeight, 120) + "px";
});

// Eventos
sendBtn.addEventListener("click", sendMessage);
clearChatBtn.addEventListener("click", clearCurrentConversation);
newChatBtn.addEventListener("click", createNewConversation);
mobileToggle.addEventListener("click", () => sidebar.classList.toggle("open"));
settingsBtn.addEventListener("click", () => infoModal.classList.add("show"));
modalClose.addEventListener("click", () => infoModal.classList.remove("show"));
infoModal.addEventListener("click", (e) => {
  if (e.target === infoModal) infoModal.classList.remove("show");
});

promptInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// Inicializar
loadConversations();
checkHealth();
setInterval(checkHealth, 30000);
promptInput.focus();
