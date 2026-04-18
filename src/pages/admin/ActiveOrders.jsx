import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

const columns = ["menunggu", "diproses", "selesai"];

function formatRupiah(number) {
  return new Intl.NumberFormat("id-ID").format(number || 0);
}

function formatTanggal(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function ActiveOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
  setLoading(true);

  const { data, error } = await supabase
    .from("pesanan")
    .select(`
      *,
      meja (
        id_meja,
        nomor_meja
      ),
      detail_pesanan (
        id_detail,
        jumlah,
        harga,
        subtotal,
        menu (
          id_menu,
          nama_menu,
          gambar_menu
        )
      )
    `)
    .order("tanggal_pesan", { ascending: false });

  if (error) {
    console.error(error);
    alert("Gagal ambil pesanan.");
  } else {
    setOrders(data || []);
  }

  setLoading(false);
}, []);

useEffect(() => {
  const loadInitialOrders = async () => {
    await fetchOrders();
  };

  loadInitialOrders();

  const channel = supabase
    .channel("realtime-pesanan")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "pesanan" },
      () => {
        void fetchOrders();
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "detail_pesanan" },
      () => {
        void fetchOrders();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, [fetchOrders]);

  const groupedOrders = useMemo(() => {
    return columns.reduce((acc, status) => {
      acc[status] = orders.filter((order) => order.status_pesanan === status);
      return acc;
    }, {});
  }, [orders]);

  const updateOrderStatus = async (id_pesanan, newStatus) => {
    const { error } = await supabase
      .from("pesanan")
      .update({ status_pesanan: newStatus })
      .eq("id_pesanan", id_pesanan);

    if (error) {
      console.error(error);
      alert("Gagal update status pesanan.");
    } else {
      fetchOrders();
    }
  };

  const updatePaymentStatus = async (id_pesanan, newStatus) => {
    const { error } = await supabase
      .from("pesanan")
      .update({ status_pembayaran: newStatus })
      .eq("id_pesanan", id_pesanan);

    if (error) {
      console.error(error);
      alert("Gagal update status pembayaran.");
    } else {
      fetchOrders();
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Pesanan Aktif</h1>
          <p className="admin-page-subtitle">
            Pantau pesanan pelanggan secara realtime
          </p>
        </div>
      </div>

      {loading ? (
        <div className="admin-section-card">Sedang memuat pesanan...</div>
      ) : (
        <div className="kanban-grid">
          {columns.map((status) => (
            <div key={status} className="kanban-column">
              <div className={`kanban-header kanban-${status}`}>
                {labelStatus(status)} ({groupedOrders[status]?.length || 0})
              </div>

              <div className="kanban-list">
                {groupedOrders[status]?.length === 0 ? (
                  <div className="empty-column">Belum ada pesanan</div>
                ) : (
                  groupedOrders[status].map((order) => (
                    <div key={order.id_pesanan} className="order-card">
                      <div className="order-card-top">
                        <div>
                          <h3 className="order-id"># {order.id_pesanan}</h3>
                          <p className="order-table">
                            Meja {order.meja?.nomor_meja || "-"}
                          </p>
                        </div>
                        <span className="order-time">
                          {formatTanggal(order.tanggal_pesan)}
                        </span>
                      </div>

                      <div className="order-items">
                        {order.detail_pesanan?.map((detail) => (
                          <div key={detail.id_detail} className="order-item-pill">
                            {detail.menu?.nama_menu || "Menu"} x{detail.jumlah}
                          </div>
                        ))}
                      </div>

                      <div className="order-meta">
                        <p>
                          <strong>Metode Bayar:</strong> {order.metode_bayar}
                        </p>
                        <p>
                          <strong>Status Bayar:</strong> {order.status_pembayaran}
                        </p>
                        <p>
                          <strong>Total:</strong> Rp {formatRupiah(order.total_harga)}
                        </p>
                        {order.catatan && (
                          <p>
                            <strong>Catatan:</strong> {order.catatan}
                          </p>
                        )}
                      </div>

                      <div className="order-actions">
                        {order.status_pesanan === "menunggu" && (
                          <button
                            className="admin-btn primary"
                            onClick={() =>
                              updateOrderStatus(order.id_pesanan, "diproses")
                            }
                          >
                            Proses
                          </button>
                        )}

                        {order.status_pesanan === "diproses" && (
                          <button
                            className="admin-btn success"
                            onClick={() =>
                              updateOrderStatus(order.id_pesanan, "selesai")
                            }
                          >
                            Selesai
                          </button>
                        )}

                        {order.status_pesanan === "selesai" && (
                          <button
                            className="admin-btn primary"
                            onClick={() =>
                              alert(`Panggil Meja ${order.meja?.nomor_meja || "-"}`)
                            }
                          >
                            Panggil Meja
                          </button>
                        )}

                        {order.status_pembayaran === "belum_bayar" ? (
                          <button
                            className="admin-btn outline"
                            onClick={() =>
                              updatePaymentStatus(order.id_pesanan, "sudah_bayar")
                            }
                          >
                            Sudah Bayar
                          </button>
                        ) : (
                          <button className="admin-btn success" type="button">
                            Lunas
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function labelStatus(status) {
  if (status === "menunggu") return "Menunggu";
  if (status === "diproses") return "Diproses";
  if (status === "selesai") return "Selesai";
  return status;
}