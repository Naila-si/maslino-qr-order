import { useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/logo-maslino.png";
// import "../styles/success.css";

function formatRupiah(number) {
  return new Intl.NumberFormat("id-ID").format(number);
}

export default function Success() {
  const navigate = useNavigate();
  const location = useLocation();

  const tableNumber = location.state?.tableNumber || "-";
  const paymentMethod = location.state?.paymentMethod || "-";
  const totalHarga = location.state?.totalHarga || 0;

  return (
    <div className="app-shell success-page">
      <div className="success-card">
        <img src={logo} alt="Mas Lino" className="success-logo" />

        <h1 className="success-title">Pesanan Berhasil Dibuat</h1>

        <div className="success-summary">
          <p><strong>Nomor Meja:</strong> {tableNumber}</p>
          <p><strong>Metode Pembayaran:</strong> {paymentMethod}</p>
          <p><strong>Total:</strong> Rp {formatRupiah(totalHarga)}</p>
        </div>

        <p className="success-text">
          Silakan tunggu sampai <strong>nomor meja {tableNumber}</strong> dipanggil oleh kasir.
        </p>

        <p className="success-text">
          Jika nomor meja sudah dipanggil, berarti pesananmu sudah selesai dan bisa diambil di kasir.
        </p>

        <p className="success-text">
          Pembayaran tetap dilakukan <strong>langsung di kasir</strong> sesuai metode yang sudah dipilih.
        </p>

        <button className="primary-btn success-btn" onClick={() => navigate("/")}>
          Selesai Pesan
        </button>
      </div>
    </div>
  );
}