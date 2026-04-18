import { NavLink, Outlet } from "react-router-dom";
import logo from "../../assets/logo-maslino.png";
// import "../../styles/admin.css";

export default function AdminLayout() {
  const navItems = [
    { to: "/admin", label: "Dashboard" },
    { to: "/admin/orders", label: "Pesanan Aktif" },
    { to: "/admin/menus", label: "Manajemen Menu" },
    { to: "/admin/tables", label: "Manajemen Meja" },
    { to: "/admin/history", label: "Riwayat" },
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <img src={logo} alt="Mas Lino" className="admin-brand-logo" />
          <div>
            <h2 className="admin-brand-title">Mas Lino</h2>
            <p className="admin-brand-subtitle">Dashboard Kasir</p>
          </div>
        </div>

        <nav className="admin-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/admin"}
              className={({ isActive }) =>
                `admin-nav-link ${isActive ? "admin-nav-link-active" : ""}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}