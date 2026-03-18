import { useState, useMemo } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────
interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  sku: string;
  createdAt: string;
}

type SortField = keyof Pick<Product, "name" | "price" | "stock" | "category">;
type ModalMode = "add" | "edit" | null;

// ─── Seed Data ────────────────────────────────────────────────────────────────
const INITIAL_PRODUCTS: Product[] = [
  { id: 1, name: "Laptop Pro 15\"", category: "Electronics", price: 1299.99, stock: 14, sku: "EL-001", createdAt: "2025-01-10" },
  { id: 2, name: "Mechanical Keyboard", category: "Electronics", price: 89.99, stock: 42, sku: "EL-002", createdAt: "2025-01-15" },
  { id: 3, name: "Office Chair", category: "Furniture", price: 349.50, stock: 7, sku: "FU-001", createdAt: "2025-02-03" },
  { id: 4, name: "Standing Desk", category: "Furniture", price: 599.00, stock: 3, sku: "FU-002", createdAt: "2025-02-10" },
  { id: 5, name: "Wireless Headphones", category: "Electronics", price: 199.99, stock: 28, sku: "EL-003", createdAt: "2025-03-01" },
  { id: 6, name: "Notebook Set", category: "Stationery", price: 12.99, stock: 120, sku: "ST-001", createdAt: "2025-03-05" },
];

const CATEGORIES = ["Electronics", "Furniture", "Stationery", "Clothing", "Food", "Other"];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const nextId = (products: Product[]) =>
  products.length > 0 ? Math.max(...products.map((p) => p.id)) + 1 : 1;

const stockBadge = (stock: number): { label: string; color: string } => {
  if (stock === 0) return { label: "Out of stock", color: "#dc2626" };
  if (stock < 10) return { label: "Low stock", color: "#d97706" };
  return { label: "In stock", color: "#16a34a" };
};

// ─── Empty Form ───────────────────────────────────────────────────────────────
const EMPTY_FORM = { name: "", category: CATEGORIES[0], price: "", stock: "", sku: "" };

// ─── Main Component ───────────────────────────────────────────────────────────
export default function App() {
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [modal, setModal] = useState<ModalMode>(null);
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<typeof EMPTY_FORM>>({});
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  // ── Derived ────────────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return products
      .filter((p) => {
        const q = search.toLowerCase();
        return (
          (p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)) &&
          (categoryFilter === "All" || p.category === categoryFilter)
        );
      })
      .sort((a, b) => {
        const av = a[sortField];
        const bv = b[sortField];
        if (typeof av === "string" && typeof bv === "string")
          return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
        return sortAsc ? (av as number) - (bv as number) : (bv as number) - (av as number);
      });
  }, [products, search, categoryFilter, sortField, sortAsc]);

  const totalValue = useMemo(
    () => products.reduce((sum, p) => sum + p.price * p.stock, 0),
    [products]
  );

  // ── Toast ──────────────────────────────────────────────────────────────────
  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── Sort ───────────────────────────────────────────────────────────────────
  const handleSort = (field: SortField) => {
    if (field === sortField) setSortAsc(!sortAsc);
    else { setSortField(field); setSortAsc(true); }
  };

  // ── Open Modal ─────────────────────────────────────────────────────────────
  const openAdd = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setEditTarget(null);
    setModal("add");
  };

  const openEdit = (p: Product) => {
    setForm({ name: p.name, category: p.category, price: String(p.price), stock: String(p.stock), sku: p.sku });
    setErrors({});
    setEditTarget(p);
    setModal("edit");
  };

  const closeModal = () => { setModal(null); setEditTarget(null); };

  // ── Validate ───────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const e: Partial<typeof EMPTY_FORM> = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.sku.trim()) e.sku = "SKU is required";
    if (isNaN(Number(form.price)) || Number(form.price) < 0) e.price = "Valid price required";
    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) e.stock = "Valid stock required";
    // Unique SKU check
    const skuConflict = products.find(
      (p) => p.sku.toLowerCase() === form.sku.toLowerCase() && p.id !== editTarget?.id
    );
    if (skuConflict) e.sku = "SKU already exists";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = () => {
    if (!validate()) return;
    if (modal === "add") {
      const newProduct: Product = {
        id: nextId(products),
        name: form.name.trim(),
        category: form.category,
        price: parseFloat(form.price),
        stock: parseInt(form.stock),
        sku: form.sku.trim().toUpperCase(),
        createdAt: new Date().toISOString().split("T")[0],
      };
      setProducts([...products, newProduct]);
      showToast(`"${newProduct.name}" added successfully`);
    } else if (modal === "edit" && editTarget) {
      setProducts(products.map((p) =>
        p.id === editTarget.id
          ? { ...p, name: form.name.trim(), category: form.category, price: parseFloat(form.price), stock: parseInt(form.stock), sku: form.sku.trim().toUpperCase() }
          : p
      ));
      showToast(`"${form.name}" updated`);
    }
    closeModal();
  };

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = (id: number) => {
    const p = products.find((x) => x.id === id);
    setProducts(products.filter((x) => x.id !== id));
    setDeleteConfirm(null);
    showToast(`"${p?.name}" deleted`, "error");
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ fontFamily: "'Inter', 'Helvetica Neue', sans-serif", minHeight: "100vh", background: "#0f0f11", color: "#e8e6e0", padding: "32px 24px" }}>

      {/* ── Toast ─────────────────────────────────────────────────── */}
      {toast && (
        <div style={{
          position: "fixed", top: 24, right: 24, zIndex: 999,
          background: toast.type === "success" ? "#16a34a" : "#dc2626",
          color: "#fff", padding: "12px 20px", borderRadius: 10, fontSize: 14,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)", animation: "none",
          maxWidth: 320,
        }}>
          {toast.msg}
        </div>
      )}

      {/* ── Header ────────────────────────────────────────────────── */}
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 600, letterSpacing: "-0.5px", color: "#f5f3ec" }}>
              Product Inventory
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 14, color: "#7a7870" }}>
              {products.length} products · Total value: ${totalValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
          </div>
          <button onClick={openAdd} style={{
            background: "#6C5CE7", color: "#fff", border: "none", borderRadius: 10,
            padding: "10px 20px", fontSize: 14, fontWeight: 500, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 8,
          }}>
            + Add Product
          </button>
        </div>

        {/* ── Stats ─────────────────────────────────────────────────── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, marginBottom: 28 }}>
          {[
            { label: "Total Products", value: products.length, color: "#6C5CE7" },
            { label: "Low Stock", value: products.filter((p) => p.stock > 0 && p.stock < 10).length, color: "#d97706" },
            { label: "Out of Stock", value: products.filter((p) => p.stock === 0).length, color: "#dc2626" },
            { label: "Categories", value: new Set(products.map((p) => p.category)).size, color: "#16a34a" },
          ].map((s) => (
            <div key={s.label} style={{ background: "#18181c", borderRadius: 12, padding: "18px 20px", border: "1px solid #2a2a30" }}>
              <div style={{ fontSize: 26, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 13, color: "#7a7870", marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── Filters ───────────────────────────────────────────────── */}
        <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
          <input
            placeholder="Search by name, SKU, category…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1, minWidth: 220, background: "#18181c", border: "1px solid #2a2a30",
              borderRadius: 8, padding: "9px 14px", color: "#e8e6e0", fontSize: 14, outline: "none",
            }}
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            style={{
              background: "#18181c", border: "1px solid #2a2a30", borderRadius: 8,
              padding: "9px 14px", color: "#e8e6e0", fontSize: 14, outline: "none",
            }}
          >
            <option>All</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>

        {/* ── Table ─────────────────────────────────────────────────── */}
        <div style={{ background: "#18181c", borderRadius: 14, border: "1px solid #2a2a30", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#111114", borderBottom: "1px solid #2a2a30" }}>
                {(["name", "category", "sku", "price", "stock"] as const).map((field) => (
                  <th
                    key={field}
                    onClick={() => field !== "sku" && handleSort(field as SortField)}
                    style={{
                      padding: "14px 16px", textAlign: "left", fontSize: 12, fontWeight: 500,
                      color: "#7a7870", textTransform: "uppercase", letterSpacing: "0.8px",
                      cursor: field !== "sku" ? "pointer" : "default",
                      userSelect: "none",
                    }}
                  >
                    {field} {field !== "sku" && sortField === field ? (sortAsc ? "↑" : "↓") : ""}
                  </th>
                ))}
                <th style={{ padding: "14px 16px", textAlign: "right", fontSize: 12, fontWeight: 500, color: "#7a7870", textTransform: "uppercase", letterSpacing: "0.8px" }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 48, textAlign: "center", color: "#4a4a50", fontSize: 15 }}>
                    No products found
                  </td>
                </tr>
              ) : (
                filtered.map((p, i) => {
                  const badge = stockBadge(p.stock);
                  return (
                    <tr
                      key={p.id}
                      style={{
                        borderBottom: i < filtered.length - 1 ? "1px solid #1e1e24" : "none",
                        transition: "background 0.15s",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "#1e1e24")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      <td style={{ padding: "14px 16px", fontSize: 14, color: "#f0ede8", fontWeight: 500 }}>{p.name}</td>
                      <td style={{ padding: "14px 16px" }}>
                        <span style={{
                          fontSize: 12, background: "#23232a", color: "#a09e98",
                          borderRadius: 6, padding: "3px 8px", fontWeight: 500,
                        }}>
                          {p.category}
                        </span>
                      </td>
                      <td style={{ padding: "14px 16px", fontSize: 13, color: "#6a6860", fontFamily: "monospace" }}>{p.sku}</td>
                      <td style={{ padding: "14px 16px", fontSize: 14, color: "#c2bfb8" }}>
                        ${p.price.toFixed(2)}
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <span style={{
                          fontSize: 12, color: badge.color,
                          background: badge.color + "20",
                          borderRadius: 6, padding: "3px 8px", fontWeight: 500,
                        }}>
                          {p.stock} · {badge.label}
                        </span>
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right" }}>
                        <button
                          onClick={() => openEdit(p)}
                          style={{
                            background: "transparent", border: "1px solid #2e2e38", color: "#a09e98",
                            borderRadius: 7, padding: "5px 12px", fontSize: 12, cursor: "pointer", marginRight: 6,
                          }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(p.id)}
                          style={{
                            background: "transparent", border: "1px solid #3a1a1a", color: "#dc2626",
                            borderRadius: 7, padding: "5px 12px", fontSize: 12, cursor: "pointer",
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <p style={{ marginTop: 12, fontSize: 12, color: "#4a4a50", textAlign: "right" }}>
          Showing {filtered.length} of {products.length} products
        </p>
      </div>

      {/* ── Add / Edit Modal ──────────────────────────────────────── */}
      {modal && (
        <div
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex",
            alignItems: "center", justifyContent: "center", zIndex: 100, padding: 24,
          }}
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div style={{
            background: "#18181c", borderRadius: 16, padding: "28px 32px",
            width: "100%", maxWidth: 480, border: "1px solid #2a2a30",
          }}>
            <h2 style={{ margin: "0 0 22px", fontSize: 20, fontWeight: 600, color: "#f0ede8" }}>
              {modal === "add" ? "Add Product" : "Edit Product"}
            </h2>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {/* Name */}
              <div style={{ gridColumn: "1 / -1" }}>
                <Label>Product Name</Label>
                <Input value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g. Wireless Mouse" error={errors.name} />
              </div>
              {/* SKU */}
              <div>
                <Label>SKU</Label>
                <Input value={form.sku} onChange={(v) => setForm({ ...form, sku: v })} placeholder="e.g. EL-004" error={errors.sku} />
              </div>
              {/* Category */}
              <div>
                <Label>Category</Label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  style={inputStyle}
                >
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              {/* Price */}
              <div>
                <Label>Price ($)</Label>
                <Input value={form.price} onChange={(v) => setForm({ ...form, price: v })} placeholder="0.00" error={errors.price} type="number" />
              </div>
              {/* Stock */}
              <div>
                <Label>Stock</Label>
                <Input value={form.stock} onChange={(v) => setForm({ ...form, stock: v })} placeholder="0" error={errors.stock} type="number" />
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 26, justifyContent: "flex-end" }}>
              <button onClick={closeModal} style={{
                background: "transparent", border: "1px solid #2e2e38", color: "#7a7870",
                borderRadius: 8, padding: "9px 18px", fontSize: 14, cursor: "pointer",
              }}>
                Cancel
              </button>
              <button onClick={handleSubmit} style={{
                background: "#6C5CE7", color: "#fff", border: "none",
                borderRadius: 8, padding: "9px 22px", fontSize: 14, fontWeight: 500, cursor: "pointer",
              }}>
                {modal === "add" ? "Add Product" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirm ────────────────────────────────────────── */}
      {deleteConfirm !== null && (
        <div
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex",
            alignItems: "center", justifyContent: "center", zIndex: 100, padding: 24,
          }}
        >
          <div style={{
            background: "#18181c", borderRadius: 16, padding: "28px 32px",
            width: "100%", maxWidth: 380, border: "1px solid #3a1a1a", textAlign: "center",
          }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🗑️</div>
            <h2 style={{ margin: "0 0 8px", fontSize: 18, color: "#f0ede8" }}>Delete product?</h2>
            <p style={{ margin: "0 0 24px", fontSize: 14, color: "#7a7870" }}>
              "{products.find((p) => p.id === deleteConfirm)?.name}" will be permanently removed.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button onClick={() => setDeleteConfirm(null)} style={{
                background: "transparent", border: "1px solid #2e2e38", color: "#7a7870",
                borderRadius: 8, padding: "9px 20px", fontSize: 14, cursor: "pointer",
              }}>
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteConfirm)} style={{
                background: "#dc2626", color: "#fff", border: "none",
                borderRadius: 8, padding: "9px 20px", fontSize: 14, fontWeight: 500, cursor: "pointer",
              }}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box",
  background: "#111114", border: "1px solid #2a2a30",
  borderRadius: 8, padding: "9px 12px", color: "#e8e6e0",
  fontSize: 14, outline: "none",
};

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ display: "block", fontSize: 12, color: "#7a7870", marginBottom: 6, fontWeight: 500 }}>
      {children}
    </label>
  );
}

function Input({
  value, onChange, placeholder, error, type = "text",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  type?: string;
}) {
  return (
    <>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          ...inputStyle,
          borderColor: error ? "#dc2626" : "#2a2a30",
        }}
      />
      {error && <p style={{ margin: "4px 0 0", fontSize: 11, color: "#dc2626" }}>{error}</p>}
    </>
  );
}