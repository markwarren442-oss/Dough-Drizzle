"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, Product, Order } from "@/context/StoreContext";
import CustomizeModal from "@/components/CustomizeModal";
import styles from "./customer.module.css";

const CATEGORIES = ["All", "cookie", "muffin", "brownie", "cinnamon-roll"] as const;
const CATEGORY_LABELS: Record<string, string> = {
  All: "🍽️ All",
  cookie: "🍪 Cookies",
  muffin: "🧁 Muffins",
  brownie: "🟫 Brownies",
  "cinnamon-roll": "🌀 Cinnamon Rolls",
};

// ── Item price helper (mirrors StoreContext cartTotal logic) ──────────────────
const getItemLineTotal = (item: Order["items"][0]) => {
  const sizeAdj = item.size === "Large" ? 20 : item.size === "Small" ? -10 : 0;
  const addOnTotal = Array.isArray(item.addOns)
    ? item.addOns.reduce((a, b) => a + (Number(b?.price) || 0), 0)
    : 0;
  return ((item.product?.basePrice ?? 0) + sizeAdj + addOnTotal) * (item.quantity || 1);
};

export default function CustomerPage() {
  const router = useRouter();
  const { state, toggleCart, cartCount, setUsername, clearUsername } = useStore();
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);

  // Username entry states
  const [usernameInput, setUsernameInput] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [lookupMode, setLookupMode] = useState(false);

  const filtered = state.products.filter(
    (p) => p.available && (activeCategory === "All" || p.category === activeCategory)
  );

  // Show orders for current user by username, phone number, or messenger
  const myOrders = state.username
    ? state.orders.filter((o) => {
        const u = state.username?.toLowerCase() || "";
        const uDigits = u.replace(/\D/g, "");
        if (o.username && o.username.toLowerCase() === u) return true;
        if (o.customerName && o.customerName.toLowerCase() === u) return true;
        if (o.phone) {
          const pDigits = o.phone.replace(/\D/g, "");
          if (uDigits.length >= 7 && (pDigits.includes(uDigits) || uDigits.includes(pDigits))) return true;
        }
        if (o.messenger && o.messenger.toLowerCase() === u) return true;
        return false;
      })
    : [];

  // ── Username Entry Screen ──────────────────────────────────────────────────
  if (!state.username) {
    const handleNewUser = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = usernameInput.trim();
      if (!trimmed) { setUsernameError("Please enter a username."); return; }
      if (trimmed.length < 2) { setUsernameError("Username must be at least 2 characters."); return; }
      if (trimmed.length > 20) { setUsernameError("Username must be 20 characters or less."); return; }
      if (!/^[a-zA-Z0-9_.@ ]+$/.test(trimmed)) {
        setUsernameError("Only letters, numbers, spaces, dots, @ and underscores are allowed.");
        return;
      }
      if (trimmed === "Kimbo@aljun") { router.push("/admin"); return; }
      setUsername(trimmed);
    };

    const handleLookup = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = usernameInput.trim();
      if (!trimmed) { setUsernameError("Please enter your username, phone number, or Messenger name."); return; }
      if (trimmed === "Kimbo@aljun") { router.push("/admin"); return; }

      const clean = trimmed.toLowerCase();
      const cleanDigits = trimmed.replace(/\D/g, "");

      const matchedOrder = state.orders.find((o) => {
        if (o.username && o.username.toLowerCase() === clean) return true;
        if (o.phone) {
          const orderPhoneDigits = o.phone.replace(/\D/g, "");
          if (cleanDigits.length >= 7 && (orderPhoneDigits.includes(cleanDigits) || cleanDigits.includes(orderPhoneDigits))) return true;
          if (o.phone.toLowerCase().includes(clean)) return true;
        }
        if (o.messenger) {
          const cleanOM = o.messenger.toLowerCase().replace(/^(https?:\/\/)?(www\.)?(facebook\.com\/|m\.me\/)/, "").replace(/[@/]/g, "").trim();
          const cleanIM = clean.replace(/^(https?:\/\/)?(www\.)?(facebook\.com\/|m\.me\/)/, "").replace(/[@/]/g, "").trim();
          if (cleanOM && cleanIM && (cleanOM === cleanIM || cleanOM.includes(cleanIM) || cleanIM.includes(cleanOM))) return true;
          if (o.messenger.toLowerCase() === clean) return true;
        }
        if (o.customerName && o.customerName.toLowerCase() === clean) return true;
        return false;
      });

      if (!matchedOrder) {
        setUsernameError("No orders found matching that username, phone number, or Messenger name. Please check spelling or create a new username!");
        return;
      }
      const userToSet = matchedOrder.username && matchedOrder.username !== "guest"
        ? matchedOrder.username
        : matchedOrder.customerName || trimmed;
      setUsername(userToSet);
    };

    return (
      <div className={styles.page} style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px" }}>
        <div className={styles.usernameCard}>
          <div className={styles.usernameLogoWrap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Dough & Drizzle" className={styles.usernameLogoImg} />
          </div>
          <h1 className={styles.usernameTitle}>Dough &amp; Drizzle</h1>
          <p className={styles.usernameSub}>Homemade with love ✨</p>

          <div className={styles.usernameTabRow}>
            <button
              className={`${styles.usernameTab} ${!lookupMode ? styles.usernameTabActive : ""}`}
              onClick={() => { setLookupMode(false); setUsernameError(""); setUsernameInput(""); }}
              id="tab-new-user"
            >👋 New Here</button>
            <button
              className={`${styles.usernameTab} ${lookupMode ? styles.usernameTabActive : ""}`}
              onClick={() => { setLookupMode(true); setUsernameError(""); setUsernameInput(""); }}
              id="tab-returning"
            >🔍 Returning Customer</button>
          </div>

          {!lookupMode ? (
            <form onSubmit={handleNewUser} className={styles.usernameForm}>
              <p className={styles.usernameDesc}>Choose a <strong>username</strong> so you can track your orders anytime you come back! 🍪</p>
              <div className={styles.usernameInputWrap}>
                <span className={styles.usernameAt}>@</span>
                <input className={styles.usernameInput} type="text" placeholder="e.g. maria_santos"
                  value={usernameInput} onChange={(e) => { setUsernameInput(e.target.value); setUsernameError(""); }}
                  maxLength={20} autoFocus id="new-username-input" />
              </div>
              {usernameError && <p className={styles.usernameError}>{usernameError}</p>}
              <p className={styles.usernameHint}>Letters, numbers, spaces, dots, underscores · Max 20 chars</p>
              <button type="submit" className={styles.usernameBtn} id="create-username-btn">Start Shopping 🛍️</button>
            </form>
          ) : (
            <form onSubmit={handleLookup} className={styles.usernameForm}>
              <p className={styles.usernameDesc}>Enter your <strong>username</strong>, <strong>phone number</strong>, or <strong>Messenger name</strong> to find your orders 📦</p>
              <div className={styles.usernameInputWrap}>
                <span className={styles.usernameAt}>🔍</span>
                <input className={styles.usernameInput} type="text" placeholder="Username, phone #, or Messenger"
                  value={usernameInput} onChange={(e) => { setUsernameInput(e.target.value); setUsernameError(""); }}
                  maxLength={60} autoFocus id="lookup-username-input" />
              </div>
              {usernameError && <p className={styles.usernameError}>{usernameError}</p>}
              <p className={styles.usernameHint}>💡 Forgot your username? Enter your phone number or Facebook/Messenger name!</p>
              <button type="submit" className={styles.usernameBtn} id="lookup-username-btn">Find My Orders 🔍</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ── Full Receipt Page ──────────────────────────────────────────────────────
  if (selectedReceiptOrder) {
    const ord = selectedReceiptOrder;
    const orderDate = ord.createdAt ? new Date(ord.createdAt) : null;
    const isValidDate = orderDate && !isNaN(orderDate.getTime());
    const dateStr = isValidDate
      ? orderDate.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" })
      : "Recent";
    const timeStr = isValidDate
      ? orderDate.toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })
      : "";

    return (
      <div className={styles.page} style={{ minHeight: "100vh", padding: "0 0 80px", background: "#fdf5f7" }}>
        {/* Sticky header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "#fff", borderBottom: "1px solid #fce4ec", position: "sticky", top: 0, zIndex: 10 }}>
          <button
            onClick={() => setSelectedReceiptOrder(null)}
            style={{ background: "none", border: "none", fontSize: "14px", color: "var(--pink-deep)", fontWeight: 700, cursor: "pointer", padding: "6px 0" }}
          >← Back to Orders</button>
          <span style={{ fontWeight: 800, fontSize: "14px", color: "#3d2b1f" }}>🧾 Order Receipt</span>
          <button
            onClick={() => window.print()}
            style={{ background: "none", border: "none", fontSize: "13px", color: "var(--pink-deep)", fontWeight: 700, cursor: "pointer", padding: "6px 0" }}
          >🖨️ Print</button>
        </div>

        <div id="receipt-printable-area" style={{ maxWidth: 480, margin: "16px auto", background: "#fff", borderRadius: "20px", border: "1px solid #fce4ec", padding: "20px 18px", boxShadow: "0 4px 20px rgba(232,121,168,0.12)" }}>
          {/* Brand */}
          <div style={{ textAlign: "center", marginBottom: "12px" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Dough & Drizzle" style={{ width: "52px", height: "52px", borderRadius: "50%", margin: "0 auto 6px", display: "block" }} />
            <h2 style={{ margin: "0 0 2px", fontSize: "17px", fontFamily: "Pacifico, cursive", color: "var(--pink-deep)" }}>Dough &amp; Drizzle</h2>
            <p style={{ margin: "0 0 2px", fontSize: "11px", color: "#888" }}>Fresh Homemade Bakery Treats</p>
            <p style={{ margin: 0, fontSize: "10px", color: "#aaa" }}>Bulalacao &amp; Roxas, Oriental Mindoro</p>
          </div>

          <hr style={{ border: "none", borderTop: "1px dashed #f5c0d8", margin: "10px 0" }} />

          {/* Order meta */}
          <div style={{ fontSize: "12px", color: "#555", display: "flex", flexDirection: "column", gap: "4px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#888" }}>Order #:</span>
              <strong style={{ color: "var(--pink-deep)" }}>{ord.orderNumber || ord.id}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#888" }}>Date:</span>
              <span>{dateStr}{timeStr ? ` · ${timeStr}` : ""}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#888" }}>Status:</span>
              <strong style={{ color: ord.status === "Pending" ? "#b7791f" : ord.status === "Confirmed" ? "#0277bd" : ord.status === "Out for Delivery" ? "#00796b" : ord.status === "Delivered" ? "#2e7d32" : "#c62828" }}>
                {ord.status === "Pending" && "⏳ "}
                {ord.status === "Confirmed" && "📅 "}
                {ord.status === "Out for Delivery" && "🛵 "}
                {ord.status === "Delivered" && "✅ "}
                {ord.status === "Cancelled" && "❌ "}
                {ord.status}
              </strong>
            </div>
            {ord.deliveryDate && ord.deliveryTime && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#888" }}>Scheduled Delivery:</span>
                <strong style={{ color: "#0277bd" }}>{ord.deliveryDate} @ {ord.deliveryTime}</strong>
              </div>
            )}
          </div>

          <hr style={{ border: "none", borderTop: "1px dashed #f5c0d8", margin: "10px 0" }} />

          {/* Customer details */}
          <div style={{ fontSize: "11.5px", color: "#555", display: "flex", flexDirection: "column", gap: "3px", marginBottom: "8px" }}>
            <strong style={{ fontSize: "10px", textTransform: "uppercase", color: "#aaa", letterSpacing: "0.5px" }}>Customer Details</strong>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#888" }}>Name:</span><strong>{ord.customerName}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#888" }}>Phone:</span><span>{ord.phone}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#888" }}>Messenger:</span><span style={{ color: "#0066cc", fontWeight: 600 }}>{ord.messenger}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#888" }}>Area:</span><span>{ord.municipality}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#888" }}>Address:</span><span style={{ textAlign: "right", maxWidth: "60%", wordBreak: "break-word" }}>{ord.barangayStreet}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#888" }}>Payment:</span><strong>{ord.paymentMethod}</strong></div>
          </div>

          <hr style={{ border: "none", borderTop: "1px dashed #f5c0d8", margin: "10px 0" }} />

          {/* Items */}
          <div style={{ fontSize: "11.5px", color: "#444", marginBottom: "8px" }}>
            <strong style={{ fontSize: "10px", textTransform: "uppercase", color: "#aaa", letterSpacing: "0.5px" }}>Items Ordered ({(ord.items || []).length})</strong>
            <div style={{ display: "flex", flexDirection: "column", gap: "7px", marginTop: "6px" }}>
              {(ord.items || []).map((item, idx) => (
                <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", paddingBottom: "6px", borderBottom: "1px dashed #fce4ec" }}>
                  <div>
                    <strong>{item.quantity}x {item.product?.name || "Bakery Item"}</strong>
                    <div style={{ fontSize: "10.5px", color: "#888", marginTop: "1px" }}>{item.size}{item.flavor ? ` · ${item.flavor}` : ""}</div>
                    {item.addOns && item.addOns.length > 0 && <div style={{ fontSize: "10px", color: "#aaa" }}>+ {item.addOns.map((a) => a.label).join(", ")}</div>}
                    {item.specialNote && <div style={{ fontSize: "10px", color: "#c08060", fontStyle: "italic" }}>Note: &ldquo;{item.specialNote}&rdquo;</div>}
                  </div>
                  <span style={{ fontWeight: 700, color: "#3d2b1f", whiteSpace: "nowrap" }}>₱{getItemLineTotal(item)}</span>
                </div>
              ))}
            </div>
          </div>

          <hr style={{ border: "none", borderTop: "1px dashed #f5c0d8", margin: "10px 0" }} />

          {/* Totals */}
          <div style={{ fontSize: "12px", color: "#555", display: "flex", flexDirection: "column", gap: "4px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#888" }}>Items Subtotal:</span><span>₱{ord.subtotal || 0}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#888" }}>Delivery Fee ({ord.municipality ? ord.municipality.split(",")[0] : "Local"}):</span><span>₱{ord.deliveryFee || 0}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "6px", paddingTop: "6px", borderTop: "2px dashed #f8b4c8" }}>
              <strong style={{ fontSize: "14px", color: "var(--pink-deep)" }}>GRAND TOTAL:</strong>
              <strong style={{ fontSize: "16px", color: "var(--pink-deep)" }}>₱{ord.total || 0}</strong>
            </div>
          </div>

          {ord.specialInstructions && (
            <div style={{ marginTop: "8px", padding: "8px 10px", background: "#fffdf0", borderRadius: "8px", fontSize: "11px", color: "#b7791f", fontStyle: "italic", border: "1px dashed #ffeaa7" }}>
              📝 Note: &ldquo;{ord.specialInstructions}&rdquo;
            </div>
          )}
          {ord.adminNotes && (
            <div style={{ marginTop: "6px", padding: "8px 10px", background: "#f0f8e8", borderRadius: "8px", fontSize: "11px", color: "#4a7c59", border: "1px dashed #c3e6cb" }}>
              🧁 Baker Notes: {ord.adminNotes}
            </div>
          )}

          <hr style={{ border: "none", borderTop: "1px dashed #f5c0d8", margin: "12px 0" }} />

          <div style={{ textAlign: "center", fontSize: "11px", color: "#888" }}>
            <p style={{ margin: "0 0 2px" }}>✨ Freshly baked with love 💕</p>
            <p style={{ margin: 0, fontWeight: 700, color: "var(--pink-deep)" }}>Thank you for your order!</p>
          </div>
        </div>

        <div style={{ maxWidth: 480, margin: "12px auto", padding: "0 16px" }}>
          <button
            onClick={() => window.print()}
            style={{ width: "100%", background: "linear-gradient(135deg, #f8b4c8, #d4a5c9)", color: "#fff", border: "none", borderRadius: "14px", padding: "13px 20px", fontSize: "14px", fontWeight: 800, cursor: "pointer" }}
          >🖨️ Print / Save Receipt</button>
        </div>
      </div>
    );
  }

  // ── Main Shop View ─────────────────────────────────────────────────────────
  return (
    <div className={styles.page}>
      {/* Hero Header */}
      <header className={styles.header}>
        <div className={styles.headerBg} />
        <div className={styles.headerContent}>
          <div className={styles.logo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Dough & Drizzle" className={styles.logoImg} />
            <div>
              <h1 className={styles.logoTitle}>Dough &amp; Drizzle</h1>
              <p className={styles.logoSub}>Homemade with love ✨</p>
            </div>
          </div>
          <button className={styles.cartBtn} onClick={() => toggleCart(true)} id="cart-button">
            🛍️
            {cartCount > 0 && <span className={styles.cartBadge}>{cartCount}</span>}
          </button>
        </div>

        <div className={styles.hero}>
          <div className={styles.heroText}>
            <p className={styles.greeting}>Hello, <strong>@{state.username}</strong>! 👋</p>
            <h2 className={styles.heroTitle}>What sweet treat<br />are you craving? 🍪</h2>
            <p className={styles.heroSub}>Fresh baked daily, made with 💕</p>
          </div>
          <div className={styles.heroDecor}>
            <div className={styles.floatDot1} />
            <div className={styles.floatDot2} />
            <div className={styles.floatDot3} />
          </div>
        </div>
      </header>

      {/* Active Order Banner */}
      {myOrders.length > 0 && (
        <div className={styles.activeOrderBanner} onClick={() => setShowOrdersModal(true)} style={{ cursor: "pointer" }} id="customer-active-order-banner">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "24px" }}>
              {myOrders[0].status === "Pending" && "⏳"}
              {myOrders[0].status === "Confirmed" && "📅"}
              {myOrders[0].status === "Out for Delivery" && "🛵"}
              {myOrders[0].status === "Delivered" && "✅"}
              {myOrders[0].status === "Cancelled" && "❌"}
            </span>
            <div>
              <p style={{ margin: "0 0 2px", fontWeight: 800, fontSize: "13px", color: "#3d2b1f" }}>
                Order #{myOrders[0].orderNumber || myOrders[0].id} · <span style={{ color: "var(--pink-deep)" }}>{myOrders[0].status}</span>
              </p>
              <p style={{ margin: 0, fontSize: "11px", color: "#8a6d7a" }}>
                {myOrders[0].deliveryDate && myOrders[0].deliveryTime
                  ? `Delivery on ${myOrders[0].deliveryDate} at ${myOrders[0].deliveryTime}`
                  : "Awaiting kitchen delivery date & time schedule"}
              </p>
            </div>
          </div>
          <span style={{ fontSize: "12px", color: "var(--pink-deep)", fontWeight: 800 }}>View Details →</span>
        </div>
      )}

      {/* Category Filter */}
      <div className={styles.catWrap}>
        <div className={styles.categories}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`${styles.catBtn} ${activeCategory === cat ? styles.catBtnActive : ""}`}
              onClick={() => setActiveCategory(cat)}
            >{CATEGORY_LABELS[cat]}</button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      <main className={styles.main}>
        <p className={styles.sectionLabel}>
          {activeCategory === "All" ? "✨ All Sweet Treats" : CATEGORY_LABELS[activeCategory]}
          <span className={styles.productCount}> · {filtered.length} items</span>
        </p>

        {filtered.length === 0 && (
          <div className={styles.emptyState}>
            <div className={styles.emptyEmoji}>😔</div>
            <p>No items available in this category right now.</p>
          </div>
        )}

        <div className={styles.grid}>
          {filtered.map((product, i) => (
            <div key={product.id} className={styles.card} style={{ animationDelay: `${i * 0.07}s` }}>
              {product.tag && (
                <span className={`${styles.cardTag} tag tag-${product.tagColor}`}>{product.tag}</span>
              )}
              <div className={styles.cardMedia}>
                {product.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.imageUrl} alt={product.name} className={styles.cardImg} />
                ) : (
                  <span className={styles.cardEmoji}>{product.emoji}</span>
                )}
              </div>
              <div className={styles.cardBody}>
                <h3 className={styles.cardName}>{product.name}</h3>
                <p className={styles.cardDesc}>{product.description}</p>
                <div className={styles.cardFlavors}>
                  {product.flavors.slice(0, 3).map((f) => (
                    <span key={f} className={styles.flavorTag}>{f}</span>
                  ))}
                  {product.flavors.length > 3 && <span className={styles.flavorMore}>+{product.flavors.length - 3}</span>}
                </div>
                <div className={styles.cardFooter}>
                  <span className={styles.price}>₱{product.basePrice}</span>
                  <button className={styles.addBtn} onClick={() => setSelectedProduct(product)} id={`add-${product.id}`}>
                    + Customize
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Bottom Nav */}
      <nav className={styles.bottomNav}>
        <button className={`${styles.navBtn} ${!showOrdersModal ? styles.navBtnActive : ""}`} onClick={() => setShowOrdersModal(false)}>
          <span>🏠</span><span>Home</span>
        </button>
        <button className={styles.navBtn} onClick={() => toggleCart(true)}>
          <span>🛍️</span><span>Cart {cartCount > 0 && `(${cartCount})`}</span>
        </button>
        <button
          className={`${styles.navBtn} ${showOrdersModal ? styles.navBtnActive : ""}`}
          onClick={() => setShowOrdersModal(true)}
          id="customer-orders-nav-btn"
        >
          <span>📦</span><span>Orders {myOrders.length > 0 && `(${myOrders.length})`}</span>
        </button>
        <button className={styles.navBtn} onClick={() => clearUsername()} id="switch-user-btn" title={`Signed in as @${state.username}. Tap to switch.`}>
          <span>👤</span>
          <span>@{(state.username ?? "").slice(0, 6)}{(state.username?.length ?? 0) > 6 ? "…" : ""}</span>
        </button>
      </nav>

      {/* Customer Orders Modal */}
      {showOrdersModal && (
        <div className={styles.modalOverlay} onClick={() => setShowOrdersModal(false)}>
          <div className={styles.ordersModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Your Orders 📦</h2>
              <button className={styles.modalCloseBtn} onClick={() => setShowOrdersModal(false)}>✕</button>
            </div>

            <p style={{ fontSize: "12px", color: "#aaa", margin: "-4px 0 0", fontWeight: 600 }}>
              Signed in as <strong style={{ color: "#e879a8" }}>@{state.username}</strong>
            </p>

            {myOrders.length === 0 ? (
              <div style={{ textAlign: "center", padding: "32px 10px", color: "#8a6d7a" }}>
                <span style={{ fontSize: "48px" }}>🍪</span>
                <p style={{ fontWeight: 800, marginTop: 8, color: "#3d2b1f" }}>No orders placed yet!</p>
                <p style={{ fontSize: "12px", color: "#aaa" }}>Add your favorite treats to the cart and confirm your delivery to Bulalacao or Roxas!</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {myOrders.map((ord) => (
                  <div key={ord.id} style={{ background: "#fff9fb", border: "1.5px solid #fde8f2", borderRadius: "18px", padding: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
                    {/* Order header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "14px", color: "#3d2b1f" }}>#{ord.orderNumber || ord.id}</strong>
                      <span style={{
                        fontSize: "11px", fontWeight: 800, padding: "3px 10px", borderRadius: "999px",
                        background: ord.status === "Pending" ? "#fff3cd" : ord.status === "Confirmed" ? "#e1f5fe" : ord.status === "Out for Delivery" ? "#e0f2f1" : ord.status === "Delivered" ? "#e8f5e9" : "#ffebee",
                        color: ord.status === "Pending" ? "#856404" : ord.status === "Confirmed" ? "#0277bd" : ord.status === "Out for Delivery" ? "#00796b" : ord.status === "Delivered" ? "#2e7d32" : "#c62828",
                      }}>
                        {ord.status === "Pending" && "⏳ "}
                        {ord.status === "Confirmed" && "📅 "}
                        {ord.status === "Out for Delivery" && "🛵 "}
                        {ord.status === "Delivered" && "✅ "}
                        {ord.status === "Cancelled" && "❌ "}
                        {ord.status}
                      </span>
                    </div>

                    {/* Delivery notice */}
                    {ord.deliveryDate && ord.deliveryTime ? (
                      <div style={{ background: "#e1f5fe", padding: "8px 12px", borderRadius: "10px", fontSize: "12px", color: "#0277bd" }}>
                        📅 Scheduled Delivery: <strong>{ord.deliveryDate}</strong> at <strong>{ord.deliveryTime}</strong>
                      </div>
                    ) : (
                      <div style={{ background: "#fffdf0", padding: "8px 12px", borderRadius: "10px", fontSize: "12px", color: "#b7791f", border: "1px dashed #ffeaa7" }}>
                        ⏳ <strong>Awaiting kitchen schedule</strong>: The admin will notify you on Messenger (<strong>{ord.messenger}</strong>) with your delivery time!
                      </div>
                    )}

                    <div style={{ fontSize: "12px", color: "#555" }}>
                      <p style={{ margin: "2px 0" }}>📍 <strong>{ord.municipality}</strong> · {ord.barangayStreet}</p>
                      <p style={{ margin: "2px 0" }}>💬 Messenger: <strong>{ord.messenger}</strong></p>
                      <p style={{ margin: "2px 0" }}>💳 {ord.paymentMethod}</p>
                    </div>

                    {/* Items summary */}
                    <div style={{ borderTop: "1px dashed #fce4ec", paddingTop: "8px", fontSize: "12px", color: "#666" }}>
                      {ord.items.map((it, idx) => (
                        <div key={idx} style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>{it.quantity}x {it.product.name} ({it.size})</span>
                          <span>₱{getItemLineTotal(it)}</span>
                        </div>
                      ))}
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px", fontWeight: 800, color: "var(--pink-deep)", fontSize: "13px" }}>
                        <span>Total</span><span>₱{ord.total}</span>
                      </div>
                    </div>

                    {/* View Full Receipt */}
                    <button
                      onClick={() => { setShowOrdersModal(false); setSelectedReceiptOrder(ord); }}
                      style={{ background: "linear-gradient(135deg, #fce4ec, #f8b4c8)", border: "1px solid #f8b4c8", borderRadius: "12px", padding: "9px 14px", fontSize: "12.5px", fontWeight: 800, color: "var(--pink-deep)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", width: "100%" }}
                    >
                      🧾 View Full Receipt
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Customize Modal */}
      {selectedProduct && (
        <CustomizeModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
    </div>
  );
}
