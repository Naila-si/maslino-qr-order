import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function TableManagement() {
  const [tables, setTables] = useState([]);
  const [tableNumber, setTableNumber] = useState("");

  const fetchTables = useCallback(async () => {
    const { data, error } = await supabase
      .from("meja")
      .select("*")
      .order("nomor_meja", { ascending: true });

    if (error) {
      console.error(error);
      alert("Gagal ambil data meja");
    } else {
      setTables(data || []);
    }
  }, []);

  useEffect(() => {
    const loadTables = async () => {
      const { data, error } = await supabase
        .from("meja")
        .select("*")
        .order("nomor_meja", { ascending: true });

      if (error) {
        console.error(error);
        alert("Gagal ambil data meja");
      } else {
        setTables(data || []);
      }
    };

    loadTables();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!tableNumber) {
      alert("Nomor meja wajib diisi.");
      return;
    }

    const nomor = Number(tableNumber);

    if (Number.isNaN(nomor) || nomor <= 0) {
      alert("Nomor meja harus lebih dari 0.");
      return;
    }

    const { data: existingTable, error: checkError } = await supabase
      .from("meja")
      .select("id_meja")
      .eq("nomor_meja", nomor)
      .maybeSingle();

    if (checkError) {
      console.error(checkError);
      alert("Gagal cek nomor meja.");
      return;
    }

    if (existingTable) {
      alert("Nomor meja sudah ada.");
      return;
    }

    const { error } = await supabase.from("meja").insert({
      nomor_meja: nomor,
    });

    if (error) {
      console.error(error);
      alert("Gagal tambah meja.");
    } else {
      setTableNumber("");
      fetchTables();
    }
  };

  const deleteTable = async (id_meja, nomor_meja) => {
    const confirmDelete = window.confirm(`Yakin mau hapus Meja ${nomor_meja}?`);
    if (!confirmDelete) return;

    const { error } = await supabase
      .from("meja")
      .delete()
      .eq("id_meja", id_meja);

    if (error) {
      console.error(error);

      alert(
        `Meja ${nomor_meja} tidak bisa dihapus karena sedang dipakai pada data pesanan. Ini normal.`,
      );
    } else {
      alert(`Meja ${nomor_meja} berhasil dihapus.`);
      fetchTables();
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Manajemen Meja</h1>
          <p className="admin-page-subtitle">
            Tambah dan hapus meja untuk sistem pemesanan pelanggan
          </p>
        </div>
      </div>

      <div className="admin-menu-layout">
        <div className="admin-section-card">
          <h2 className="admin-section-title">Tambah Meja Baru</h2>

          <form className="menu-form" onSubmit={handleSubmit}>
            <input
              type="number"
              placeholder="Nomor meja"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
            />

            <button type="submit" className="admin-btn primary full">
              Tambah Meja
            </button>
          </form>
        </div>

        <div className="admin-section-card">
          <h2 className="admin-section-title">Daftar Meja</h2>

          <div className="menu-admin-list">
            {tables.length === 0 ? (
              <div className="empty-column">Belum ada data meja</div>
            ) : (
              tables.map((table) => (
                <div key={table.id_meja} className="menu-admin-card">
                  <div>
                    <h3>Meja {table.nomor_meja}</h3>
                    <p>ID Database: {table.id_meja}</p>
                  </div>

                  <div className="menu-admin-actions">
                    <button
                      type="button"
                      className="admin-btn outline"
                      onClick={() =>
                        deleteTable(table.id_meja, table.nomor_meja)
                      }
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
