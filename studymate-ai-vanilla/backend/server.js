
// ========================================
// StudyMate AI - Backend Server
// ========================================

// 1. Import required packages
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

// 2. Initialize Express application
const app = express();

// 3. Initialize Gemini AI
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// 4. Middleware
app.use(cors());
app.use(express.json());

// 5. Home route - Check whether server is running
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "StudyMate AI backend is running!"
    });
});

// 6. AI chat route
app.post("/api/chat", async (req, res) => {
    try {
        const { message } = req.body;

        // Validate user message
        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                success: false,
                error: "Please provide a valid message."
            });
        }

        // Send prompt to Gemini
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: message
        });

        // Extract AI response
        const aiMessage = response.text;

        res.json({
            success: true,
            reply: aiMessage
        });

    } catch (error) {
        console.error("Gemini API Error:", error);

        res.status(500).json({
            success: false,
            error: "Unable to generate a response. Please try again."
        });
    }
});

// 7. Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`StudyMate AI backend running at http://localhost:${PORT}`);
});
