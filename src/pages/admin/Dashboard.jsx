import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  Legend,
} from "recharts";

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

function labelStatus(status) {
  if (status === "menunggu") return "Menunggu";
  if (status === "diproses") return "Diproses";
  if (status === "selesai") return "Selesai";
  if (status === "dibatalkan") return "Dibatalkan";
  return status;
}

function slugify(value) {
  return String(value).toLowerCase().replace(/\s+/g, "-");
}

function toDateInputValue(date) {
  return date.toISOString().slice(0, 10);
}

function startOfDay(dateString) {
  return new Date(`${dateString}T00:00:00`);
}

function endOfDay(dateString) {
  return new Date(`${dateString}T23:59:59`);
}

function getDateRangeLabels(startDate, endDate) {
  const labels = [];
  const current = new Date(startDate);

  while (current <= endDate) {
    labels.push({
      key: current.toISOString().slice(0, 10),
      label: current.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
      }),
    });
    current.setDate(current.getDate() + 1);
  }

  return labels;
}

export default function Dashboard() {
  const today = new Date();
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(today.getDate() - 6);

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(toDateInputValue(sevenDaysAgo));
  const [endDate, setEndDate] = useState(toDateInputValue(today));

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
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
              subtotal,
              menu (
                id_menu,
                nama_menu
              )
            )
          `)
          .order("tanggal_pesan", { ascending: false });

        if (error) throw error;

        setOrders(data || []);
      } catch (error) {
        console.error(error);
        alert("Gagal ambil data dashboard.");
      } finally {
        setLoading(false);
      }
    };

    void fetchDashboardData();

    const channel = supabase
      .channel("dashboard-pesanan")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pesanan" },
        () => {
          void fetchDashboardData();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "detail_pesanan" },
        () => {
          void fetchDashboardData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredOrders = useMemo(() => {
    const start = startOfDay(startDate);
    const end = endOfDay(endDate);

    return orders.filter((order) => {
      const orderDate = new Date(order.tanggal_pesan);
      return orderDate >= start && orderDate <= end;
    });
  }, [orders, startDate, endDate]);

  const todayOrders = useMemo(() => {
    const now = new Date();
    return orders.filter((order) => {
      const orderDate = new Date(order.tanggal_pesan);
      return (
        orderDate.getDate() === now.getDate() &&
        orderDate.getMonth() === now.getMonth() &&
        orderDate.getFullYear() === now.getFullYear()
      );
    });
  }, [orders]);

  const pesananHariIni = todayOrders.length;
  const sedangDiproses = orders.filter(
    (order) => order.status_pesanan === "diproses"
  ).length;
  const siapDipanggil = orders.filter(
    (order) => order.status_pesanan === "selesai"
  ).length;
  const pendapatanHariIni = todayOrders
    .filter((order) => order.status_pesanan === "selesai")
    .reduce((sum, order) => sum + Number(order.total_harga || 0), 0);

  const summaryCards = [
    { title: "Pesanan Hari Ini", value: pesananHariIni },
    { title: "Sedang Diproses", value: sedangDiproses },
    { title: "Siap Dipanggil", value: siapDipanggil },
    {
      title: "Pendapatan Hari Ini",
      value: `Rp ${formatRupiah(pendapatanHariIni)}`,
    },
  ];

  const recentOrders = filteredOrders.slice(0, 8);

  const revenueChartData = useMemo(() => {
    const labels = getDateRangeLabels(startOfDay(startDate), endOfDay(endDate));

    return labels.map((day) => {
      const total = filteredOrders
        .filter((order) => {
          const dateKey = new Date(order.tanggal_pesan)
            .toISOString()
            .slice(0, 10);
          return dateKey === day.key && order.status_pesanan === "selesai";
        })
        .reduce((sum, order) => sum + Number(order.total_harga || 0), 0);

      return {
        tanggal: day.label,
        pendapatan: total,
      };
    });
  }, [filteredOrders, startDate, endDate]);

  const paymentChartData = useMemo(() => {
    const cashCount = filteredOrders.filter(
      (order) => order.metode_bayar === "cash"
    ).length;

    const qrisCount = filteredOrders.filter(
      (order) => order.metode_bayar === "qris"
    ).length;

    return [
      { name: "Cash", value: cashCount },
      { name: "QRIS", value: qrisCount },
    ].filter((item) => item.value > 0);
  }, [filteredOrders]);

  const statusChartData = useMemo(() => {
    const menunggu = filteredOrders.filter(
      (order) => order.status_pesanan === "menunggu"
    ).length;
    const diproses = filteredOrders.filter(
      (order) => order.status_pesanan === "diproses"
    ).length;
    const selesai = filteredOrders.filter(
      (order) => order.status_pesanan === "selesai"
    ).length;
    const dibatalkan = filteredOrders.filter(
      (order) => order.status_pesanan === "dibatalkan"
    ).length;

    return [
      { name: "Menunggu", total: menunggu },
      { name: "Diproses", total: diproses },
      { name: "Selesai", total: selesai },
      { name: "Dibatalkan", total: dibatalkan },
    ];
  }, [filteredOrders]);

  const topMenusData = useMemo(() => {
    const menuMap = {};

    filteredOrders.forEach((order) => {
      order.detail_pesanan?.forEach((detail) => {
        const menuName = detail.menu?.nama_menu || "Menu";
        if (!menuMap[menuName]) {
          menuMap[menuName] = 0;
        }
        menuMap[menuName] += Number(detail.jumlah || 0);
      });
    });

    return Object.entries(menuMap)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [filteredOrders]);

  const insightData = useMemo(() => {
    const totalPendapatan = filteredOrders
      .filter((order) => order.status_pesanan === "selesai")
      .reduce((sum, order) => sum + Number(order.total_harga || 0), 0);

    const totalOrderSelesai = filteredOrders.filter(
      (order) => order.status_pesanan === "selesai"
    ).length;

    const rataRataOrder =
      totalOrderSelesai > 0 ? totalPendapatan / totalOrderSelesai : 0;

    const menuTerlaris = topMenusData[0]?.name || "-";

    const statusTerbanyak =
      statusChartData.sort((a, b) => b.total - a.total)[0]?.name || "-";

    return {
      totalPendapatan,
      rataRataOrder,
      menuTerlaris,
      statusTerbanyak,
    };
  }, [filteredOrders, topMenusData, statusChartData]);

  const pieColors = ["#a47d44", "#377df0"];
  const statusColors = ["#377df0", "#ff7300", "#09c94d", "#d13b2f"];

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Dashboard</h1>
          <p className="admin-page-subtitle">
            Ringkasan operasional kasir dan insight usaha
          </p>
        </div>
      </div>

      {loading ? (
        <div className="admin-section-card">Sedang memuat dashboard...</div>
      ) : (
        <>
          <div className="admin-filter-bar">
            <div className="admin-filter-group">
              <label className="admin-filter-label">Dari Tanggal</label>
              <input
                type="date"
                className="history-filter"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="admin-filter-group">
              <label className="admin-filter-label">Sampai Tanggal</label>
              <input
                type="date"
                className="history-filter"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="admin-summary-grid">
            {summaryCards.map((card) => (
              <div key={card.title} className="admin-summary-card">
                <span className="admin-summary-title">{card.title}</span>
                <strong className="admin-summary-value">{card.value}</strong>
              </div>
            ))}
          </div>

          <div className="dashboard-insight-grid">
            <div className="admin-summary-card">
              <span className="admin-summary-title">Pendapatan Periode</span>
              <strong className="admin-summary-value">
                Rp {formatRupiah(insightData.totalPendapatan)}
              </strong>
            </div>

            <div className="admin-summary-card">
              <span className="admin-summary-title">Rata-rata Order</span>
              <strong className="admin-summary-value">
                Rp {formatRupiah(insightData.rataRataOrder)}
              </strong>
            </div>

            <div className="admin-summary-card">
              <span className="admin-summary-title">Menu Terlaris</span>
              <strong className="admin-summary-value small">
                {insightData.menuTerlaris}
              </strong>
            </div>

            <div className="admin-summary-card">
              <span className="admin-summary-title">Status Dominan</span>
              <strong className="admin-summary-value small">
                {insightData.statusTerbanyak}
              </strong>
            </div>
          </div>

          <div className="dashboard-chart-grid">
            <div className="admin-section-card">
              <h2 className="admin-section-title">Grafik Pendapatan</h2>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={revenueChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="tanggal" />
                    <YAxis />
                    <Tooltip formatter={(value) => `Rp ${formatRupiah(value)}`} />
                    <Legend />
                    <Bar dataKey="pendapatan" name="Pendapatan" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="admin-section-card">
              <h2 className="admin-section-title">Metode Pembayaran</h2>
              <div className="chart-box">
                {paymentChartData.length === 0 ? (
                  <div className="empty-column">Belum ada data pembayaran</div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={paymentChartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label
                      >
                        {paymentChartData.map((entry, index) => (
                          <Cell
                            key={`cell-${entry.name}`}
                            fill={pieColors[index % pieColors.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          <div className="dashboard-chart-grid">
            <div className="admin-section-card">
              <h2 className="admin-section-title">Top Menu Terlaris</h2>
              <div className="chart-box">
                {topMenusData.length === 0 ? (
                  <div className="empty-column">Belum ada data menu</div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={topMenusData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={120} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="total" name="Jumlah Terjual" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="admin-section-card">
              <h2 className="admin-section-title">Jumlah Pesanan per Status</h2>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={statusChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" name="Jumlah Pesanan">
                      {statusChartData.map((entry, index) => (
                        <Cell
                          key={`status-cell-${entry.name}`}
                          fill={statusColors[index % statusColors.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="admin-section-card">
            <h2 className="admin-section-title">Pesanan Terbaru</h2>

            {recentOrders.length === 0 ? (
              <div className="empty-column">Belum ada pesanan</div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Meja</th>
                      <th>Pesanan</th>
                      <th>Pembayaran</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Waktu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order.id_pesanan}>
                        <td>#{order.id_pesanan}</td>
                        <td>Meja {order.meja?.nomor_meja || "-"}</td>
                        <td>
                          {order.detail_pesanan?.length
                            ? order.detail_pesanan
                                .map(
                                  (detail) =>
                                    `${detail.menu?.nama_menu || "Menu"} x${detail.jumlah}`
                                )
                                .join(", ")
                            : "-"}
                        </td>
                        <td>{order.metode_bayar}</td>
                        <td>Rp {formatRupiah(order.total_harga)}</td>
                        <td>
                          <span
                            className={`status-badge status-${slugify(
                              labelStatus(order.status_pesanan)
                            )}`}
                          >
                            {labelStatus(order.status_pesanan)}
                          </span>
                        </td>
                        <td>{formatTanggal(order.tanggal_pesan)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}