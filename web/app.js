// Configuración
const API_URL = "http://127.0.0.1:5000/ask";
const chatMessages = document.getElementById("chatMessages");
const questionInput = document.getElementById("questionInput");
const sendBtn = document.getElementById("sendBtn");
const clearChatBtn = document.getElementById("clearChatBtn");
const statusDiv = document.getElementById("status");

// Historial (almacenado en localStorage)
let conversationHistory = [];

// Cargar historial guardado
function loadHistory() {
  const saved = localStorage.getItem("chatHistory");
  if (saved) {
    conversationHistory = JSON.parse(saved);
    // Mostrar mensajes guardados (excepto el primero del bot)
    conversationHistory.forEach((msg) => {
      if (!(msg.role === "bot" && msg.content.includes("¡Hola!"))) {
        addMessageToUI(msg.role, msg.content);
      }
    });
  }
}

// Guardar historial
function saveHistory() {
  localStorage.setItem("chatHistory", JSON.stringify(conversationHistory));
}

// Agregar mensaje a la UI
function addMessageToUI(role, content) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${role}`;
  messageDiv.innerHTML = `<div class="message-content">${escapeHtml(content)}</div>`;
  chatMessages.appendChild(messageDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Escapar HTML para evitar XSS
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Mostrar estado
function setStatus(message, isError = false) {
  statusDiv.textContent = message;
  statusDiv.className = "status";
  if (isError) {
    statusDiv.classList.add("error");
  } else {
    statusDiv.classList.add("success");
  }
  setTimeout(() => {
    if (statusDiv.textContent === message) {
      statusDiv.textContent = "✅ Listo para preguntar";
      statusDiv.className = "status";
    }
  }, 3000);
}

// Enviar pregunta al backend
async function sendQuestion() {
  const question = questionInput.value.trim();
  if (!question) {
    setStatus("❌ Escribe una pregunta antes de enviar", true);
    return;
  }

  // Deshabilitar botón y mostrar loading
  sendBtn.disabled = true;
  sendBtn.textContent = "⏳ Enviando...";
  setStatus("🔍 Procesando tu pregunta...");

  // Mostrar pregunta del usuario en UI
  addMessageToUI("user", question);

  // Guardar en historial
  conversationHistory.push({ role: "user", content: question });
  saveHistory();

  // Limpiar input
  questionInput.value = "";

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question: question }),
    });

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const data = await response.json();

    if (data.answer) {
      // Mostrar respuesta del bot
      addMessageToUI("bot", data.answer);

      // Guardar en historial
      conversationHistory.push({ role: "bot", content: data.answer });
      saveHistory();

      setStatus("✅ Respuesta recibida");
    } else {
      throw new Error('Respuesta del servidor sin campo "answer"');
    }
  } catch (error) {
    console.error("Error:", error);
    let errorMsg = "❌ Error al conectar con el servidor. ";

    if (
      error.message.includes("Failed to fetch") ||
      error.message.includes("NetworkError")
    ) {
      errorMsg += "¿Está corriendo el servidor Flask en http://127.0.0.1:5000?";
    } else {
      errorMsg += error.message;
    }

    addMessageToUI("bot", errorMsg);
    conversationHistory.push({ role: "bot", content: errorMsg });
    saveHistory();
    setStatus("❌ Error de conexión", true);
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = "📤 Enviar";
    questionInput.focus();
  }
}

// Limpiar historial
function clearHistory() {
  conversationHistory = [];
  saveHistory();

  // Limpiar UI pero dejar mensaje inicial
  chatMessages.innerHTML = `
        <div class="message bot">
            <div class="message-content">
                👋 ¡Hola! Soy tu asistente. Puedo responder preguntas basadas en los documentos que has cargado.
            </div>
        </div>
    `;

  setStatus("🗑️ Historial limpiado");
}

// Eventos
sendBtn.addEventListener("click", sendQuestion);
clearChatBtn.addEventListener("click", clearHistory);
questionInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendQuestion();
  }
});

// Inicializar
loadHistory();
questionInput.focus();

// Verificar salud del backend al cargar
async function checkHealth() {
  try {
    const response = await fetch("http://127.0.0.1:5000/health");
    if (response.ok) {
      setStatus("✅ Conectado al backend");
    } else {
      setStatus("⚠️ Backend responde pero con error", true);
    }
  } catch (error) {
    setStatus("⚠️ Backend no disponible. Ejecuta: python app/main.py", true);
  }
}

setTimeout(checkHealth, 1000);
