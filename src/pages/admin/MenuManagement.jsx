import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const BUCKET_NAME = "menu-images";

const FALLBACK_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="260">
      <rect width="100%" height="100%" fill="#efefef"/>
      <g fill="none" stroke="#b0b0b0" stroke-width="8">
        <rect x="150" y="80" width="100" height="80" rx="10"/>
        <circle cx="220" cy="100" r="12"/>
        <path d="M155 150 L185 115 L245 170"/>
      </g>
    </svg>
  `);

function formatRupiah(number) {
  return new Intl.NumberFormat("id-ID").format(number || 0);
}

async function getMenus() {
  return await supabase
    .from("menu")
    .select("*")
    .order("id_menu", { ascending: false });
}

export default function MenuManagement() {
  const [menus, setMenus] = useState([]);
  const [filterKategori, setFilterKategori] = useState("semua");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const [form, setForm] = useState({
    nama: "",
    kategori: "makanan",
    harga: "",
  });

  const [gambarFile, setGambarFile] = useState(null);
  const [previewImage, setPreviewImage] = useState("");

  const refreshMenus = async () => {
    setLoading(true);
    const { data, error } = await getMenus();

    if (error) {
      console.error("FETCH MENU ERROR:", error);
      alert("Gagal ambil menu");
    } else {
      setMenus(data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    let isMounted = true;

    const loadMenus = async () => {
      setLoading(true);
      const { data, error } = await getMenus();

      if (!isMounted) return;

      if (error) {
        console.error("USEEFFECT FETCH ERROR:", error);
        alert("Gagal ambil menu");
      } else {
        setMenus(data || []);
      }

      setLoading(false);
    };

    loadMenus();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredMenus = useMemo(() => {
    let result = menus;

    if (filterKategori !== "semua") {
      result = result.filter((menu) => menu.kategori === filterKategori);
    }

    if (searchTerm.trim()) {
      result = result.filter((menu) =>
        menu.nama_menu.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    return result;
  }, [menus, filterKategori, searchTerm]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      setGambarFile(null);
      setPreviewImage("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("File harus berupa gambar ya.");
      e.target.value = "";
      setGambarFile(null);
      setPreviewImage("");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      alert("Ukuran gambar maksimal 2MB ya.");
      e.target.value = "";
      setGambarFile(null);
      setPreviewImage("");
      return;
    }

    setGambarFile(file);
    setPreviewImage(URL.createObjectURL(file));
  };

  const uploadImageToStorage = async (file) => {
    if (!file) return null;

    const fileExt = file.name.split(".").pop();
    const fileName = `menu-${Date.now()}.${fileExt}`;
    const filePath = `menu/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, { upsert: false });

    if (uploadError) {
      console.error("UPLOAD ERROR:", uploadError);
      throw new Error("Gagal upload gambar");
    }

    const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
    return data.publicUrl;
  };

  const resetForm = () => {
    setForm({
      nama: "",
      kategori: "makanan",
      harga: "",
    });
    setGambarFile(null);
    setPreviewImage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.nama || !form.kategori || !form.harga) {
      alert("Isi semua field dulu ya.");
      return;
    }

    if (!gambarFile) {
      alert("Pilih 1 gambar menu dulu ya.");
      return;
    }

    try {
      setUploading(true);

      const imageUrl = await uploadImageToStorage(gambarFile);

      const { error } = await supabase.from("menu").insert({
        nama_menu: form.nama,
        kategori: form.kategori,
        harga: Number(form.harga),
        gambar_menu: imageUrl,
        status_ketersediaan: "tersedia",
      });

      if (error) {
        console.error("INSERT ERROR:", error);
        alert("Gagal tambah menu");
      } else {
        await refreshMenus();
        resetForm();
        setShowAddForm(false);
        alert("Menu berhasil ditambahkan");
      }
    } catch (error) {
      console.error("HANDLE SUBMIT ERROR:", error);
      alert("Upload gambar gagal");
    } finally {
      setUploading(false);
    }
  };

  const toggleMenu = async (menu) => {
    const newStatus =
      menu.status_ketersediaan === "tersedia" ? "tidak_tersedia" : "tersedia";

    const { error } = await supabase
      .from("menu")
      .update({ status_ketersediaan: newStatus })
      .eq("id_menu", menu.id_menu);

    if (error) {
      console.error("TOGGLE ERROR:", error);
      alert("Gagal update status");
    } else {
      await refreshMenus();
    }
  };

  return (
    <div className="menu-dashboard">
      <div className="menu-topbar">
        <div>
          <h1 className="menu-page-title">Menu Management</h1>
          <p className="menu-page-subtitle">
            Manage your restaurant menu items and availability
          </p>
        </div>

        <button
          className="add-dish-btn"
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
        >
          <span className="add-icon">＋</span>
          Add New Dish
        </button>
      </div>

      {showAddForm && (
        <div className="add-menu-panel">
          <h2>Add New Menu</h2>

          <form className="add-menu-form" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Nama menu"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
            />

            <select
              value={form.kategori}
              onChange={(e) => setForm({ ...form, kategori: e.target.value })}
            >
              <option value="makanan">Makanan</option>
              <option value="minuman">Minuman</option>
            </select>

            <input
              type="text"
              placeholder="Harga"
              value={form.harga}
              onChange={(e) => {
                const raw = e.target.value;

                // hapus titik & semua non-angka
                const cleaned = raw.replace(/\D/g, "");

                setForm({ ...form, harga: cleaned });
              }}
            />

            <input type="file" accept="image/*" onChange={handleFileChange} />

            <small className="upload-hint">
              Maksimal 1 gambar, ukuran maks 2MB.
            </small>

            {previewImage && (
              <img
                src={previewImage}
                alt="Preview menu"
                className="menu-form-preview"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMAGE;
                }}
              />
            )}

            <button
              type="submit"
              className="submit-dish-btn"
              disabled={uploading}
            >
              {uploading ? "Mengunggah..." : "Simpan Menu"}
            </button>
          </form>
        </div>
      )}

      <div className="menu-toolbar">
        <div className="menu-search-box">
          <span className="menu-search-icon">⌕</span>
          <input
            type="text"
            placeholder="Search dishes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="menu-filter-chips">
          <button
            type="button"
            className={`chip ${filterKategori === "semua" ? "active" : ""}`}
            onClick={() => setFilterKategori("semua")}
          >
            All
          </button>
          <button
            type="button"
            className={`chip ${filterKategori === "makanan" ? "active" : ""}`}
            onClick={() => setFilterKategori("makanan")}
          >
            Makanan
          </button>
          <button
            type="button"
            className={`chip ${filterKategori === "minuman" ? "active" : ""}`}
            onClick={() => setFilterKategori("minuman")}
          >
            Minuman
          </button>
        </div>
      </div>

      {loading ? (
        <p className="menu-empty-text">Memuat menu...</p>
      ) : filteredMenus.length > 0 ? (
        <div className="menu-card-grid">
          {filteredMenus.map((menu) => {
            const isAvailable = menu.status_ketersediaan === "tersedia";

            return (
              <div
                key={menu.id_menu}
                className={`menu-modern-card ${!isAvailable ? "inactive" : ""}`}
              >
                <div className="menu-card-image-wrap">
                  <button
                    type="button"
                    className={`menu-status-toggle ${
                      isAvailable ? "active" : ""
                    }`}
                    onClick={() => toggleMenu(menu)}
                    title={isAvailable ? "Tersedia" : "Tidak tersedia"}
                  >
                    <span className="toggle-thumb" />
                  </button>

                  <img
                    src={
                      menu.gambar_menu && menu.gambar_menu.trim() !== ""
                        ? menu.gambar_menu
                        : FALLBACK_IMAGE
                    }
                    alt={menu.nama_menu}
                    className="menu-card-image"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                  />
                </div>

                <div className="menu-card-content">
                  <div className="menu-card-info">
                    <h3>{menu.nama_menu}</h3>
                    <p>{menu.kategori}</p>
                  </div>

                  <div className="menu-card-price">
                    Rp {formatRupiah(menu.harga)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="menu-empty-text">Tidak ada menu ditemukan.</p>
      )}
    </div>
  );
}
