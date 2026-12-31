const StorageManager = {
    BASE_STORAGE_KEY: "studymate_chats",
    BASE_MIGRATION_KEY: "studymate_migrated_v2",
    currentUserId: null,

    setUserId(userId) {
        if (typeof userId !== "string" || !userId.trim()) {
            throw new Error("Valid user ID is required for storage.");
        }

        this.currentUserId = userId;
    },

    getStorageKey() {
        if (!this.currentUserId) {
            throw new Error("Storage user is not initialized.");
        }

        return `${this.BASE_STORAGE_KEY}_${this.currentUserId}`;
    },

    getMigrationKey() {
        if (!this.currentUserId) {
            throw new Error("Storage user is not initialized.");
        }

        return `${this.BASE_MIGRATION_KEY}_${this.currentUserId}`;
    },

    isMigrated() {
        try {
            return localStorage.getItem(this.getMigrationKey()) === "true";
        } catch (error) {
            console.error("Failed to read migration status:", error);
            return false;
        }
    },

    markMigrated() {
        try {
            localStorage.setItem(this.getMigrationKey(), "true");
            return true;
        } catch (error) {
            console.error("Failed to save migration status:", error);
            return false;
        }
    },

    loadChats() {
        try {
            const savedData = localStorage.getItem(this.getStorageKey());

            if (!savedData) return [];

            const chats = JSON.parse(savedData);

            return Array.isArray(chats) ? chats : [];
        } catch (error) {
            console.error("Failed to load chats:", error);
            return [];
        }
    },

    saveChats(chats) {
        try {
            localStorage.setItem(
                this.getStorageKey(),
                JSON.stringify(chats)
            );

            return true;
        } catch (error) {
            console.error("Failed to save chats:", error);
            return false;
        }
    },

    clearAll() {
        try {
            localStorage.removeItem(this.getStorageKey());
        } catch (error) {
            console.error("Failed to clear chats:", error);
        }
    }
};

console.log("[StudyMate Storage] Storage module loaded successfully.");