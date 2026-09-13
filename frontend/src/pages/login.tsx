import { useNavigate } from "react-router-dom";
import "../styles/LoginRegister.css"

function LOGINPAGE() {
    const navigate = useNavigate();

    return (
        <div className="auth-container">
            <form className="auth-form">
                <h2>Login</h2>

                <label>Enter your Username :</label>
                <input
                    className="auth-input"
                    type="text"
                    placeholder="Username"
                />

                <label>Enter your Password :</label>
                <input
                    className="auth-input"
                    type="password"
                    placeholder="Password"
                />

                <input
                    className="auth-submit"
                    type="submit"
                    value="Login"
                />
            </form>

            <a
                className="auth-link"
                onClick={() => navigate("/register")}
            >
                New User ? Signup Here
            </a>
        </div>
    );
}

export default LOGINPAGE;