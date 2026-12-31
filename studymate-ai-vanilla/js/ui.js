
const UI = {
    getElement(id) {
        return document.getElementById(id);
    },

    show(element) {
        if (element) element.style.display = "";
    },

    hide(element) {
        if (element) element.style.display = "none";
    },

    clear(element) {
        if (element) element.innerHTML = "";
    },

    // Check whether the user is near the bottom
    isNearBottom() {
        const conversation = this.getElement("conversationArea");

        if (!conversation) return true;

        const distance =
            conversation.scrollHeight -
            conversation.scrollTop -
            conversation.clientHeight;

        return distance < 120;
    },

    // Automatically scroll when appropriate
    scrollToBottom(smooth = true) {
        const conversation = this.getElement("conversationArea");

        if (!conversation) return;

        conversation.scrollTo({
            top: conversation.scrollHeight,
            behavior: smooth ? "smooth" : "instant"
        });

        this.hideLatestButton();
    },

    // Show latest response button
    showLatestButton() {
        const button = this.getElement("latestResponseButton");

        if (button) {
            button.classList.add("visible");
        }
    },

    // Hide latest response button
    hideLatestButton() {
        const button = this.getElement("latestResponseButton");

        if (button) {
            button.classList.remove("visible");
        }
    },

    // Format message timestamp
    formatTimestamp(dateString) {
        if (!dateString) return "";

        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) return "";

        return date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    },

    // =====================================
    // CODE BLOCK ENHANCEMENTS
    // =====================================

    enhanceCodeBlocks(messageBody) {
        if (!messageBody) return;

        const codeBlocks = messageBody.querySelectorAll("pre");

        codeBlocks.forEach(pre => {
            const code = pre.querySelector("code");

            if (!code) return;

            // Detect programming language
            const languageClass = Array.from(code.classList).find(
                className => className.startsWith("language-")
            );

            const language = languageClass
                ? languageClass.replace("language-", "")
                : "code";

            // Highlight code
            if (window.hljs) {
                hljs.highlightElement(code);
            }

            // Prevent duplicate enhancement
            if (
                pre.parentElement &&
                pre.parentElement.classList.contains("code-block-wrapper")
            ) {
                return;
            }

            // Create wrapper
            const wrapper = document.createElement("div");
            wrapper.className = "code-block-wrapper";

            // Create toolbar
            const toolbar = document.createElement("div");
            toolbar.className = "code-block-toolbar";

            // Language label
            const languageLabel = document.createElement("span");
            languageLabel.className = "code-language";
            languageLabel.textContent = language;

            // Copy button
            const copyButton = document.createElement("button");
            copyButton.type = "button";
            copyButton.className = "copy-code-button";
            copyButton.textContent = "Copy";
            copyButton.title = "Copy code";
            copyButton.dataset.copyCode = "true";

            toolbar.appendChild(languageLabel);
            toolbar.appendChild(copyButton);

            // Insert wrapper
            pre.parentNode.insertBefore(wrapper, pre);

            wrapper.appendChild(toolbar);
            wrapper.appendChild(pre);
        });
    },

    // =====================================
    // MESSAGE EDITOR
    // =====================================

    showMessageEditor(messageId, currentContent) {
        const messageElement = document.querySelector(
            `[data-message-id="${CSS.escape(messageId)}"]`
        );

        if (!messageElement) return;

        // Only allow editing user messages
        if (!messageElement.classList.contains("user")) return;

        const messageBody = messageElement.querySelector(".message-text");
        const actions = messageElement.querySelector(".message-actions");

        if (!messageBody) return;

        // Avoid opening multiple editors for the same message
        if (messageBody.querySelector(".message-edit-input")) return;

        // Hide normal message content
        messageBody.textContent = "";

        // Create textarea
        const textarea = document.createElement("textarea");
        textarea.className = "message-edit-input";
        textarea.value = currentContent || "";
        textarea.rows = Math.max(
            3,
            Math.min(10, (currentContent || "").split("\n").length + 1)
        );
        textarea.setAttribute("aria-label", "Edit your message");

        // Create editor controls
        const editorControls = document.createElement("div");
        editorControls.className = "message-edit-controls";

        // Save button
        const saveButton = document.createElement("button");
        saveButton.type = "button";
        saveButton.className = "message-edit-save";
        saveButton.textContent = "Save";
        saveButton.dataset.saveMessageEdit = messageId;

        // Cancel button
        const cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.className = "message-edit-cancel";
        cancelButton.textContent = "Cancel";
        cancelButton.dataset.cancelMessageEdit = messageId;

        editorControls.appendChild(cancelButton);
        editorControls.appendChild(saveButton);

        // Replace message with editor
        messageBody.appendChild(textarea);
        messageBody.appendChild(editorControls);

        // Remove existing action buttons while editing
        if (actions) {
            actions.remove();
        }

        textarea.focus();

        // Move cursor to the end
        textarea.setSelectionRange(
            textarea.value.length,
            textarea.value.length
        );
    },

    // =====================================
    // RENDER SINGLE MESSAGE
    // =====================================

    renderMessage(message, shouldScroll = true) {
        const messageList = this.getElement("messageList");

        if (!messageList || !message) return;

        const messageElement = document.createElement("div");

        messageElement.className =
            message.role === "user"
                ? "message user"
                : "message assistant";

        messageElement.dataset.messageId = message.id;

        // Avatar
        const avatar = document.createElement("div");
        avatar.className = "message-avatar";

        avatar.textContent =
            message.role === "user" ? "S" : "✦";

        // Content container
        const content = document.createElement("div");
        content.className = "message-content";

        // Heading
        const heading = document.createElement("h4");

        heading.textContent =
            message.role === "user"
                ? "You"
                : "StudyMate AI";

        
        // Message body
        const messageBody = document.createElement("div");
        messageBody.className = "message-text";

        if (message.role === "assistant") {

            const parsedHTML = marked.parse(message.content || "");

            messageBody.innerHTML = DOMPurify.sanitize(parsedHTML);

            // Add syntax highlighting and code toolbar
            this.enhanceCodeBlocks(messageBody);

        } else if (
            message.attachment &&
            message.attachment.type === "pdf"
        ) {

            // Create PDF attachment card
            const pdfCard = document.createElement("div");
            pdfCard.className = "pdf-attachment-card";

            // PDF icon
            const pdfIcon = document.createElement("div");
            pdfIcon.className = "pdf-attachment-icon";
            pdfIcon.textContent = "📄";

            // PDF information
            const pdfInfo = document.createElement("div");
            pdfInfo.className = "pdf-attachment-info";

            const fileName = document.createElement("div");
            fileName.className = "pdf-attachment-name";
            fileName.textContent = message.attachment.fileName || "PDF Document";

            const fileDetails = document.createElement("div");
            fileDetails.className = "pdf-attachment-details";

            fileDetails.textContent =
                `${message.attachment.pageCount || 0} pages • ` +
                `${message.attachment.characters || 0} characters`;

            const fileStatus = document.createElement("div");
            fileStatus.className = "pdf-attachment-status";
            fileStatus.textContent = "✓ Processed successfully";

            pdfInfo.appendChild(fileName);
            pdfInfo.appendChild(fileDetails);
            pdfInfo.appendChild(fileStatus);

            // Preview button
            const previewButton = document.createElement("button");
            previewButton.type = "button";
            previewButton.className = "pdf-preview-button";
            previewButton.textContent = "Preview PDF";
            previewButton.dataset.previewPdf = message.attachment.documentId;

            if (!message.attachment.documentId) {
                previewButton.disabled = true;
                previewButton.textContent = "Preview unavailable";
            }

            pdfInfo.appendChild(previewButton);

            pdfCard.appendChild(pdfIcon);
            pdfCard.appendChild(pdfInfo);

            messageBody.appendChild(pdfCard);

        } else {

            messageBody.textContent = message.content || "";
        }

        // Timestamp
        const timestamp = document.createElement("span");
        timestamp.className = "message-timestamp";
        timestamp.textContent = this.formatTimestamp(message.createdAt);

        content.appendChild(heading);
        content.appendChild(messageBody);
        content.appendChild(timestamp);

        // Message actions
        const actions = document.createElement("div");
        actions.className = "message-actions";

        
        if (message.role === "user") {

            // Show Edit button only for normal text messages
            if (!message.attachment) {

                const editButton = document.createElement("button");
                editButton.type = "button";
                editButton.dataset.editMessage = message.id;
                editButton.textContent = "Edit";
                editButton.title = "Edit this message";

                actions.appendChild(editButton);

                content.appendChild(actions);
            }

        } else {
            // Copy AI response button
            const copyButton = document.createElement("button");
            copyButton.type = "button";
            copyButton.dataset.copyMessage = message.id;
            copyButton.textContent = "Copy";

            // Regenerate AI response button
            const regenerateButton = document.createElement("button");
            regenerateButton.type = "button";
            regenerateButton.dataset.regenerateMessage = message.id;
            regenerateButton.textContent = "Regenerate";

            actions.appendChild(copyButton);
            actions.appendChild(regenerateButton);

            content.appendChild(actions);
        }

        messageElement.appendChild(avatar);
        messageElement.appendChild(content);

        messageList.appendChild(messageElement);

        if (shouldScroll) {
            this.scrollToBottom();
        }
    },

    // =====================================
    // TYPING INDICATOR
    // =====================================

    showTypingIndicator() {
        this.removeTypingIndicator();

        const messageList = this.getElement("messageList");

        if (!messageList) return;

        const wrapper = document.createElement("div");
        wrapper.className = "message";
        wrapper.id = "typingIndicator";

        const avatar = document.createElement("div");
        avatar.className = "message-avatar";
        avatar.textContent = "✦";

        const content = document.createElement("div");
        content.className = "message-content";

        const heading = document.createElement("h4");
        heading.textContent = "StudyMate AI";

        const typing = document.createElement("div");
        typing.className = "typing-indicator";

        for (let i = 0; i < 3; i++) {
            typing.appendChild(document.createElement("span"));
        }

        content.appendChild(heading);
        content.appendChild(typing);

        wrapper.appendChild(avatar);
        wrapper.appendChild(content);

        messageList.appendChild(wrapper);

        this.scrollToBottom();
    },

    removeTypingIndicator() {
        const indicator = this.getElement("typingIndicator");

        if (indicator) {
            indicator.remove();
        }
    },

    // =====================================
    // SEND BUTTON
    // =====================================

    updateSendButton() {
        const input = this.getElement("messageInput");
        const button = this.getElement("sendButton");

        if (input && button) {
            button.disabled = input.value.trim().length === 0;
        }
    },

    // =====================================
    // RESET CHAT SCREEN
    // =====================================

    resetChatScreen() {
        this.clear(this.getElement("messageList"));
        this.show(this.getElement("welcomeScreen"));
        this.removeTypingIndicator();
        this.scrollToBottom(false);
    }
};

// =====================================
// PDF PREVIEW WINDOW
// =====================================

UI.openPdfPreview = function (documentId) {

    // Validate document ID.
    if (
        !documentId ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(documentId)
    ) {
        alert("Invalid PDF document ID.");
        return;
    }

    // Remove an existing preview.
    document.getElementById("pdfPreviewOverlay")?.remove();

    // Create overlay.
    const overlay = document.createElement("div");
    overlay.id = "pdfPreviewOverlay";
    overlay.className = "pdf-preview-overlay";

    // Create preview window.
    const modal = document.createElement("div");
    modal.className = "pdf-preview-modal";

    // Create toolbar.
    const toolbar = document.createElement("div");
    toolbar.className = "pdf-preview-toolbar";

    const title = document.createElement("span");
    title.textContent = "PDF Preview";

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "pdf-preview-close";
    closeButton.textContent = "✕";
    closeButton.setAttribute("aria-label", "Close PDF preview");

    // Create PDF viewer.
    const viewer = document.createElement("iframe");
    viewer.className = "pdf-preview-frame";
    viewer.title = "PDF document preview";
    viewer.src =
    `${window.STUDYMATE_CONFIG.backendUrl}/api/pdf/${encodeURIComponent(documentId)}`;

    // Close preview.
    function closePreview() {
        overlay.remove();
        document.removeEventListener("keydown", handleEscape);
    }

    function handleEscape(event) {
        if (event.key === "Escape") {
            closePreview();
        }
    }

    closeButton.addEventListener("click", closePreview);

    overlay.addEventListener("click", function (event) {
        if (event.target === overlay) {
            closePreview();
        }
    });

    document.addEventListener("keydown", handleEscape);

    toolbar.appendChild(title);
    toolbar.appendChild(closeButton);

    modal.appendChild(toolbar);
    modal.appendChild(viewer);

    overlay.appendChild(modal);

    document.body.appendChild(overlay);
};


// =========================================
// RENDER ENTIRE CONVERSATION
// =========================================

UI.renderConversation = function (messages) {
    const messageList = this.getElement("messageList");
    const welcomeScreen = this.getElement("welcomeScreen");

    // Remember whether the user was already near the bottom
    const shouldAutoScroll = this.isNearBottom();

    this.clear(messageList);
    this.removeTypingIndicator();

    if (!messages || messages.length === 0) {
        this.show(welcomeScreen);
    } else {
        this.hide(welcomeScreen);

        messages.forEach(message => {
            this.renderMessage(message, false);
        });
    }

    // Scroll only if the user was already near the bottom
    if (shouldAutoScroll) {
        this.scrollToBottom(false);
    } else {
        this.showLatestButton();
    }
};


// =========================================
// RESET MESSAGE INPUT
// =========================================

UI.resetInput = function () {
    const input = this.getElement("messageInput");

    if (input) {
        input.value = "";
        input.style.height = "auto";
    }

    this.updateSendButton();
};


// =========================================
// RENDER CONVERSATION HISTORY
// =========================================

UI.renderHistory = function (chats, activeChatId) {
    const historyList = this.getElement("historyList");

    if (!historyList) {
        console.error("History list element not found.");
        return;
    }

    this.clear(historyList);

    if (!chats || chats.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "history-empty";
        emptyMessage.textContent = "No conversations found.";

        historyList.appendChild(emptyMessage);
        return;
    }

    chats.forEach(chat => {
        const item = document.createElement("div");
        item.className = "history-item";

        if (chat.id === activeChatId) {
            item.classList.add("active");
        }

        // Open conversation
        const openButton = document.createElement("button");
        openButton.className = "history-open";
        openButton.type = "button";
        openButton.dataset.chatId = chat.id;
        openButton.textContent = chat.title || "New Chat";
        openButton.title = chat.title || "New Chat";

        // Delete conversation
        const deleteButton = document.createElement("button");
        deleteButton.className = "history-delete";
        deleteButton.type = "button";
        deleteButton.dataset.deleteChat = chat.id;
        deleteButton.textContent = "×";
        deleteButton.title = "Delete conversation";

        item.appendChild(openButton);
        item.appendChild(deleteButton);

        historyList.appendChild(item);
    });
};


// =========================================
// SMART SCROLL CONTROLS
// =========================================

const conversationArea = document.getElementById("conversationArea");
const latestResponseButton = document.getElementById("latestResponseButton");

// Detect manual scrolling
if (conversationArea) {
    conversationArea.addEventListener("scroll", () => {
        if (UI.isNearBottom()) {
            UI.hideLatestButton();
        } else {
            UI.showLatestButton();
        }
    });
}

// Jump to latest response
if (latestResponseButton) {
    latestResponseButton.addEventListener("click", () => {
        UI.scrollToBottom(true);
    });
}

console.log("[StudyMate UI] UI module loaded successfully.");
