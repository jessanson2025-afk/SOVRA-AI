import { useState } from "react";

function Register({ onBack, onRegistered }) {
    const [form, setForm] = useState({
        organization: "",
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [createdOrganization, setCreatedOrganization] = useState(null);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (
            !form.organization ||
            !form.name ||
            !form.email ||
            !form.password ||
            !form.confirmPassword
        ) {
            setError("Please complete all fields.");
            return;
        }

        if (form.password !== form.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(
                "http://127.0.0.1:8001/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        organization: form.organization,
                        name: form.name,
                        email: form.email,
                        password: form.password,
                    }),
                }
            );

            const data = await response.json();

            if (data.success) {
                setCreatedOrganization({
                    id: data.organizationId,
                    name: data.organization,
                });
            } else {
                setError(
                    data.message || "Unable to create workspace."
                );
            }
        } catch (error) {
            console.error("Registration error:", error);
            setError("Unable to connect to SOVRA backend.");
        } finally {
            setLoading(false);
        }
    };

    // ==============================
    // SUCCESS SCREEN
    // ==============================

    if (createdOrganization) {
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
                                ● WORKSPACE CREATED
                            </span>

                            <h2>Workspace ready</h2>

                            <p>
                                Your organization's secure workspace has
                                been created successfully.
                            </p>
                        </div>

                        <div className="organization-success">
                            <span>ORGANIZATION</span>

                            <strong>
                                {createdOrganization.name}
                            </strong>

                            <div className="organization-id-box">
                                <span>Organization ID</span>

                                <strong>
                                    #{createdOrganization.id}
                                </strong>
                            </div>

                            <p>
                                Keep this Organization ID safe.
                                You'll need it when signing in.
                            </p>
                        </div>

                        <button
                            className="auth-button"
                            onClick={() => onRegistered()}
                        >
                            Continue to Login <span>→</span>
                        </button>

                        <div className="security-note">
                            🔒 Organization data remains isolated and protected.
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ==============================
    // REGISTER SCREEN
    // ==============================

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

                <div className="auth-card register-card">
                    <div className="auth-heading">
                        <span className="security-badge">
                            ● ORGANIZATION SETUP
                        </span>

                        <h2>Create workspace</h2>

                        <p>
                            Create a secure environment for your organization.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <label>Organization Name</label>

                        <input
                            name="organization"
                            placeholder="e.g. Acme Industries"
                            value={form.organization}
                            onChange={handleChange}
                        />

                        <label>Administrator Name</label>

                        <input
                            name="name"
                            placeholder="Full name"
                            value={form.name}
                            onChange={handleChange}
                        />

                        <label>Work Email</label>

                        <input
                            type="email"
                            name="email"
                            placeholder="admin@company.com"
                            value={form.email}
                            onChange={handleChange}
                        />

                        <label>Password</label>

                        <input
                            type="password"
                            name="password"
                            placeholder="Create password"
                            value={form.password}
                            onChange={handleChange}
                        />

                        <label>Confirm Password</label>

                        <input
                            type="password"
                            name="confirmPassword"
                            placeholder="Confirm password"
                            value={form.confirmPassword}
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
                            {loading
                                ? "Creating workspace..."
                                : "Create Secure Workspace"}

                            {!loading && <span>→</span>}
                        </button>
                    </form>

                    <button
                        className="back-link"
                        onClick={onBack}
                        disabled={loading}
                    >
                        ← Back to login
                    </button>

                    <div className="security-note">
                        🔒 Organization data remains isolated and protected.
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Register;