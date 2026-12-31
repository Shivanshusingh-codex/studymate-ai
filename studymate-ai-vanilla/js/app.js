
console.log("StudyMate AI is starting...");

// =========================================
// CONFIGURATION
// =========================================

const BACKEND_URL = window.STUDYMATE_CONFIG.backendUrl;
const API_URL = `${BACKEND_URL}/api/chat/stream`;
const PDF_UPLOAD_URL = `${BACKEND_URL}/api/upload/pdf`;
const CHAT_API_URL = `${BACKEND_URL}/api/chats`;

// =========================================
// DATABASE RESPONSE NORMALIZATION
// =========================================

function normalizeChat(chat) {
    return {
        ...chat,
        id: chat.id ?? chat.chat_id,
        title: chat.title,
        createdAt: chat.createdAt ?? chat.created_at,
        updatedAt: chat.updatedAt ?? chat.updated_at
    };
}

function normalizeMessage(message) {
    return {
        ...message,
        id: message.id ?? message.messageId ?? message.message_id,
        role: message.role,
        content: message.content,
        attachment: message.attachment,
        createdAt: message.createdAt ?? message.created_at
    };
}

// =========================================
// DATABASE OPERATIONS
// =========================================

// Save a chat to SQLite.
async function saveChatToDatabase(chat) {
    const response = await fetch(CHAT_API_URL, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            chatId: chat.id,
            title: chat.title
        })
    });

    if (!response.ok) {
        throw new Error("Failed to save chat.");
    }

    return response.json();
}


// Save a message to SQLite.
async function saveMessageToDatabase(chatId, message) {
    const response = await fetch(
        `${CHAT_API_URL}/${encodeURIComponent(chatId)}/messages`,
        {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                messageId: message.id,
                role: message.role,
                content: message.content,
                attachment: message.attachment,
                createdAt: message.createdAt
            })
        }
    );

    if (!response.ok) {
        throw new Error("Failed to save message.");
    }

    return response.json();
}


// Delete a chat from SQLite.
async function deleteChatFromDatabase(chatId) {
    const response = await fetch(
        `${CHAT_API_URL}/${encodeURIComponent(chatId)}`,
        {
            method: "DELETE",
            credentials: "include"
        }
    );

    if (!response.ok) {
        throw new Error("Failed to delete chat.");
    }

    return response.json();
}


// Update a user message in SQLite.
async function updateMessageInDatabase(chatId, messageId, payload) {
    const response = await fetch(
        `${CHAT_API_URL}/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}`,
        {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        }
    );

    if (!response.ok) {
        throw new Error("Failed to update message.");
    }

    return response.json();
}


// Delete messages after a specific message.
async function deleteMessagesAfterInDatabase(chatId, messageId, updatedAt) {
    const response = await fetch(
        `${CHAT_API_URL}/${encodeURIComponent(chatId)}/messages/after/${encodeURIComponent(messageId)}`,
        {
            method: "DELETE",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ updatedAt })
        }
    );

    if (!response.ok) {
        throw new Error("Failed to remove outdated messages.");
    }

    return response.json();
}


// Fetch all chats from SQLite.
async function fetchChatsFromDatabase() {
    const response = await fetch(CHAT_API_URL, {
        credentials: "include"
    });

    if (!response.ok) {
        throw new Error(`Failed to fetch chats. Status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.chats)) {
        throw new Error("Invalid chat history response.");
    }

    return result.chats.map(normalizeChat);
}


// Fetch messages for one chat.
async function fetchMessagesFromDatabase(chatId) {
    const response = await fetch(
        `${CHAT_API_URL}/${encodeURIComponent(chatId)}/messages`,
        {
            credentials: "include"
        }
    );

    if (!response.ok) {
        throw new Error(`Failed to fetch messages. Status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.messages)) {
        throw new Error("Invalid chat messages response.");
    }

    return result.messages.map(normalizeMessage);
}


// Migrate existing localStorage chats to SQLite.
async function migrateChatsToDatabase(localChats) {
    if (!localChats.length) return;

    const response = await fetch(`${CHAT_API_URL}/migrate`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            chats: localChats
        })
    });

    if (!response.ok) {
        throw new Error("Chat migration failed.");
    }

    const result = await response.json();

    if (!result.success) {
        throw new Error("Chat migration was unsuccessful.");
    }

    console.log("Chat migration completed:", result);
}


// =========================================
// INITIALIZE APPLICATION
// =========================================

async function initializeApplication() {
    console.log("Initializing database chat history...");

    const localChats = StorageManager.loadChats();

    try {
        // Step 1: Migrate local chats once.
        if (!StorageManager.isMigrated() && localChats.length > 0) {
            await migrateChatsToDatabase(localChats);
            StorageManager.markMigrated();
        }

        // Step 2: Fetch chats from SQLite.
        const databaseChats = await fetchChatsFromDatabase();

        // Step 3: Fetch messages for every chat.
        const completeChats = await Promise.all(
            databaseChats.map(async (chat) => {
                const messages = await fetchMessagesFromDatabase(chat.id);

                return {
                    ...chat,
                    messages
                };
            })
        );

        // Step 4: Sort by latest update.
        completeChats.sort(
            (a, b) =>
                new Date(b.updatedAt) - new Date(a.updatedAt)
        );

        // Step 5: Update ChatManager.
        ChatManager.chats = completeChats;

        if (completeChats.length > 0) {
            ChatManager.activeChatId = completeChats[0].id;
        } else {
            const newChat = ChatManager.createChat();
            await saveChatToDatabase(newChat);
        }

        // Mark migration complete after successful database loading.
        if (!StorageManager.isMigrated()) {
            StorageManager.markMigrated();
        }

        // Step 6: Update localStorage backup.
        StorageManager.saveChats(ChatManager.chats);

        console.log("SQLite chat history loaded successfully.");

    } catch (error) {
        console.error("Database initialization failed:", error);

        // Use localStorage as fallback.
        ChatManager.chats = localChats;

        if (localChats.length > 0) {
            localChats.sort(
                (a, b) =>
                    new Date(b.updatedAt) - new Date(a.updatedAt)
            );

            ChatManager.activeChatId = localChats[0].id;
        } else {
            ChatManager.createChat();
        }

        console.warn("Using localStorage as fallback.");
    }

    loadActiveChat();
    updateResponseButton();

    checkBackendStatus();
    setInterval(checkBackendStatus, 30000);

    console.log("StudyMate AI initialized successfully.");
}


// =========================================
// DOM ELEMENTS
// =========================================

const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const newChatButton = document.getElementById("newChatButton");
const searchInput = document.getElementById("searchInput");
const historyList = document.getElementById("historyList");
const welcomeScreen = document.getElementById("welcomeScreen");
const sendButton = document.getElementById("sendButton");
const messageList = document.getElementById("messageList");

const attachButton = document.getElementById("attachButton");
const pdfInput = document.getElementById("pdfInput");

const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");


// =========================================
// GLOBAL APPLICATION STATE
// =========================================

let isResponding = false;
let isUploading = false;
let activeController = null;


// =========================================
// PDF UPLOAD
// =========================================

if (attachButton && pdfInput) {
    attachButton.addEventListener("click", function () {
        if (isResponding) {
            alert("Please wait until the current response finishes.");
            return;
        }

        if (isUploading) return;

        pdfInput.click();
    });

    pdfInput.addEventListener("change", async function () {
        const file = pdfInput.files[0];

        if (!file || isUploading) return;

        const isPdfFile =
            file.type === "application/pdf" ||
            file.name.toLowerCase().endsWith(".pdf");

        if (!isPdfFile) {
            alert("Please select a valid PDF file.");
            pdfInput.value = "";
            return;
        }

        const activeChat = ChatManager.getActiveChat();

        if (!activeChat) {
            alert("Please create a chat first.");
            pdfInput.value = "";
            return;
        }

        const targetChatId = activeChat.id;

        const formData = new FormData();
        formData.append("pdf", file);
        formData.append("chatId", targetChatId);

        isUploading = true;
        attachButton.disabled = true;
        attachButton.textContent = "...";

        try {
            const response = await fetch(PDF_UPLOAD_URL, {
                method: "POST",
                credentials: "include",
                body: formData
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.error || "PDF upload failed.");
            }

            const attachment = {
                type: "pdf",
                documentId: result.documentId,
                fileName: result.fileName,
                pageCount: result.pageCount,
                characters: result.characters,
                status: "processed"
            };

            const pdfMessage = ChatManager.addMessage(
                "user",
                "",
                targetChatId,
                attachment
            );

            try {
                await saveMessageToDatabase(targetChatId, pdfMessage);
            } catch (dbError) {
                console.error("Failed to save PDF message:", dbError);
            }

            if (ChatManager.activeChatId === targetChatId) {
                UI.hide(welcomeScreen);
                UI.renderMessage(pdfMessage);
            }

            updateHistory();

            console.log("PDF uploaded:", result);

        } catch (error) {
            console.error("PDF Upload Error:", error);
            alert(error.message || "PDF upload failed.");

        } finally {
            isUploading = false;
            attachButton.disabled = false;
            attachButton.textContent = "+";
            pdfInput.value = "";
        }
    });

    console.log("PDF upload initialized.");
}


// =========================================
// BACKEND CONNECTION STATUS
// =========================================

async function checkBackendStatus() {
    const statusElement = document.getElementById("connectionStatus");

    if (!statusElement) return;

    const statusText = statusElement.querySelector(".status-text");

    statusElement.className = "connection-status checking";

    if (statusText) {
        statusText.textContent = "Checking...";
    }

    try {
        // Public health endpoint; authentication is not required.
        const response = await fetch(BACKEND_URL);

        if (!response.ok) {
            throw new Error("Backend unavailable.");
        }

        statusElement.className = "connection-status connected";

        if (statusText) {
            statusText.textContent = "AI Connected";
        }

    } catch (error) {
        statusElement.className = "connection-status disconnected";

        if (statusText) {
            statusText.textContent = "AI Offline";
        }

        console.warn("Backend connection failed:", error.message);
    }
}


// =========================================
// CHAT HISTORY
// =========================================

function updateHistory() {
    if (!searchInput) return;

    const chats = ChatManager.searchChats(searchInput.value);

    UI.renderHistory(chats, ChatManager.activeChatId);
}


function loadActiveChat() {
    UI.renderConversation(ChatManager.getMessages());
    updateHistory();
}


// =========================================
// STREAM AI RESPONSE
// =========================================

async function getAIResponse(message, signal, onChunk, chatId) {
    try {
        const messages = ChatManager.getMessages(chatId);

        const history = messages.slice(-20).map(item => ({
            role: item.role === "assistant" ? "model" : "user",
            content: item.content
        }));

        const response = await fetch(API_URL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            signal,
            body: JSON.stringify({
                message,
                history,
                chatId
            })
        });

        if (!response.ok) {
            let errorMessage = "Failed to connect to the AI service.";

            try {
                const errorData = await response.json();

                if (errorData.error) {
                    errorMessage = errorData.error;
                }
            } catch {
                // Keep default error message.
            }

            throw new Error(errorMessage);
        }

        if (!response.body) {
            throw new Error("Streaming is not supported by this browser.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        let buffer = "";
        let complete = false;

        while (!complete) {
            const { value, done } = await reader.read();

            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            const events = buffer.split("\n\n");
            buffer = events.pop() || "";

            for (const event of events) {
                const lines = event.split("\n");

                for (const line of lines) {
                    if (!line.startsWith("data: ")) continue;

                    const data = line.slice(6).trim();

                    if (data === "[DONE]") {
                        complete = true;
                        break;
                    }

                    const parsed = JSON.parse(data);

                    if (parsed.error) {
                        throw new Error(parsed.error);
                    }

                    if (parsed.text) {
                        onChunk(parsed.text);
                    }
                }

                if (complete) break;
            }
        }

        // Process remaining buffered event.
        if (buffer.trim() && !complete) {
            for (const line of buffer.split("\n")) {
                if (!line.startsWith("data: ")) continue;

                const data = line.slice(6).trim();

                if (data === "[DONE]") break;

                const parsed = JSON.parse(data);

                if (parsed.error) {
                    throw new Error(parsed.error);
                }

                if (parsed.text) {
                    onChunk(parsed.text);
                }
            }
        }

    } catch (error) {
        console.error("AI Streaming Error:", error);
        throw error;
    }
}


// =========================================
// SEND / STOP BUTTON
// =========================================

function updateResponseButton() {
    if (!sendButton || !messageInput) return;

    if (isResponding) {
        sendButton.textContent = "■";
        sendButton.disabled = false;
        sendButton.title = "Stop response";
        sendButton.dataset.action = "stop";

    } else {
        sendButton.textContent = "↑";
        sendButton.title = "Send message";
        sendButton.dataset.action = "send";

        sendButton.disabled =
            messageInput.value.trim().length === 0;
    }
}


function stopAIResponse() {
    if (activeController) {
        activeController.abort();
    }
}


// =========================================
// GENERATE STREAMING RESPONSE
// =========================================

async function generateResponse(message, options = {}) {
    const chatId = options.chatId || ChatManager.activeChatId;

    if (!message || isResponding) return;

    const chat = ChatManager.chats.find(item => item.id === chatId);

    if (!chat) return;

    isResponding = true;
    activeController = new AbortController();

    let assistantMessage = null;
    let fullResponse = "";

    UI.hide(welcomeScreen);
    UI.showTypingIndicator();
    updateResponseButton();

    try {
        await getAIResponse(
            message,
            activeController.signal,

            (chunk) => {
                fullResponse += chunk;

                if (!assistantMessage && fullResponse.length > 0) {
                    assistantMessage = ChatManager.addMessage(
                        "assistant",
                        fullResponse,
                        chatId
                    );

                } else if (assistantMessage) {
                    assistantMessage.content = fullResponse;
                }

                if (ChatManager.activeChatId === chatId) {
                    UI.removeTypingIndicator();

                    UI.renderConversation(
                        ChatManager.getMessages(chatId)
                    );
                }
            },

            chatId
        );

        console.log("AI response completed.");

    } catch (error) {
        if (error.name === "AbortError") {
            console.log("AI response stopped.");

        } else {
            console.error("Generation failed:", error);

            if (!assistantMessage) {
                assistantMessage = ChatManager.addMessage(
                    "assistant",
                    "Sorry, I couldn't connect to the AI service. Please check your backend and try again.",
                    chatId
                );

            } else {
                fullResponse +=
                    "\n\n*Response interrupted because of a connection error.*";

                assistantMessage.content = fullResponse;
            }
        }

    } finally {
        if (assistantMessage) {
            const finalContent = fullResponse || assistantMessage.content;

            if (finalContent && finalContent.trim().length > 0) {
                assistantMessage.content = finalContent;

                chat.updatedAt = new Date().toISOString();

                ChatManager.save();

                try {
                    await saveMessageToDatabase(chatId, assistantMessage);
                } catch (dbError) {
                    console.error(
                        "Failed to save assistant message:",
                        dbError
                    );
                }

            } else {
                ChatManager.removeMessage(assistantMessage.id, chatId);
            }
        }

        activeController = null;
        isResponding = false;

        UI.removeTypingIndicator();

        if (ChatManager.activeChatId === chatId) {
            loadActiveChat();
        } else {
            updateHistory();
        }

        updateResponseButton();
    }
}


// =========================================
// SEND MESSAGE
// =========================================

async function sendMessage(text) {
    const message = text.trim();

    if (!message || isResponding) return;

    const activeChat = ChatManager.getActiveChat();

    if (!activeChat) return;

    const chatId = activeChat.id;

    const userMessage = ChatManager.addMessage(
        "user",
        message,
        chatId
    );

    UI.hide(welcomeScreen);
    UI.renderMessage(userMessage);
    UI.resetInput();
    updateHistory();

    try {
        await saveMessageToDatabase(chatId, userMessage);
    } catch (dbError) {
        console.error("Failed to save user message:", dbError);
    }

    await generateResponse(message, { chatId });
}


// =========================================
// REGENERATE RESPONSE
// =========================================

async function regenerateResponse(messageId) {
    if (isResponding) return;

    const chatId = ChatManager.activeChatId;

    const chat = ChatManager.chats.find(item => item.id === chatId);

    if (!chat) return;

    const messages = chat.messages;

    const messageIndex = messages.findIndex(
        message => String(message.id) === String(messageId)
    );

    if (messageIndex === -1) return;

    const targetMessage = messages[messageIndex];

    if (targetMessage.role !== "assistant") return;

    let userIndex = -1;

    for (let i = messageIndex - 1; i >= 0; i--) {
        if (messages[i].role === "user") {
            userIndex = i;
            break;
        }
    }

    if (userIndex === -1) return;

    const targetUserMessage = messages[userIndex];
    const prompt = targetUserMessage.content;

    chat.messages = messages.slice(0, userIndex + 1);
    chat.updatedAt = new Date().toISOString();

    ChatManager.save();
    loadActiveChat();

    try {
        await deleteMessagesAfterInDatabase(
            chatId,
            targetUserMessage.id,
            chat.updatedAt
        );
    } catch (dbError) {
        console.error(
            "Failed to truncate outdated messages:",
            dbError
        );
    }

    await generateResponse(prompt, { chatId });
}


// =========================================
// EDIT USER MESSAGE
// =========================================

function editMessage(messageId) {
    if (isResponding) return;

    const chat = ChatManager.getActiveChat();

    if (!chat) return;

    const message = chat.messages.find(
        item =>
            String(item.id) === String(messageId) &&
            item.role === "user"
    );

    if (!message) return;

    UI.showMessageEditor(message.id, message.content);
}


function cancelMessageEdit() {
    loadActiveChat();
}


// =========================================
// SAVE EDITED MESSAGE
// =========================================

async function saveEditedMessage(messageId, saveButton) {
    if (isResponding) return;

    const messageElement = saveButton.closest(".message");

    if (!messageElement) return;

    const textarea = messageElement.querySelector(".message-edit-input");

    if (!textarea) return;

    const newText = textarea.value.trim();

    if (!newText) {
        alert("Message cannot be empty.");
        textarea.focus();
        return;
    }

    const chat = ChatManager.getActiveChat();

    if (!chat) return;

    const messageIndex = chat.messages.findIndex(
        item =>
            String(item.id) === String(messageId) &&
            item.role === "user"
    );

    if (messageIndex === -1) return;

    const oldText = chat.messages[messageIndex].content;

    if (newText === oldText) {
        loadActiveChat();
        return;
    }

    chat.messages[messageIndex].content = newText;
    chat.messages[messageIndex].createdAt = new Date().toISOString();

    chat.messages = chat.messages.slice(0, messageIndex + 1);

    chat.updatedAt = new Date().toISOString();

    const firstUserMessage = chat.messages.find(
        item => item.role === "user"
    );

    let updatedTitle;

    if (
        firstUserMessage &&
        String(firstUserMessage.id) === String(messageId)
    ) {
        chat.title = newText.substring(0, 40);
        updatedTitle = chat.title;
    }

    ChatManager.save();
    loadActiveChat();

    try {
        await updateMessageInDatabase(
            chat.id,
            chat.messages[messageIndex].id,
            {
                content: newText,
                createdAt: chat.messages[messageIndex].createdAt,
                updatedAt: chat.updatedAt,
                title: updatedTitle
            }
        );
    } catch (dbError) {
        console.error("Failed to sync edited message:", dbError);
    }

    await generateResponse(newText, { chatId: chat.id });
}


// =========================================
// COPY MESSAGE
// =========================================

async function copyMessage(messageId) {
    const chat = ChatManager.getActiveChat();

    if (!chat) return;

    const message = chat.messages.find(
        item => String(item.id) === String(messageId)
    );

    if (!message) return;

    try {
        await navigator.clipboard.writeText(message.content);

        const button = Array.from(
            document.querySelectorAll("[data-copy-message]")
        ).find(
            item => item.dataset.copyMessage === String(messageId)
        );

        if (button) {
            button.textContent = "Copied!";

            setTimeout(() => {
                if (button.isConnected) {
                    button.textContent = "Copy";
                }
            }, 1500);
        }

    } catch (error) {
        console.error("Copy failed:", error);

        alert(
            "Unable to copy. Please check browser clipboard permissions."
        );
    }
}


// =========================================
// FORM EVENTS
// =========================================

if (chatForm && messageInput) {
    chatForm.addEventListener("submit", function (event) {
        event.preventDefault();

        if (isResponding) {
            stopAIResponse();
            return;
        }

        sendMessage(messageInput.value);
    });

    messageInput.addEventListener("input", function () {
        updateResponseButton();

        this.style.height = "auto";
        this.style.height = Math.min(this.scrollHeight, 150) + "px";
    });

    messageInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();

            if (!isResponding) {
                chatForm.requestSubmit();
            }
        }
    });
}


// =========================================
// NEW CHAT
// =========================================

async function createNewChat() {
    if (isResponding) return;

    const newChat = ChatManager.createChat();

    UI.resetInput();
    loadActiveChat();

    if (messageInput) {
        messageInput.focus();
    }

    try {
        await saveChatToDatabase(newChat);
    } catch (dbError) {
        console.error("Failed to save new chat:", dbError);
    }

    console.log("New conversation created.");
}


if (newChatButton) {
    newChatButton.addEventListener("click", createNewChat);
}


// =========================================
// SEARCH CHATS
// =========================================

if (searchInput) {
    searchInput.addEventListener("input", updateHistory);
}


// =========================================
// MESSAGE ACTION BUTTONS
// =========================================

if (messageList) {
    messageList.addEventListener("click", async function (event) {

        const previewButton = event.target.closest("[data-preview-pdf]");

        if (previewButton) {
            UI.openPdfPreview(previewButton.dataset.previewPdf);
            return;
        }

        const editButton = event.target.closest("[data-edit-message]");

        if (editButton) {
            editMessage(editButton.dataset.editMessage);
            return;
        }

        const cancelButton = event.target.closest("[data-cancel-message-edit]");

        if (cancelButton) {
            cancelMessageEdit();
            return;
        }

        const saveButton = event.target.closest("[data-save-message-edit]");

        if (saveButton) {
            await saveEditedMessage(
                saveButton.dataset.saveMessageEdit,
                saveButton
            );
            return;
        }

        const codeButton = event.target.closest("[data-copy-code]");

        if (codeButton) {
            const wrapper = codeButton.closest(".code-block-wrapper");
            const codeBlock = wrapper?.querySelector("pre code");

            if (codeBlock) {
                try {
                    await navigator.clipboard.writeText(codeBlock.textContent);

                    codeButton.textContent = "Copied!";
                    codeButton.classList.add("copied");

                    setTimeout(() => {
                        if (codeButton.isConnected) {
                            codeButton.textContent = "Copy";
                            codeButton.classList.remove("copied");
                        }
                    }, 1500);

                } catch (error) {
                    console.error("Code copy failed:", error);
                }
            }

            return;
        }

        const copyButton = event.target.closest("[data-copy-message]");

        if (copyButton) {
            await copyMessage(copyButton.dataset.copyMessage);
            return;
        }

        const regenerateButton = event.target.closest(
            "[data-regenerate-message]"
        );

        if (regenerateButton) {
            await regenerateResponse(
                regenerateButton.dataset.regenerateMessage
            );
        }
    });
}


// =========================================
// SIDEBAR HISTORY ACTIONS
// =========================================

if (historyList) {
    historyList.addEventListener("click", async function (event) {

        // DELETE CHAT
        const deleteButton = event.target.closest("[data-delete-chat]");

        if (deleteButton) {
            if (isResponding) return;

            const chatId = deleteButton.dataset.deleteChat;

            const chat = ChatManager.chats.find(
                item => item.id === chatId
            );

            if (!chat) return;

            const confirmed = confirm(
                `Delete "${chat.title}"? This cannot be undone.`
            );

            if (!confirmed) return;

            try {
                await deleteChatFromDatabase(chatId);

            } catch (dbError) {
                console.error("Failed to delete chat:", dbError);

                alert(
                    "Unable to delete this chat from the database. Please make sure the backend is running and try again."
                );

                return;
            }

            const existingIds = new Set(
                ChatManager.chats.map(item => item.id)
            );

            ChatManager.deleteChat(chatId);

            const activeChat = ChatManager.getActiveChat();

            if (activeChat && !existingIds.has(activeChat.id)) {
                try {
                    await saveChatToDatabase(activeChat);
                } catch (dbError) {
                    console.error(
                        "Failed to save fallback chat:",
                        dbError
                    );
                }
            }

            UI.resetInput();
            loadActiveChat();

            console.log("Conversation deleted.");
            return;
        }

        // OPEN CHAT
        const openButton = event.target.closest("[data-chat-id]");

        if (openButton) {
            if (isResponding) return;

            const chatId = openButton.dataset.chatId;

            if (ChatManager.switchChat(chatId)) {
                UI.resetInput();
                loadActiveChat();

                console.log("Conversation switched:", chatId);
            }
        }
    });
}


// =========================================
// SUGGESTION CARDS
// =========================================

document.querySelectorAll(".suggestion-card").forEach(card => {
    card.addEventListener("click", function () {
        if (isResponding) return;

        const prompt = this.dataset.prompt;

        if (prompt) {
            sendMessage(prompt);
        }
    });
});


// =========================================
// RESPONSIVE SIDEBAR CONTROLS
// =========================================

function openSidebar() {
    if (!sidebar || !sidebarOverlay || !sidebarToggle) return;

    sidebar.classList.add("open");
    sidebarOverlay.classList.add("active");

    sidebarToggle.setAttribute("aria-expanded", "true");
    sidebarToggle.setAttribute("aria-label", "Close navigation menu");
}


function closeSidebar() {
    if (!sidebar || !sidebarOverlay || !sidebarToggle) return;

    sidebar.classList.remove("open");
    sidebarOverlay.classList.remove("active");

    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open navigation menu");
}


if (sidebarToggle) {
    sidebarToggle.addEventListener("click", function () {
        if (sidebar?.classList.contains("open")) {
            closeSidebar();
        } else {
            openSidebar();
        }
    });
}


if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeSidebar);
}


document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        closeSidebar();
    }
});


if (newChatButton) {
    newChatButton.addEventListener("click", closeSidebar);
}


if (historyList) {
    historyList.addEventListener("click", function (event) {
        if (
            event.target.closest("[data-chat-id]") ||
            event.target.closest("[data-delete-chat]")
        ) {
            closeSidebar();
        }
    });
}


window.addEventListener("resize", function () {
    if (window.innerWidth > 650) {
        closeSidebar();
    }
});


console.log("[StudyMate UI] Responsive sidebar initialized.");


// =========================================
// INITIALIZE APPLICATION
// =========================================
