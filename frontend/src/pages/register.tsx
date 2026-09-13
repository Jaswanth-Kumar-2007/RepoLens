import { useNavigate } from "react-router-dom";
import "../styles/LoginRegister.css"

function REGISTERPAGE() {
    const navigate = useNavigate();

    return (
        <div className="auth-container">
            <form className="auth-form">
                <h2>Register</h2>

                <label>Enter your Username :</label>
                <input
                    className="auth-input"
                    type="text"
                    placeholder="Username"
                />

                <label>Enter your Email :</label>
                <input
                    className="auth-input"
                    type="email"
                    placeholder="Email"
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
                    value="Register"
                />
            </form>

            <a
                className="auth-link"
                onClick={() => navigate("/")}
            >
                Existing User ? Login Here
            </a>
        </div>
    );
}

export default REGISTERPAGE;