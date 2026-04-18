import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

function formatRupiah(number) {
  return new Intl.NumberFormat("id-ID").format(number || 0);
}

function formatTanggal(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("semua");

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);

        const { data, error } = await supabase
          .from("pesanan")
          .select(`
            *,
            meja (
              id_meja,
              nomor_meja
            )
          `)
          .in("status_pesanan", ["selesai", "dibatalkan"])
          .order("tanggal_pesan", { ascending: false });

        if (error) throw error;

        setOrders(data || []);
      } catch (err) {
        console.error(err);
        alert("Gagal ambil riwayat pesanan.");
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const filteredOrders = useMemo(() => {
    if (filterStatus === "semua") return orders;
    return orders.filter((order) => order.status_pesanan === filterStatus);
  }, [orders, filterStatus]);

  const totalOrder = orders.length;
  const totalSelesai = orders.filter(
    (order) => order.status_pesanan === "selesai"
  ).length;
  const totalDibatalkan = orders.filter(
    (order) => order.status_pesanan === "dibatalkan"
  ).length;
  const totalPendapatan = orders
    .filter((order) => order.status_pesanan === "selesai")
    .reduce((sum, order) => sum + Number(order.total_harga || 0), 0);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Riwayat Pesanan</h1>
          <p className="admin-page-subtitle">
            Lihat order yang sudah selesai dan tercatat
          </p>
        </div>
      </div>

      <div className="admin-summary-grid">
        <div className="admin-summary-card">
          <span className="admin-summary-title">Total Order</span>
          <strong className="admin-summary-value">{totalOrder}</strong>
        </div>

        <div className="admin-summary-card">
          <span className="admin-summary-title">Selesai</span>
          <strong className="admin-summary-value">{totalSelesai}</strong>
        </div>

        <div className="admin-summary-card">
          <span className="admin-summary-title">Dibatalkan</span>
          <strong className="admin-summary-value">{totalDibatalkan}</strong>
        </div>

        <div className="admin-summary-card">
          <span className="admin-summary-title">Pendapatan</span>
          <strong className="admin-summary-value">
            Rp {formatRupiah(totalPendapatan)}
          </strong>
        </div>
      </div>

      <div className="admin-section-card">
        <div className="history-header-row">
          <h2 className="admin-section-title">Daftar Riwayat</h2>

          <select
            className="history-filter"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="semua">Semua</option>
            <option value="selesai">Selesai</option>
            <option value="dibatalkan">Dibatalkan</option>
          </select>
        </div>

        {loading ? (
          <p>Sedang memuat riwayat...</p>
        ) : filteredOrders.length === 0 ? (
          <div className="empty-column">Belum ada riwayat pesanan</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>No. Order</th>
                  <th>Meja</th>
                  <th>Tanggal</th>
                  <th>Pembayaran</th>
                  <th>Status Bayar</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((item) => (
                  <tr key={item.id_pesanan}>
                    <td>#{item.id_pesanan}</td>
                    <td>Meja {item.meja?.nomor_meja || "-"}</td>
                    <td>{formatTanggal(item.tanggal_pesan)}</td>
                    <td>{item.metode_bayar}</td>
                    <td>{item.status_pembayaran}</td>
                    <td>Rp {formatRupiah(item.total_harga)}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          item.status_pesanan === "selesai"
                            ? "status-selesai"
                            : "status-dibatalkan"
                        }`}
                      >
                        {item.status_pesanan}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}