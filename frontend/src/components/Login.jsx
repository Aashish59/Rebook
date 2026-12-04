import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../util";
import { useAuth } from "../context/AuthContext";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null); //Stops the browser from reloading the page when the form submits.
    try {
      const res = await axios.post(`${API_BASE_URL}/auth/login`, { email, password });
      loginUser(res.data.user, res.data.access_token);
      navigate("/books");
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed");

    }

  }

  return (
    <div className="form-container auth-form">
      <div className="form-card">
        <h2>Log In</h2>
        {error && <p className="error-msg">{error}</p>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button type="submit" className="submit-btn">Log In</button>
        </form>
        <p style={{ marginTop: "1rem" }}>
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );


}
export default Login