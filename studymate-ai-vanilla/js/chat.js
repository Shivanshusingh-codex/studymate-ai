
const ChatManager = {
    chats: [],
    activeChatId: null,

    // Generate a unique conversation ID
    generateId() {
        return Date.now().toString() +
            Math.random().toString(36).slice(2, 8);
    },

    // Initialize saved conversations
    initialize() {
        this.chats = StorageManager.loadChats();

        if (this.chats.length > 0) {
            this.chats.sort(
                (a, b) =>
                    new Date(b.updatedAt) - new Date(a.updatedAt)
            );

            this.activeChatId = this.chats[0].id;
        } else {
            this.createChat();
        }

        console.log("Chat history initialized.");
    },

    // Save current conversations
    save() {
        StorageManager.saveChats(this.chats);
    },

    // Create a new conversation
    createChat() {
        const chat = {
            id: this.generateId(),
            title: "New Chat",
            messages: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.chats.push(chat);
        this.activeChatId = chat.id;

        this.save();

        return chat;
    },

    // Get active conversation
    getActiveChat() {
        return this.chats.find(
            chat => chat.id === this.activeChatId
        );
    },

    
// Add a message to a conversation
addMessage(role, content, chatId = this.activeChatId, attachment = null) {
    const chat = this.chats.find(
        item => item.id === chatId
    );

    if (!chat) return null;

    const message = {
        id: this.generateId(),
        role,
        content,
        attachment,
        createdAt: new Date().toISOString()
    };

    chat.messages.push(message);
    chat.updatedAt = new Date().toISOString();

    // Set title from the first non-empty user message
    if (role === "user" && chat.title === "New Chat") {
        const trimmed = content.trim();

        if (trimmed) {
            chat.title = trimmed.length > 35
                ? trimmed.substring(0, 35) + "..."
                : trimmed;
        } else if (attachment?.fileName) {
            chat.title = attachment.fileName.length > 35
                ? attachment.fileName.substring(0, 35) + "..."
                : attachment.fileName;
        }
    }

    this.save();

    return message;
},

        

    // Get messages from a conversation
    getMessages(chatId = this.activeChatId) {
        const chat = this.chats.find(
            item => item.id === chatId
        );

        return chat ? chat.messages : [];
    },

    // Find the latest user message
    getLastUserMessage(chatId = this.activeChatId) {
        const messages = this.getMessages(chatId);

        return [...messages].reverse().find(
            message => message.role === "user"
        ) || null;
    },

    // Find the latest message
    getLastMessage(chatId = this.activeChatId) {
        const messages = this.getMessages(chatId);

        return messages.length > 0
            ? messages[messages.length - 1]
            : null;
    },

    // Remove a particular message
    removeMessage(messageId, chatId = this.activeChatId) {
        const chat = this.chats.find(
            item => item.id === chatId
        );

        if (!chat) return false;

        const originalLength = chat.messages.length;

        chat.messages = chat.messages.filter(
            message => message.id !== messageId
        );

        if (chat.messages.length === originalLength) {
            return false;
        }

        chat.updatedAt = new Date().toISOString();

        this.save();

        return true;
    },

    // Switch conversation
    switchChat(chatId) {
        const chat = this.chats.find(
            item => item.id === chatId
        );

        if (!chat) return false;

        this.activeChatId = chatId;

        return true;
    },

    // Delete a conversation
    deleteChat(chatId) {
        this.chats = this.chats.filter(
            chat => chat.id !== chatId
        );

        if (this.activeChatId === chatId) {
            const latestChat = [...this.chats].sort(
                (a, b) =>
                    new Date(b.updatedAt) - new Date(a.updatedAt)
            )[0];

            if (latestChat) {
                this.activeChatId = latestChat.id;
            } else {
                this.createChat();
            }
        }

        this.save();
    },

    // Search conversations by title or message
    searchChats(query) {
        const search = query.trim().toLowerCase();

        if (!search) return this.chats;

        return this.chats.filter(chat => {
            const titleMatches =
                chat.title.toLowerCase().includes(search);

            const messageMatches = chat.messages.some(message =>
                message.content.toLowerCase().includes(search)
            );

            return titleMatches || messageMatches;
        });
    },

    // Get demo response
    getDemoResponse(userMessage) {
        const message = userMessage.toLowerCase();

        if (message.includes("photosynthesis")) {
            return "Photosynthesis is the process by which green plants make their own food using sunlight, water and carbon dioxide.\n\nMain requirements:\n1. Sunlight\n2. Water\n3. Carbon dioxide\n4. Chlorophyll\n\nPlants produce glucose and release oxygen.";
        }

        if (message.includes("study plan")) {
            return "Here is a simple 7-day study plan:\n\nDay 1: Understand the syllabus.\nDay 2: Study Unit 1.\nDay 3: Study Unit 2.\nDay 4: Study Unit 3.\nDay 5: Revise important concepts.\nDay 6: Solve previous-year questions.\nDay 7: Take a mock test and revise weak topics.";
        }

        if (message.includes("quiz")) {
            return "Let's start a C programming quiz!\n\nQuestion 1: Which function is the entry point of a C program?\n\nA. start()\nB. main()\nC. printf()\nD. return()\n\nChoose your answer!";
        }

        if (message.includes("loop")) {
            return "Loops in C execute a block of code repeatedly.\n\nThree main types:\n1. for loop\n2. while loop\n3. do-while loop\n\nExample:\n\nfor (int i = 1; i <= 5; i++) {\n    printf(\"%d\\n\", i);\n}\n\nThis prints numbers from 1 to 5.";
        }

        return "Thanks for your question! StudyMate AI is currently running in demo mode. A real AI model will be connected in a later development phase.";
    }
};

console.log("[StudyMate Chat] Chat module loaded successfully.");
