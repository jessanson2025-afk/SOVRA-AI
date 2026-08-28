import { useState, useEffect } from "react";
import "./App.css";
import Login from "./components/login";
import Register from "./components/register";

const API = "http://127.0.0.1:8001";

function App() {

  const [authenticated, setAuthenticated] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [registeredUser, setRegisteredUser] = useState(null);
  const [user, setUser] = useState(null);

  const [activePage, setActivePage] =
    useState("Dashboard");

  const [backendMessage, setBackendMessage] =
    useState("Connecting...");

  const [question, setQuestion] =
    useState("");

  const [messages, setMessages] =
    useState([
      {
        role: "ai",
        content:
          "Hello! I am your private industrial AI assistant. How can I help you?",
      },
    ]);

  const [loading, setLoading] =
    useState(false);

  const [uploading, setUploading] =
    useState(false);

  const [documents, setDocuments] =
    useState([]);


  // --------------------------------
  // BACKEND
  // --------------------------------

  useEffect(() => {

    fetch(`${API}/`)
      .then((response) => response.json())
      .then((data) => {
        setBackendMessage(data.message);
      })
      .catch(() => {
        setBackendMessage(
          "Backend connection failed"
        );
      });

  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem("sovra_user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
        setAuthenticated(true);
      } catch (error) {
        console.error("Failed to restore user session:", error);
        localStorage.removeItem("sovra_user");
      }
    }
  }, []);


  // --------------------------------
  // DOCUMENTS
  // --------------------------------

  const loadDocuments = async () => {

    try {

      const response =
        await fetch(`${API}/documents`);

      const data =
        await response.json();

      setDocuments(
        data.documents || []
      );

    } catch (error) {

      console.error(
        "Could not load documents:",
        error
      );

    }
  };


  useEffect(() => {

    if (
      activePage === "Documents"
    ) {

      loadDocuments();

    }

  }, [activePage]);


  // --------------------------------
  // UPLOAD
  // --------------------------------

  const uploadDocument = async (
    event
  ) => {

    const file =
      event.target.files[0];

    if (!file) {
      return;
    }


    setUploading(true);


    const formData =
      new FormData();

    formData.append(
      "file",
      file
    );


    try {

      const response =
        await fetch(
          `${API}/upload`,
          {
            method: "POST",
            body: formData,
          }
        );


      const data =
        await response.json();


      if (data.success) {

        alert(
          "Document uploaded and indexed successfully!"
        );

        await loadDocuments();

      } else {

        alert(
          data.message ||
          "Upload failed"
        );

      }

    } catch (error) {

      console.error(error);

      alert(
        "Could not connect to backend"
      );

    } finally {

      setUploading(false);

      event.target.value = "";

    }
  };


  // --------------------------------
  // CHAT
  // --------------------------------

  const askSovra = async () => {

    const userQuestion =
      question.trim();

    if (
      !userQuestion ||
      loading
    ) {
      return;
    }


    const updatedMessages = [
      ...messages,
      {
        role: "user",
        content: userQuestion,
      },
    ];


    setMessages(
      updatedMessages
    );

    setQuestion("");
    setLoading(true);


    try {

      const response =
        await fetch(
          `${API}/chat`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              question:
                userQuestion,

              history:
                messages,
            }),
          }
        );


      if (!response.ok) {

        throw new Error(
          "Backend request failed"
        );

      }


      const data =
        await response.json();


      setMessages([
        ...updatedMessages,
        {
          role: "ai",
          content:
            data.answer,
          source:
            data.source,
        },
      ]);

    } catch (error) {

      console.error(error);


      setMessages([
        ...updatedMessages,
        {
          role: "ai",
          content:
            "Unable to connect to SOVRA. Please make sure the backend is running.",
        },
      ]);

    } finally {

      setLoading(false);

    }
  };


  // --------------------------------
  // CLEAR CHAT
  // --------------------------------

  const clearChat = () => {

    setMessages([
      {
        role: "ai",
        content:
          "Hello! I am your private industrial AI assistant. How can I help you?",
      },
    ]);

    setQuestion("");
  };


  // --------------------------------
  // AUTHENTICATION
  // --------------------------------

  const handleLogin = (userData) => {
    setUser(userData);
    setAuthenticated(true);
    localStorage.setItem("sovra_user", JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    setAuthenticated(false);
    setMessages([
      {
        role: "ai",
        content:
          "Hello! I am your private industrial AI assistant. How can I help you?",
      },
    ]);
    setQuestion("");
    localStorage.removeItem("sovra_user");
  };


  // --------------------------------
  // PAGE
  // --------------------------------

  const renderPage = () => {


    // ==============================
    // DASHBOARD
    // ==============================

    if (
      activePage === "Dashboard"
    ) {

      return (
        <>
          <h2>
            Welcome to SOVRA 👋
          </h2>

          <p className="subtitle">
            Your private industrial
            intelligence platform
          </p>

          <div className="backend-message">
            <strong>
              Backend:
            </strong>{" "}
            {backendMessage}
          </div>

          <div className="cards">

            <div className="card">
              <h3>AI Agents</h3>
              <strong>5</strong>
              <p>
                Active agents
              </p>
            </div>

            <div className="card">
              <h3>Documents</h3>
              <strong>
                {documents.length || 1}
              </strong>
              <p>
                Indexed documents
              </p>
            </div>

            <div className="card">
              <h3>Queries</h3>
              <strong>87</strong>
              <p>
                Today's requests
              </p>
            </div>

          </div>


          <section className="system">

            <h2>
              System Status
            </h2>

            <div className="system-item">
              <span>
                Local AI Model
              </span>

              <span className="online">
                ● Online
              </span>
            </div>

            <div className="system-item">
              <span>
                Knowledge Base
              </span>

              <span className="online">
                ● Online
              </span>
            </div>

            <div className="system-item">
              <span>
                Database
              </span>

              <span className="online">
                ● Online
              </span>
            </div>

          </section>
        </>
      );
    }


    // ==============================
    // AI AGENT
    // ==============================

    if (
      activePage === "AI Agent"
    ) {

      return (
        <>
          <div className="agent-header">

            <div>

              <h2>
                🤖 AI Agent
              </h2>

              <p className="subtitle">
                Your intelligent industrial
                assistant
              </p>

            </div>


            <button
              className="clear-chat-button"
              onClick={clearChat}
            >
              Clear Chat
            </button>

          </div>


          <div className="agent-box">

            <div className="chat-history">

              {messages.map(
                (message, index) => (

                  <div
                    key={index}
                    className={
                      `chat-message ${message.role}`
                    }
                  >

                    <strong>
                      {message.role === "user"
                        ? "You"
                        : "SOVRA AI"}
                    </strong>

                    <p
                      style={{
                        whiteSpace:
                          "pre-wrap",
                      }}
                    >
                      {message.content}
                    </p>


                    {message.role === "ai" &&
                      message.source && (

                        <small
                          style={{
                            display:
                              "block",
                            marginTop:
                              "10px",
                            opacity:
                              0.7,
                          }}
                        >
                          📚 Source:{" "}
                          {message.source}
                        </small>

                      )}

                  </div>

                )
              )}


              {loading && (

                <div className="chat-message ai">

                  <strong>
                    SOVRA AI
                  </strong>

                  <p>
                    Thinking...
                  </p>

                </div>

              )}

            </div>


            <div className="chat-input">

              <input
                type="text"
                placeholder="Ask SOVRA something..."
                value={question}

                onChange={(event) =>
                  setQuestion(
                    event.target.value
                  )
                }

                onKeyDown={(event) => {

                  if (
                    event.key === "Enter"
                  ) {

                    askSovra();

                  }

                }}

                disabled={loading}
              />


              <button
                onClick={askSovra}
                disabled={loading}
              >
                {loading
                  ? "..."
                  : "Send"}
              </button>

            </div>

          </div>
        </>
      );
    }


    // ==============================
    // DOCUMENTS
    // ==============================

    if (
      activePage === "Documents"
    ) {

      return (
        <>
          <h2>
            📄 Documents
          </h2>

          <p className="subtitle">
            Upload and manage your
            confidential industrial
            documents
          </p>


          <div className="upload-box">

            <h3>
              Upload Documents
            </h3>

            <p>
              Upload PDF or TXT
              maintenance documents.
            </p>


            <label
              className="primary-button"
              style={{
                display:
                  "inline-block",
                cursor:
                  "pointer",
              }}
            >

              {uploading
                ? "Uploading..."
                : "Choose File"}

              <input
                type="file"
                accept=".pdf,.txt"
                onChange={
                  uploadDocument
                }
                disabled={
                  uploading
                }
                style={{
                  display:
                    "none",
                }}
              />

            </label>

          </div>


          <div className="info-box">

            <h3>
              Indexed Documents
            </h3>


            {documents.length === 0 ? (

              <p>
                Loading documents...
              </p>

            ) : (

              documents.map(
                (document) => (

                  <div
                    key={
                      document.name
                    }
                    style={{
                      padding:
                        "10px 0",
                      borderBottom:
                        "1px solid rgba(255,255,255,0.08)",
                    }}
                  >

                    📄{" "}
                    {document.name}

                  </div>

                )
              )

            )}

          </div>
        </>
      );
    }


    // ==============================
    // KNOWLEDGE BASE
    // ==============================

    if (
      activePage ===
      "Knowledge Base"
    ) {

      return (
        <>
          <h2>
            🧠 Knowledge Base
          </h2>

          <p className="subtitle">
            Your AI's private knowledge
            repository
          </p>

          <div className="info-box">

            <h3>
              Knowledge Base Status
            </h3>

            <p>
              Documents indexed:{" "}
              {documents.length}
            </p>

            <p>
              Vector database: Online
            </p>

            <p>
              Embeddings: Ready
            </p>

          </div>
        </>
      );
    }


    // ==============================
    // SECURITY
    // ==============================

    if (
      activePage === "Security"
    ) {

      return (
        <>
          <h2>
            🔒 Security
          </h2>

          <p className="subtitle">
            Configure your SOVRA
            environment
          </p>

          <div className="info-box">

            <h3>
              System Configuration
            </h3>

            <p>
              AI Model:
              Qwen 2.5 3B
            </p>

            <p>
              Deployment:
              On-Premise
            </p>

            <p>
              Security:
              Enabled
            </p>

          </div>
        </>
      );
    }


    // ==============================
    // SETTINGS
    // ==============================

    if (
      activePage === "Settings"
    ) {

return (
    <>
        <h2>
            ⚙️ Settings
        </h2>

        <p className="subtitle">
            Configure your SOVRA
            environment
        </p>

        {/* THEME BUTTON */}
        <div className="theme-setting">
            <h3>Appearance</h3>
            <p>Choose how SOVRA looks.</p>

            <button
                className="theme-toggle"
                onClick={() => {
                    document.body.classList.toggle("light-mode");
                }}
            >
                🌙 Dark Mode
            </button>
        </div>

        {/* EXISTING SETTINGS */}
        <div className="info-box">
            <h3>
                System Configuration
            </h3>

            ...
        </div>
    </>
);
    }

  };


  // --------------------------------
  // MENU
  // --------------------------------

  const menuItems = [
    "Dashboard",
    "AI Agent",
    "Documents",
    "Knowledge Base",
    "Security",
    "Settings",
  ];


if (!authenticated) {
  return authMode === "login" ? (
    <Login
  registeredUser={registeredUser}
  onLogin={handleLogin}
  onRegister={() => setAuthMode("register")}
/>
  ) : (
    <Register
  onBack={() => setAuthMode("login")}
  onRegistered={(user) => {
    setRegisteredUser(user);
    setAuthMode("login");
    alert("Organization created successfully. Please login.");
  }}
/>
  );
}

return (
  <div className="app">

      <header className="topbar">

        <div>

          <h1>
            SOVRA
          </h1>

          <p>
            Sovereign Industrial
            AI Workbench
          </p>

        </div>


        <div className="status">

          <span className="dot"></span>

          System Online

        </div>

      </header>


      <div className="main-layout">

        <aside className="sidebar">

          <h2>
            SOVRA
          </h2>

          <nav>

            {menuItems.map(
              (item) => (

                <button
                  key={item}
                  className={
                    activePage === item
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setActivePage(item)
                  }
                >
                  {item}
                </button>

              )
            )}

          </nav>

          <button 
            className="logout-btn"
            onClick={handleLogout}
            style={{
              marginTop: "auto",
              padding: "10px",
              backgroundColor: "#e74c3c",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              width: "100%"
            }}
          >
            Logout
          </button>

        </aside>


        <main className="content">

          {renderPage()}

        </main>

      </div>

    </div>
  );
}

export default App;