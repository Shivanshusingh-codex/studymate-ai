
// ============================================
// STUDYMATE AI - AUTHENTICATION
// ============================================

const AUTH_BASE_URL = "http://127.0.0.1:5000/api/auth";

// DOM ELEMENTS
const authScreen = document.getElementById("authScreen");
const appShell = document.getElementById("appShell");

const authLoading = document.getElementById("authLoading");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const showRegisterButton = document.getElementById("showRegister");
const showLoginButton = document.getElementById("showLogin");

const loginButton = document.getElementById("loginButton");
const registerButton = document.getElementById("registerButton");

const logoutButton = document.getElementById("logoutButton");

const loginError = document.getElementById("loginError");
const registerError = document.getElementById("registerError");

let applicationInitialized = false;


// ============================================
// SCREEN MANAGEMENT
// ============================================

function showAuthenticationScreen() {
    authLoading.hidden = true;
    authScreen.hidden = false;
    appShell.style.display = "none";
}

function showApplicationScreen() {
    authLoading.hidden = true;
    authScreen.hidden = true;
    appShell.style.display = "";
}


// ============================================
// SWITCH LOGIN / REGISTER
// ============================================

showRegisterButton.addEventListener("click", () => {
    loginForm.hidden = true;
    registerForm.hidden = false;

    loginError.textContent = "";
    registerError.textContent = "";
});

showLoginButton.addEventListener("click", () => {
    registerForm.hidden = true;
    loginForm.hidden = false;

    loginError.textContent = "";
    registerError.textContent = "";
});


// ============================================
// API REQUEST HELPER
// ============================================

async function authRequest(endpoint, data) {
    const response = await fetch(`${AUTH_BASE_URL}/${endpoint}`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(
            result.error || "Authentication request failed."
        );
    }

    return result;
}


// ============================================
// INITIALIZE CHAT AFTER AUTHENTICATION
// ============================================

async function enterApplication() {
    showApplicationScreen();

    if (applicationInitialized) return;

    applicationInitialized = true;

    try {
        await initializeApplication();

    } catch (error) {
        applicationInitialized = false;
        showAuthenticationScreen();

        console.error("Application initialization failed:", error);
    }
}


// ============================================
// CHECK EXISTING SESSION
// ============================================

    async function checkAuthentication() {

        // Show loading screen while checking the session.
        authLoading.hidden = false;
        authScreen.hidden = true;
        appShell.style.display = "none";

        try {
        const response = await fetch(`${AUTH_BASE_URL}/me`, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            showAuthenticationScreen();
            return;
        }

        const result = await response.json();

        if (result.success && result.user) {
            console.log("Authenticated user:", result.user.email);
            await enterApplication();
        } else {
            showAuthenticationScreen();
        }

    } catch (error) {
        console.error("Authentication check failed:", error);
        showAuthenticationScreen();
        loginError.textContent =
            "Unable to connect to the server. Please try again.";
    }
}


// ============================================
// LOGIN
// ============================================

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    loginError.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        await authRequest("login", {
            email,
            password
        });

        console.log("Login successful.");

        loginForm.reset();

        await enterApplication();

    } catch (error) {
        loginError.textContent = error.message;
        console.error("Login failed:", error);

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Sign In";
    }
});


// ============================================
// REGISTRATION + AUTOMATIC LOGIN
// ============================================

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    registerError.textContent = "";
    registerButton.disabled = true;
    registerButton.textContent = "Creating account...";

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    try {
        // Step 1: Create account.
        await authRequest("register", {
            name,
            email,
            password
        });

        console.log("Registration successful.");

        // Step 2: Automatically log in.
        registerButton.textContent = "Signing in...";

        await authRequest("login", {
            email,
            password
        });

        console.log("Automatic login successful.");

        registerForm.reset();

        await enterApplication();

    } catch (error) {
        registerError.textContent = error.message;
        console.error("Registration/login failed:", error);

    } finally {
        registerButton.disabled = false;
        registerButton.textContent = "Create Account";
    }
});

logoutButton.addEventListener("click", async () => {
    try {
        await fetch(`${AUTH_BASE_URL}/logout`, {
            method: "POST",
            credentials: "include"
        });

        applicationInitialized = false;
        showAuthenticationScreen();

        console.log("Logged out successfully.");
    } catch (error) {
        console.error("Logout failed:", error);
        alert("Unable to logout. Please try again.");
    }
});

// ============================================
// START AUTHENTICATION CHECK
// ============================================

document.addEventListener("DOMContentLoaded", checkAuthentication);
