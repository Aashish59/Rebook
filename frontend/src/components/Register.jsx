import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../util";

function Register() {
  const [user_name, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    try {
      await axios.post(`${API_BASE_URL}/auth/register`, { user_name, email, password });
      navigate("/login")

    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed")
    }

  }
  return (
    <div className="form-container auth-form">
      <div className="form-card">
        <h2>Create Account</h2>
        {error && <p className="error-msg">{error}</p>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name</label>
            <input type="text" required value={user_name} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Password (min 6 chars)</label>
            <input type="password" required minLength="6" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button type="submit" className="submit-btn">Sign Up</button>
        </form>
        <p style={{ marginTop: "1rem" }}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

export default Register
