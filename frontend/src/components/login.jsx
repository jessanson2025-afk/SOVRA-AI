import { useState } from "react";

function Login({ onLogin, onRegister }) {
    const [form, setForm] = useState({
        organizationId: "",
        email: "",
        password: "",
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!form.organizationId || !form.email || !form.password) {
            setError("Please complete all fields.");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch("http://127.0.0.1:8001/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    organizationId: Number(form.organizationId),
                    email: form.email,
                    password: form.password,
                }),
            });

            const data = await response.json();

            if (data.success) {
                onLogin(data.user);
            } else {
                setError(data.message || "Invalid organization credentials.");
            }

        } catch (error) {
            console.error("Login error:", error);
            setError("Unable to connect to SOVRA backend.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-background">
                <div className="glow glow-one"></div>
                <div className="glow glow-two"></div>
            </div>

            <div className="auth-container">
                <div className="auth-brand">
                    <div className="brand-mark">S</div>
                    <h1>SOVRA</h1>
                    <p>Sovereign Industrial AI Workbench</p>
                </div>

                <div className="auth-card">
                    <div className="auth-heading">
                        <span className="security-badge">
                            ● SECURE ENVIRONMENT
                        </span>

                        <h2>Welcome back</h2>

                        <p>
                            Access your organization's private AI workspace.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <label>Organization ID</label>

                        <input
                            type="text"
                            name="organizationId"
                            placeholder="e.g. 1"
                            value={form.organizationId}
                            onChange={handleChange}
                        />

                        <label>Work Email</label>

                        <input
                            type="email"
                            name="email"
                            placeholder="name@company.com"
                            value={form.email}
                            onChange={handleChange}
                        />

                        <label>Password</label>

                        <input
                            type="password"
                            name="password"
                            placeholder="Enter your password"
                            value={form.password}
                            onChange={handleChange}
                        />

                        {error && (
                            <div className="auth-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-button"
                            disabled={loading}
                        >
                            {loading ? "Verifying..." : "Secure Login"}

                            {!loading && <span>→</span>}
                        </button>
                    </form>

                    <div className="auth-divider">
                        <span>OR</span>
                    </div>

                    <button
                        className="register-link"
                        onClick={onRegister}
                    >
                        New organization?{" "}
                        <strong>Create workspace</strong>
                    </button>

                    <div className="security-note">
                        🔒 Your data remains within your organization's environment.
                    </div>
                </div>

                <div className="auth-footer">
                    <span>ON-PREMISE AI</span>
                    <span>•</span>
                    <span>DATA SOVEREIGNTY</span>
                    <span>•</span>
                    <span>PRIVATE RAG</span>
                </div>
            </div>
        </div>
    );
}

export default Login;