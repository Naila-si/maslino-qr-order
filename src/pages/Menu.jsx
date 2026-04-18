import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo-maslino.png";
// import "../styles/menu.css";
import { supabase } from "../lib/supabase";

function formatRupiah(number) {
  return new Intl.NumberFormat("id-ID").format(number || 0);
}

export default function Menu() {
  const navigate = useNavigate();

  const [menus, setMenus] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [tableNumber, setTableNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);

      const [menuRes, mejaRes] = await Promise.all([
        supabase
          .from("menu")
          .select("*")
          .eq("status_ketersediaan", "tersedia")
          .order("id_menu", { ascending: true }),
        supabase
          .from("meja")
          .select("*")
          .order("nomor_meja", { ascending: true }),
      ]);

      const { data: menuData, error: menuError } = menuRes;
      const { data: mejaData, error: mejaError } = mejaRes;

      if (menuError) {
        console.error("Gagal ambil menu:", menuError.message);
        alert("Menu gagal dimuat.");
      } else {
        setMenus(menuData || []);
      }

      if (mejaError) {
        console.error("Gagal ambil meja:", mejaError.message);
        alert("Data meja gagal dimuat.");
      } else {
        setTables(mejaData || []);
      }

      setLoading(false);
    };

    loadInitialData();
  }, []);

  const addToCart = (item) => {
    setShowCart(true);

    setCart((prev) => {
      const found = prev.find((cartItem) => cartItem.id_menu === item.id_menu);

      if (found) {
        return prev.map((cartItem) =>
          cartItem.id_menu === item.id_menu
            ? { ...cartItem, qty: cartItem.qty + 1 }
            : cartItem
        );
      }

      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (id_menu, type) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id_menu === id_menu
            ? {
                ...item,
                qty: type === "plus" ? item.qty + 1 : item.qty - 1,
              }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const totalHarga = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.harga) * item.qty, 0),
    [cart]
  );

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    if (!tableNumber) {
      alert("Silakan pilih nomor meja dulu ya.");
      return;
    }

    if (!paymentMethod) {
      alert("Silakan pilih metode pembayaran dulu ya.");
      return;
    }

    try {
      setSubmitting(true);

      const { data: mejaData, error: mejaError } = await supabase
        .from("meja")
        .select("id_meja, nomor_meja")
        .eq("nomor_meja", Number(tableNumber))
        .single();

      if (mejaError || !mejaData) {
        throw new Error("Nomor meja tidak ditemukan.");
      }

      const { data: pesananData, error: pesananError } = await supabase
        .from("pesanan")
        .insert({
          id_meja: mejaData.id_meja,
          tanggal_pesan: new Date().toISOString(),
          status_pesanan: "menunggu",
          total_harga: totalHarga,
          catatan: note || null,
          status_pembayaran: "belum_bayar",
          metode_bayar: paymentMethod.toLowerCase(),
        })
        .select()
        .single();

      if (pesananError || !pesananData) {
        throw new Error("Gagal menyimpan pesanan.");
      }

      const detailPayload = cart.map((item) => ({
        id_pesanan: pesananData.id_pesanan,
        id_menu: item.id_menu,
        jumlah: item.qty,
        harga: Number(item.harga),
        subtotal: Number(item.harga) * item.qty,
      }));

      const { error: detailError } = await supabase
        .from("detail_pesanan")
        .insert(detailPayload);

      if (detailError) {
        throw new Error("Gagal menyimpan detail pesanan.");
      }

      setCart([]);
      setShowCart(false);
      setTableNumber("");
      setPaymentMethod("");
      setNote("");

      navigate("/success", {
        state: {
          tableNumber,
          paymentMethod,
          totalHarga,
          orderId: pesananData.id_pesanan,
        },
      });
    } catch (error) {
      console.error(error);
      alert(error.message || "Terjadi kesalahan saat menyimpan pesanan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell menu-page">
      <div className="menu-header">
        <img src={logo} alt="Logo Mas Lino" className="menu-header-logo" />
        <h1 className="menu-title">Es Coklat Mas Lino</h1>
        <p className="menu-subtitle">Pilih menu favoritmu dulu yaa ✨</p>
      </div>

      {loading ? (
        <p className="empty-text">Sedang memuat menu...</p>
      ) : menus.length === 0 ? (
        <p className="empty-text">Menu belum tersedia.</p>
      ) : (
        <div className="menu-grid">
          {menus.map((item) => {
            const currentQty =
              cart.find((cartItem) => cartItem.id_menu === item.id_menu)?.qty || 0;

            return (
              <div key={item.id_menu} className="menu-card">
                <div className="menu-image-wrap">
                  <img
                    src={
                      item.gambar_menu ||
                      "https://via.placeholder.com/300x300?text=Menu"
                    }
                    alt={item.nama_menu}
                    className="menu-image"
                  />
                </div>

                <div className="menu-content">
                  <h3 className="menu-name">{item.nama_menu}</h3>
                  <p className="menu-price">Rp {formatRupiah(item.harga)}</p>

                  <div className="menu-action">
                    {currentQty > 0 && (
                      <span className="qty-badge">x{currentQty}</span>
                    )}

                    <button className="add-btn" onClick={() => addToCart(item)}>
                      +
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button
        className="floating-cart-btn"
        onClick={() => setShowCart(true)}
        disabled={cart.length === 0}
      >
        Pesanan ({totalItems}) • Rp {formatRupiah(totalHarga)}
      </button>

      {showCart && (
        <div className="cart-overlay" onClick={() => setShowCart(false)}>
          <div className="cart-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="cart-top">
              <button className="close-btn" onClick={() => setShowCart(false)}>
                ✕
              </button>
              <h2 className="cart-title">Pesanan</h2>
            </div>

            {cart.length === 0 ? (
              <p className="empty-text">Belum ada menu yang dipilih.</p>
            ) : (
              <>
                <div className="cart-list">
                  {cart.map((item) => (
                    <div key={item.id_menu} className="cart-item">
                      <img
                        src={
                          item.gambar_menu ||
                          "https://via.placeholder.com/300x300?text=Menu"
                        }
                        alt={item.nama_menu}
                        className="cart-image"
                      />

                      <div className="cart-info">
                        <h4 className="cart-name">{item.nama_menu}</h4>
                        <p className="cart-price">Rp {formatRupiah(item.harga)}</p>

                        <div className="qty-control">
                          <button
                            className="qty-btn"
                            onClick={() => updateQty(item.id_menu, "minus")}
                          >
                            -
                          </button>
                          <span className="qty-text">{item.qty}</span>
                          <button
                            className="qty-btn"
                            onClick={() => updateQty(item.id_menu, "plus")}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="cart-subtotal">
                        Rp {formatRupiah(Number(item.harga) * item.qty)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="form-card">
                  <label className="form-label">Nomor Meja</label>
                  <select
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="form-select"
                  >
                    <option value="">Pilih nomor meja</option>
                    {tables.map((table) => (
                      <option key={table.id_meja} value={table.nomor_meja}>
                        Meja {table.nomor_meja}
                      </option>
                    ))}
                  </select>

                  <label className="form-label payment-label">
                    Metode Pembayaran
                  </label>

                  <div className="payment-wrap">
                    <button
                      type="button"
                      className={`payment-btn ${
                        paymentMethod === "cash" ? "payment-active" : ""
                      }`}
                      onClick={() => setPaymentMethod("cash")}
                    >
                      Cash
                    </button>

                    <button
                      type="button"
                      className={`payment-btn ${
                        paymentMethod === "qris" ? "payment-active" : ""
                      }`}
                      onClick={() => setPaymentMethod("qris")}
                    >
                      QRIS
                    </button>
                  </div>
                  
                  <p className="payment-note">
                    Catatan: metode pemabayaran yang dipilih hanya sebagai informasi.
                    Pembayaran tetap dilakukan langsung di kasir.
                  </p>

                  <label className="form-label payment-label">Catatan</label>
                  <textarea
                    className="form-textarea"
                    placeholder="Contoh: es sedikit, roti dipisah, dll"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />

                </div>

                <div className="summary-row">
                  <span>Total</span>
                  <strong>Rp {formatRupiah(totalHarga)}</strong>
                </div>

                <button
                  className="primary-btn checkout-btn"
                  onClick={handleCheckout}
                  disabled={submitting}
                >
                  {submitting ? "Menyimpan..." : "Lanjut Checkout →"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}