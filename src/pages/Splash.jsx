import { useNavigate } from "react-router-dom";
import logo from "../assets/logo-maslino.png";
// import "../styles/splash.css";

export default function Splash() {
  const navigate = useNavigate();

  return (
    <div className="app-shell splash-page">
      <div className="splash-content">
        <img src={logo} alt="Es Coklat Mas Lino" className="splash-logo" />

        <button className="primary-btn splash-btn" onClick={() => navigate("/menu")}>
          Mulai Pesan!
        </button>
      </div>
    </div>
  );
}