const StorageManager = {
    STORAGE_KEY: "studymate_chats",

    // Get all saved conversations
    loadChats() {
        try {
            const savedData = localStorage.getItem(this.STORAGE_KEY);

            if (!savedData) return [];

            const chats = JSON.parse(savedData);

            return Array.isArray(chats) ? chats : [];
        } catch (error) {
            console.error("Failed to load chats:", error);
            return [];
        }
    },

    // Save all conversations
    saveChats(chats) {
        try {
            localStorage.setItem(
                this.STORAGE_KEY,
                JSON.stringify(chats)
            );

            return true;
        } catch (error) {
            console.error("Failed to save chats:", error);
            return false;
        }
    },

    // Remove all saved conversations
    clearAll() {
        localStorage.removeItem(this.STORAGE_KEY);
    }
};

console.log("[StudyMate Storage] Storage module loaded successfully.");