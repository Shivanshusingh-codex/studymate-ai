
"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

// =========================================
// 1. MESSAGE TYPE
// =========================================

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
};
type Chat = {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};

// =========================================
// 2. CODE BLOCK COMPONENT
// =========================================

type CodeBlockProps = {
  language: string;
  code: string;
};

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch (error) {
      console.error("Failed to copy code:", error);
    }
  };

  return (
    <div className="code-block-container">
      <div className="code-block-header">
        <span>{language}</span>

        <button onClick={handleCopy}>
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      <SyntaxHighlighter
        language={language}
        style={oneDark}
        customStyle={{
          margin: 0,
          padding: "18px",
          borderRadius: "0 0 10px 10px",
          fontSize: "14px",
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// =========================================
// 3. MAIN HOME COMPONENT
// =========================================

export default function Home() {

  // React states
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [copiedMessageId, setCopiedMessageId] = useState<number | null>(null);


/* eslint-disable-next-line react-hooks/set-state-in-effect */

// Load chats and migrate old saved messages

// Load chats and migrate old saved messages
useEffect(() => {
  const timer = window.setTimeout(() => {
    try {
      const savedChats = localStorage.getItem("studymate-chats");

      if (savedChats) {
        const parsedChats: Chat[] = JSON.parse(savedChats);

        setChats(parsedChats);

        if (parsedChats.length > 0) {
          setMessages(parsedChats[0].messages);
          setActiveChatId(parsedChats[0].id);
        }
      } else {
        // Migrate the previous single conversation
        const oldMessages = localStorage.getItem("studymate-messages");

        if (oldMessages) {
          const parsedMessages: Message[] = JSON.parse(oldMessages);

          if (parsedMessages.length > 0) {
            const migratedChat: Chat = {
              id: crypto.randomUUID(),
              title: parsedMessages[0].content.slice(0, 35),
              messages: parsedMessages,
              updatedAt: Date.now(),
            };

            setChats([migratedChat]);
            setMessages(parsedMessages);
            setActiveChatId(migratedChat.id);
          }
        }
      }
    } catch (error) {
      console.error("Failed to load chats:", error);
    } finally {
      setIsLoaded(true);
    }
  }, 0);

  return () => window.clearTimeout(timer);
}, []);

  // Update the active conversation when messages change
useEffect(() => {
  if (!isLoaded || !activeChatId) return;

  const timer = window.setTimeout(() => {
    setChats((previousChats) =>
      previousChats.map((chat) =>
        chat.id === activeChatId
          ? {
              ...chat,
              messages: messages,
              updatedAt: Date.now(),
            }
          : chat
      )
    );
  }, 0);

  return () => window.clearTimeout(timer);
}, [messages, activeChatId, isLoaded]);

 // Save all conversations in localStorage
useEffect(() => {
  if (!isLoaded) return;

  try {
    localStorage.setItem(
      "studymate-chats",
      JSON.stringify(chats)
    );
  } catch (error) {
    console.error("Failed to save chats:", error);
  }
}, [chats, isLoaded]);

  // Reference for automatic scrolling
  const bottomRef = useRef<HTMLDivElement>(null);

  // Automatically scroll to the latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isTyping]);

  // =========================================
  // 4. SEND MESSAGE FUNCTION
  // =========================================

  const handleSend = () => {
    if (!message.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content: message.trim(),
    };

    setMessages((previous) => [...previous, userMessage]);
    setMessage("");
    setIsTyping(true);

    setTimeout(() => {
      const demoResponse: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content: `## Photosynthesis

Photosynthesis is the process by which **green plants** prepare their food.

### Important points

- It requires sunlight.
- It uses carbon dioxide and water.
- It produces glucose and oxygen.

### Example code

\`\`\`js
console.log('Hello StudyMate');
\`\`\`

| Term | Meaning |
|---|---|
| Chlorophyll | Green pigment |
| Glucose | Simple sugar |
`,
      };

      setMessages((previous) => [...previous, demoResponse]);
      setIsTyping(false);
    }, 1200);
  };

  // =========================================
  // 5. COPY MESSAGE FUNCTION
  // =========================================

  const handleCopyMessage = async (content: string, id: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageId(id);
    } catch (error) {
      console.error("Failed to copy message:", error);
    }
  };

  const handleRegenerate = (messageId: number) => {
  if (isTyping) return;

  setMessages((previous) => {
    const messageIndex = previous.findIndex(
      (item) => item.id === messageId
    );

    if (messageIndex === -1) return previous;

    // Find the previous user message
    const previousUserMessage = previous
      .slice(0, messageIndex)
      .reverse()
      .find((item) => item.role === "user");

    if (!previousUserMessage) return previous;

    // Remove the old assistant response
    return previous.slice(0, messageIndex);
  });

  setIsTyping(true);

  setTimeout(() => {
    const newResponse: Message = {
      id: Date.now(),
      role: "assistant",
      content: `## Regenerated Demo Response

This is a regenerated response from **StudyMate AI**.

Your original question was received successfully.

### Important points

- This is currently a demo response.
- Real AI regeneration will be connected later.
`,
    };

    setMessages((previous) => [...previous, newResponse]);
    setIsTyping(false);
  }, 1200);
};

  // =========================================
  // 6. MAIN UI
  // =========================================

  return (
    <main className={`chat-app ${sidebarOpen ? "" : "sidebar-closed"}`}>

      {/* MOBILE SIDEBAR OVERLAY */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* LEFT SIDEBAR */}
      <aside className="chat-sidebar">

        <div className="sidebar-brand">
          <div className="brand-icon">S</div>
          <h2>StudyMate AI</h2>
        </div>

        <button
          className="new-chat-button"
          onClick={() => {
            setMessages([]);
            setMessage("");
            setCopiedMessageId(null);
          }}
        >
          + New Chat
        </button>

        <div className="search-chat-button">
          <input
            type="text"
            placeholder="Search chats..."
          />
        </div>

        <div className="history-section">
          <p className="history-title">Recent chats</p>
          <div className="history-item">Quantum Physics</div>
          <div className="history-item">C Programming</div>
          <div className="history-item">Mathematics</div>
        </div>

        <div className="sidebar-bottom">
          <button className="sidebar-option">Settings</button>
          <button className="sidebar-option">Help</button>

          <div className="user-profile">
            <div className="profile-avatar">S</div>
            <span>My Account</span>
          </div>
        </div>

      </aside>

      {/* MAIN CHAT SECTION */}
      <section className="chat-main">

        {/* HEADER */}
        <header className="chat-header">

          <div className="header-left">
            <button
              className="sidebar-toggle"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
              aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
            >
              {sidebarOpen ? "☰" : "☷"}
            </button>

            <span>StudyMate AI</span>
          </div>

          <button className="header-profile">S</button>

        </header>

        {/* CONVERSATION AREA */}
        <div className="conversation-area">

          {messages.length === 0 ? (
            <div className="welcome-screen">
              <h1>What shall we study today?</h1>

              <p>
                Your personal AI study assistant.
                Ask questions, understand concepts and learn better.
              </p>
            </div>
          ) : (
            <div className="message-list">

              {messages.map((item) => (
                <div
                  className={`message-row ${item.role}`}
                  key={item.id}
                >

                  {item.role === "assistant" && (
                    <div className="assistant-avatar">S</div>
                  )}

                  <div className="message-content">

                    <span className="message-author">
                      {item.role === "user" ? "You" : "StudyMate AI"}
                    </span>

                    {/* MESSAGE CONTENT */}
                    <div className="message-text">

                      {item.role === "assistant" ? (

                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            code({ className, children, ...props }) {
                              const match = /language-(\w+)/.exec(
                                className || ""
                              );

                              const code = String(children).replace(/\n$/, "");

                              // Inline code
                              if (!match) {
                                return (
                                  <code className={className} {...props}>
                                    {children}
                                  </code>
                                );
                              }

                              // Highlighted code block
                              return (
                                <CodeBlock
                                  language={match[1]}
                                  code={code}
                                />
                              );
                            },
                          }}
                        >
                          {item.content}
                        </ReactMarkdown>

                      ) : (
                        item.content
                      )}

                    </div>

                    {/* COPY MESSAGE BUTTON */}
                    {item.role === "assistant" && (
                        <div className="message-actions">

                          <button
                            className="message-copy-button"
                            onClick={() =>
                              handleCopyMessage(item.content, item.id)
                            }
                            title="Copy message"
                          >
                            {copiedMessageId === item.id ? "Copied!" : "Copy"}
                          </button>

                          <button
                            className="message-copy-button"
                            onClick={() => handleRegenerate(item.id)}
                            disabled={isTyping}
                            title="Regenerate response"
                          >
                            Regenerate
                          </button>

                        </div>
                      )}

                  </div>
                </div>
              ))}

              {/* TYPING INDICATOR */}
              {isTyping && (
                <div className="message-row assistant">
                  <div className="assistant-avatar">S</div>

                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />

            </div>
          )}

        </div>

        {/* MESSAGE INPUT */}
        <div className="chat-input-container">

          <div className="chat-input-box">

            <button className="attach-button" title="Attach file">
              +
            </button>

            <input
              type="text"
              placeholder="Ask anything about your studies..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend();
              }}
            />

            <button
              className="send-button"
              onClick={handleSend}
              disabled={!message.trim() || isTyping}
              title="Send message"
            >
              ↑
            </button>

          </div>

          <p className="input-disclaimer">
            StudyMate AI can make mistakes. Verify important information.
          </p>

        </div>

      </section>
    </main>
  );
}
