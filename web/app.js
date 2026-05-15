// Configuración
const API_URL = "http://127.0.0.1:5000/ask";
const HEALTH_URL = "http://127.0.0.1:5000/health";
const UPLOAD_URL = "http://127.0.0.1:5000/upload";
const RELOAD_URL = "http://127.0.0.1:5000/reload";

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
const docCountSpan = document.getElementById("docCount");

// Elementos de carga de documentos
const fileInput = document.getElementById("fileUpload");
const uploadStatus = document.getElementById("uploadStatus");
const fileList = document.getElementById("fileList");
const reloadDocsBtn = document.getElementById("reloadDocsBtn");

// Estado
let currentConversation = [];
let conversations = [];
let currentConversationId = null;
let isWaitingResponse = false;

// Variables para confirmación de eliminación
let pendingDeleteId = null;
let confirmToast = null;

// ============================================
// FUNCIONES DE CARGA DE DOCUMENTOS
// ============================================

// Configurar botón de subida
document.querySelector(".upload-btn")?.addEventListener("click", () => {
  fileInput.click();
});

// Subir archivos
if (fileInput) {
  fileInput.addEventListener("change", async (e) => {
    const files = e.target.files;
    if (files.length === 0) return;

    uploadStatus.textContent = `📤 Subiendo ${files.length} archivo(s)...`;
    uploadStatus.style.color = "#f59e0b";

    const formData = new FormData();
    for (let file of files) {
      formData.append("files", file);
    }

    try {
      const response = await fetch(UPLOAD_URL, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        uploadStatus.textContent = `✅ ${data.message}`;
        uploadStatus.style.color = "#10b981";
        updateFileList();
        showNotification("Documentos cargados correctamente", "success");
        setTimeout(() => {
          uploadStatus.textContent = "";
        }, 3000);
      } else {
        uploadStatus.textContent = `❌ ${data.error}`;
        uploadStatus.style.color = "#ef4444";
      }
    } catch (error) {
      uploadStatus.textContent = `❌ Error de conexión`;
      uploadStatus.style.color = "#ef4444";
    }

    fileInput.value = "";
  });
}

// Recargar documentos
if (reloadDocsBtn) {
  reloadDocsBtn.addEventListener("click", async () => {
    uploadStatus.textContent = "🔄 Recargando documentos...";
    uploadStatus.style.color = "#f59e0b";

    try {
      const response = await fetch(RELOAD_URL, { method: "POST" });
      const data = await response.json();

      if (data.success) {
        uploadStatus.textContent = "✅ Documentos recargados";
        uploadStatus.style.color = "#10b981";
        updateFileList();
        setTimeout(() => {
          uploadStatus.textContent = "";
        }, 3000);
      } else {
        uploadStatus.textContent = "❌ Error al recargar";
        uploadStatus.style.color = "#ef4444";
      }
    } catch (error) {
      uploadStatus.textContent = "❌ Error de conexión";
      uploadStatus.style.color = "#ef4444";
    }
  });
}

// Actualizar lista de archivos
async function updateFileList() {
  try {
    const response = await fetch("http://127.0.0.1:5000/files");
    if (response.ok) {
      const data = await response.json();
      if (fileList) {
        if (data.files && data.files.length > 0) {
          fileList.innerHTML = data.files
            .map(
              (file) => `
                        <div class="file-item">
                            <i class="fas fa-file-alt"></i>
                            <span>${escapeHtml(file)}</span>
                        </div>
                    `,
            )
            .join("");
          if (docCountSpan) {
            docCountSpan.textContent = `${data.files.length} documentos`;
          }
        } else {
          fileList.innerHTML =
            '<div class="file-item"><i class="fas fa-info-circle"></i><span>Sin documentos</span></div>';
          if (docCountSpan) {
            docCountSpan.textContent = "0 documentos";
          }
        }
      }
    }
  } catch (error) {
    console.error("Error al obtener lista de archivos:", error);
  }
}

// ============================================
// FUNCIONES DEL CHAT
// ============================================

// Cargar conversaciones desde localStorage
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

// Guardar conversaciones en localStorage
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
          "👋 ¡Hola! Soy **CardChat RAG**, tu asistente con búsqueda semántica.\n\n📄 **Sube tus documentos** (PDF, TXT, DOCX) usando el botón en el menú lateral.\n\nLuego podré responder preguntas basadas en su contenido. ¡Empieza a subir archivos!",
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

// Actualizar título de conversación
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

// Eliminar conversación
function deleteConversation(convId) {
  const convToDelete = conversations.find((c) => c.id === convId);
  if (!convToDelete) return;

  conversations = conversations.filter((c) => c.id !== convId);

  if (conversations.length === 0) {
    createNewConversation();
  } else {
    if (currentConversationId === convId) {
      currentConversationId = conversations[0].id;
      currentConversation = conversations[0].messages;
      renderMessages();
    }
  }

  saveConversations();
  renderHistoryList();
  showNotification("🗑️ Conversación eliminada", "success");
}

// Mostrar confirmación antes de eliminar
function showDeleteConfirm(convId, convTitle) {
  if (confirmToast) {
    confirmToast.remove();
  }

  confirmToast = document.createElement("div");
  confirmToast.className = "confirm-toast";
  confirmToast.innerHTML = `
        <p>¿Eliminar "<strong>${escapeHtml(convTitle)}</strong>"?</p>
        <button class="confirm-yes">Eliminar</button>
        <button class="confirm-no">Cancelar</button>
    `;
  document.body.appendChild(confirmToast);

  confirmToast.querySelector(".confirm-yes").onclick = () => {
    deleteConversation(convId);
    confirmToast.remove();
    confirmToast = null;
    pendingDeleteId = null;
  };

  confirmToast.querySelector(".confirm-no").onclick = () => {
    confirmToast.remove();
    confirmToast = null;
    pendingDeleteId = null;
  };

  setTimeout(() => {
    if (confirmToast) {
      confirmToast.remove();
      confirmToast = null;
    }
  }, 5000);
}

// Mostrar notificación simple
function showNotification(message, type = "info") {
  const notification = document.createElement("div");
  notification.className = `confirm-toast`;
  notification.style.background =
    type === "success" ? "rgba(16, 185, 129, 0.9)" : "rgba(0, 0, 0, 0.9)";
  notification.innerHTML = `<p>${message}</p>`;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.remove();
  }, 2000);
}

// Renderizar mensajes
function renderMessages() {
  if (!messagesContainer) return;
  messagesContainer.innerHTML = "";
  if (!currentConversation) return;

  currentConversation.forEach((msg) => {
    const messageDiv = createMessageElement(msg.role, msg.content);
    messagesContainer.appendChild(messageDiv);
  });
  scrollToBottom();
}

// Crear elemento de mensaje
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
  if (typingIndicator) typingIndicator.classList.remove("hidden");
  scrollToBottom();
}

function hideTyping() {
  if (typingIndicator) typingIndicator.classList.add("hidden");
}

// Renderizar historial con botón de eliminar
function renderHistoryList() {
  if (!historyList) return;

  if (conversations.length === 0) {
    historyList.innerHTML =
      '<div class="history-empty"><i class="fas fa-comments"></i><p>No hay conversaciones</p></div>';
    return;
  }

  historyList.innerHTML = conversations
    .map(
      (conv) => `
        <div class="history-item-wrapper" data-id="${conv.id}">
            <div class="history-item ${conv.id === currentConversationId ? "active" : ""}" data-id="${conv.id}">
                <i class="fas fa-message"></i>
                <span>${escapeHtml(conv.title)}</span>
            </div>
            <button class="delete-conv-btn" data-id="${conv.id}" data-title="${escapeHtml(conv.title)}" title="Eliminar conversación">
                <i class="fas fa-trash-alt"></i>
            </button>
        </div>
    `,
    )
    .join("");

  document.querySelectorAll(".history-item").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = el.dataset.id;
      switchConversation(id);
    });
  });

  document.querySelectorAll(".delete-conv-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const title = btn.dataset.title;
      showDeleteConfirm(id, title);
    });
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Cambiar de conversación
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
      "❌ **Error de conexión**\n\nNo se pudo conectar con el servidor Flask. Asegúrate de que esté corriendo en `http://127.0.0.1:5000` y que hayas subido documentos.";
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
  showNotification("🧹 Conversación limpiada", "success");
}

// Verificar salud del backend
async function checkHealth() {
  try {
    const response = await fetch(HEALTH_URL);
    if (response.ok) {
      updateStatus("connected", "Conectado");
      updateFileList();
    } else {
      updateStatus("disconnected", "Error");
    }
  } catch (error) {
    updateStatus("disconnected", "Desconectado");
  }
}

function updateStatus(status, text) {
  if (statusDot) {
    statusDot.className = "status-dot";
    if (status === "connected") statusDot.classList.add("connected");
    else if (status === "disconnected") statusDot.classList.add("disconnected");
  }
  if (statusText) statusText.textContent = text;
}

// Auto-resize textarea
if (promptInput) {
  promptInput.addEventListener("input", function () {
    this.style.height = "auto";
    this.style.height = Math.min(this.scrollHeight, 120) + "px";
  });
}

// Eventos
if (sendBtn) sendBtn.addEventListener("click", sendMessage);
if (clearChatBtn)
  clearChatBtn.addEventListener("click", clearCurrentConversation);
if (newChatBtn) newChatBtn.addEventListener("click", createNewConversation);
if (mobileToggle)
  mobileToggle.addEventListener("click", () =>
    sidebar.classList.toggle("open"),
  );
if (settingsBtn)
  settingsBtn.addEventListener("click", () => infoModal.classList.add("show"));
if (modalClose)
  modalClose.addEventListener("click", () =>
    infoModal.classList.remove("show"),
  );
if (infoModal)
  infoModal.addEventListener("click", (e) => {
    if (e.target === infoModal) infoModal.classList.remove("show");
  });

if (promptInput) {
  promptInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
}

// Inicializar
loadConversations();
checkHealth();
setInterval(checkHealth, 30000);
setInterval(updateFileList, 10000);
if (promptInput) promptInput.focus();
