import { BrowserRouter, Routes, Route } from "react-router-dom";
import Splash from "./pages/Splash";
import Menu from "./pages/Menu";
import Success from "./pages/Success";

import AdminLayout from "./pages/admin/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import ActiveOrders from "./pages/admin/ActiveOrders";
import MenuManagement from "./pages/admin/MenuManagement";
import OrderHistory from "./pages/admin/OrderHistory";
import TableManagement from "./pages/admin/TableManagement";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Splash />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/success" element={<Success />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<ActiveOrders />} />
          <Route path="menus" element={<MenuManagement />} />
          <Route path="tables" element={<TableManagement />} />
          <Route path="history" element={<OrderHistory />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;