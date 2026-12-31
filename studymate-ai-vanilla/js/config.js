const isLocalDevelopment =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

window.STUDYMATE_CONFIG = Object.freeze({
    backendUrl: isLocalDevelopment
        ? "http://127.0.0.1:5000"
        : "https://studymate-ai-backend-3bwn.onrender.com"
});
