import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, BadgeCheck, Banknote, Check, ChevronDown, Clock3,
  Heart, Leaf, MapPin, Menu as MenuIcon, Minus, Plus, QrCode, Search, ShoppingBag,
  ShoppingBasket, SlidersHorizontal, Sparkles, Star, Truck, X,
} from 'lucide-react'
import { normalizeImageUrl } from './imageUrl.js'
import {
  createOrder as createSupabaseOrder,
  fetchAvailableProducts,
  fetchOrderStatus,
  isSupabaseConfigured,
  supabase,
} from './supabase.js'

const foodPhoto = (id, width = 720) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`
const products = [
  { id: 'classic', name: 'Bakso Tempe Original', category: 'Bakso Tempe', price: 28000, rating: '4.9', badge: 'Terlaris', description: 'Bakso tempe kenyal dengan kuah kaldu rempah yang hangat.', image: foodPhoto('photo-1563245372-f21724e3856d'), color: 'mint' },
  { id: 'spicy', name: 'Bakso Tempe Mercon', category: 'Bakso Tempe', price: 32000, rating: '4.8', badge: 'Favorit', description: 'Sensasi pedas sambal rawit, bikin makan makin semangat.', image: foodPhoto('photo-1565299624946-b28f40a0ae38'), color: 'peach' },
  { id: 'ricebowl', name: 'Bowl Tempe Teriyaki', category: 'Rice Bowl', price: 35000, rating: '4.9', badge: 'Baru', description: 'Tempe panggang saus teriyaki, sayur segar, nasi hangat.', image: foodPhoto('photo-1512621776951-a57141f2eefd'), color: 'cream' },
  { id: 'soup', name: 'Sop Bakso Sehat', category: 'Bakso Tempe', price: 30000, rating: '4.7', badge: '', description: 'Semangkuk hangat bakso tempe, sayuran, dan kuah gurih.', image: foodPhoto('photo-1547592180-85f173990554'), color: 'lilac' },
  { id: 'sate', name: 'Sate Tempe Bumbu Kacang', category: 'Camilan', price: 24000, rating: '4.8', badge: '', description: 'Tempe bakar berbumbu dengan saus kacang khas rumahan.', image: foodPhoto('photo-1529042410759-befb1204b468'), color: 'mint' },
  { id: 'salad', name: 'Salad Segar Nusantara', category: 'Menu Sehat', price: 27000, rating: '4.6', badge: '', description: 'Sayur lokal renyah dengan dressing wijen yang ringan.', image: foodPhoto('photo-1512621776951-a57141f2eefd'), color: 'cream' },
  { id: 'es-teh', name: 'Es Teh Manis', category: 'Minuman', price: 3000, rating: '4.8', badge: '', description: 'Teh manis dingin, segar untuk menemani hidangan.', image: foodPhoto('photo-1556679343-c7306c1976bc'), color: 'cream' },
  { id: 'es-jeruk', name: 'Es Jeruk', category: 'Minuman', price: 5000, rating: '4.8', badge: '', description: 'Perasan jeruk segar disajikan dingin.', image: foodPhoto('photo-1600271886742-f049cd451bba'), color: 'peach' },
  { id: 'air-mineral', name: 'Air Mineral', category: 'Minuman', price: 3000, rating: '4.8', badge: '', description: 'Air mineral dalam kemasan, disajikan dingin.', image: foodPhoto('photo-1523362628745-0c100150b504'), color: 'mint' },
  { id: 'lemon-tea', name: 'Lemon Tea', category: 'Minuman', price: 6000, rating: '4.8', badge: '', description: 'Teh segar dengan rasa lemon yang ringan.', image: foodPhoto('photo-1556679343-c7306c1976bc'), color: 'cream' },
  { id: 'es-cokelat', name: 'Es Cokelat', category: 'Minuman', price: 8000, rating: '4.8', badge: '', description: 'Minuman cokelat dingin dengan rasa manis yang pas.', image: foodPhoto('photo-1577805947697-89e18249d767'), color: 'peach' },
  { id: 'kopi-susu', name: 'Kopi Susu', category: 'Minuman', price: 10000, rating: '4.8', badge: '', description: 'Perpaduan kopi dan susu yang nikmat disajikan dingin.', image: foodPhoto('photo-1461023058943-07fcbe16d735'), color: 'cream' },
  { id: 'jus-alpukat', name: 'Jus Alpukat', category: 'Minuman', price: 10000, rating: '4.8', badge: '', description: 'Jus alpukat lembut dan menyegarkan.', image: foodPhoto('photo-1546173159-315724a31696'), color: 'mint' },
]
const categories = ['Semua Menu', 'Bakso Tempe', 'Rice Bowl', 'Camilan', 'Menu Sehat', 'Minuman']
const currency = (amount) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount)
const qrisImageUrl = normalizeImageUrl('https://drive.google.com/file/d/1ICGxtv_v8qqOzrz2ve0qzw2ylYiH_kP8/view?usp=sharing')
const getAuthLinkType = () => {
  const hashParams = new URLSearchParams(window.location.hash.slice(1))
  const searchParams = new URLSearchParams(window.location.search)
  return hashParams.get('type') || searchParams.get('type')
}
const isRestaurantOpen = () => {
  const jakartaHour = (new Date().getUTCHours() + 7) % 24
  return jakartaHour >= 7 && jakartaHour < 14
}
const readStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

function Logo({ light = false }) {
  return <Link to="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="Vegie Ball, beranda">
    <span className="brand-mark"><span /><span /><span /></span>
    <span className="brand-name">vegie<span>ball</span><small>GOOD FOOD, GOOD MOOD</small></span>
  </Link>
}

function Header({ cartCount, openCart }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  const submitSearch = (event) => {
    event.preventDefault()
    navigate(`/menu${search ? `?q=${encodeURIComponent(search)}` : ''}`)
    setMobileOpen(false)
  }
  const navClass = ({ isActive }) => `nav-link${isActive ? ' nav-active' : ''}`
  return <>
    <div className="announcement"><Sparkles size={14} /> Makan enak, tetap baik untuk bumi <span className="announcement-dot">·</span><span>Menu plant-based, dibuat segar setiap hari</span></div>
    <header className="site-header">
      <div className="header-inner">
        <button className="icon-btn mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Buka navigasi"><MenuIcon size={22} /></button>
        <Logo />
        <nav className={`main-nav ${mobileOpen ? 'mobile-open' : ''}`}>
          <NavLink to="/" end className={navClass} onClick={() => setMobileOpen(false)}>Beranda</NavLink>
          <NavLink to="/menu" className={navClass} onClick={() => setMobileOpen(false)}>Menu</NavLink>
          <a className="nav-link" href="/#footer" onClick={() => setMobileOpen(false)}>Kontak</a>
          <form className="mobile-search" onSubmit={submitSearch}><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari menu..." /><button aria-label="Cari"><Search size={18} /></button></form>
        </nav>
        <div className="header-actions">
          <form className="header-search" onSubmit={submitSearch}>
            <Search size={17} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari menu favorit..." aria-label="Cari menu" />
            <button type="submit" className="search-submit" aria-label="Cari"><ArrowRight size={16} /></button>
          </form>
          <button className="cart-button" onClick={openCart} aria-label={`Keranjang, ${cartCount} item`}>
            <ShoppingBag size={19} /><span className="cart-label">Keranjang</span><span className="cart-count">{cartCount}</span>
          </button>
        </div>
      </div>
    </header>
  </>
}

function Footer() {
  return <footer className="footer" id="footer">
    <div className="footer-inner">
      <div className="footer-brand"><Logo light /><p>Lebih banyak kebaikan di setiap gigitan.<br />Plant-based, penuh rasa, dibuat sepenuh hati.</p><span className="copyright">© 2026 Vegie Ball. Dibuat dengan 💚</span></div>
      <div><h4>Jelajahi</h4><Link to="/menu">Semua Menu</Link><Link to="/pesanan">Cek Pesanan</Link></div>
      <div><h4>Pemesanan Online</h4><p>Pesan online 24 jam</p><span className="footer-open"><span /> Dapur buka 07.00–14.00 WIB</span></div>
      <div><h4>Lokasi & bantuan</h4><p>Dapur Vegie Ball: Lobby MIPA FKIP UST.</p><p>WhatsApp 0858-6115-0075 untuk pertanyaan dan pesanan.</p><a className="footer-contact" href="https://wa.me/6285861150075">Hubungi kami <ArrowRight size={15} /></a><Link className="admin-link" to="/admin">Masuk sebagai pemilik</Link></div>
    </div>
  </footer>
}

function ProductCard({ product, add, quantity = 0 }) {
  return <article className="product-card">
    <div className={`product-image ${product.color}`}>
      <img src={product.image} alt={product.name} loading="lazy" />
      {product.badge && <span className="product-badge">{product.badge === 'Terlaris' ? <Star size={12} fill="currentColor" /> : <Sparkles size={12} />}{product.badge}</span>}
      <button className="favorite-btn" aria-label={`Sukai ${product.name}`} onClick={(e) => e.currentTarget.classList.toggle('is-favorite')}><Heart size={17} /></button>
    </div>
    <div className="product-info">
      <div className="product-meta"><span>{product.category}</span><span className="rating"><Star size={13} fill="currentColor" /> {product.rating}</span></div>
      <h3>{product.name}</h3>
      <p>{product.description}</p>
      <div className="product-bottom"><strong>{currency(product.price)}</strong>
        {quantity ? <div className="added-pill"><Check size={14} /> Di keranjang</div> : <button className="add-btn" onClick={() => add(product)} aria-label={`Tambah ${product.name}`}><Plus size={17} /><span>Tambah</span></button>}
      </div>
    </div>
  </article>
}

function ProductGrid({ items, add, cart }) {
  if (!items.length) return <div className="empty-search"><span><Search size={24} /></span><h3>Menu belum ditemukan</h3><p>Coba kata kunci lain, atau lihat semua menu favorit kami.</p></div>
  return <div className="product-grid">{items.map((product) => <ProductCard key={product.id} product={product} add={add} quantity={cart[product.id] || 0} />)}</div>
}

function HomePage({ add, cart, menuProducts }) {
  return <>
    <main>
      <section className="hero page-width">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> 100% PLANT-BASED, 100% LEZAT</div>
          <h1>Bakso tempe,<br />rasa <em>juara.</em></h1>
          <p className="hero-description">Makanan baik nggak harus membosankan. Nikmati bakso tempe penuh rasa, dibuat segar dari bahan pilihan untuk hari yang lebih baik.</p>
          <div className="hero-actions"><Link className="btn-primary" to="/menu">Pesan sekarang <ArrowRight size={17} /></Link><Link className="btn-text" to="/menu">Lihat menu favorit <ArrowRight size={16} /></Link></div>
          <div className="hero-proof"><div className="avatar-stack"><span>🥬</span><span>🌱</span><span>💚</span></div><div><div className="proof-stars">★★★★★</div><small>Disukai pelanggan</small></div><span className="proof-divider" /><div className="proof-leaf"><Leaf size={17} /><small>100% nabati</small></div></div>
          <span className="hero-scribble">Rasa rumahan, bahan pilihan ♡</span>
        </div>
        <div className="hero-visual">
          <div className="hero-image-frame"><img src={foodPhoto('photo-1563245372-f21724e3856d', 1100)} alt="Semangkuk bakso tempe dengan sayuran segar" /></div>
          <div className="hero-sticker"><span>GOOD</span><strong>food</strong><span>GOOD MOOD</span><Heart size={15} fill="currentColor" /></div>
          <div className="hero-note"><span className="note-icon"><Leaf size={18} /></span><span><strong>Dibuat segar</strong><small>Setiap hari untukmu</small></span><BadgeCheck size={17} className="note-check" /></div>
          <span className="hero-sparkle sparkle-one">✳</span><span className="hero-sparkle sparkle-two">✳</span>
        </div>
      </section>

      <section className="benefit-strip page-width">
        <div><span className="benefit-icon"><Leaf size={19} /></span><span><strong>100% Plant-based</strong><small>Baik untuk kamu & bumi</small></span></div>
        <i />
        <div><span className="benefit-icon"><Sparkles size={18} /></span><span><strong>Fresh setiap hari</strong><small>Dimasak setelah dipesan</small></span></div>
        <i />
        <div><span className="benefit-icon"><Truck size={19} /></span><span><strong>Antar sampai rumah</strong><small>Kurir Vegie Ball sendiri</small></span></div>
        <i />
        <div><span className="benefit-icon"><Heart size={18} /></span><span><strong>Dibuat sepenuh hati</strong><small>Rasa rumahan, selalu</small></span></div>
      </section>

      <section className="featured-section page-width" id="menu-favorit">
        <div className="section-heading"><div><div className="eyebrow section-eyebrow">DARI DAPUR KAMI, UNTUK KAMU</div><h2>Menu yang bikin <em>jatuh hati</em></h2><p>Favorit semua orang, diracik dari bahan yang baik.</p></div><Link className="view-all" to="/menu">Lihat semua menu <ArrowRight size={16} /></Link></div>
        <ProductGrid items={menuProducts.slice(0, 3)} add={add} cart={cart} />
      </section>

      <section className="closing-cta page-width"><span className="cta-leaf"><Leaf size={24} /></span><div><h2>Lagi pengin yang enak?</h2><p>Menu favoritmu tinggal selangkah lagi.</p></div><Link to="/menu" className="btn-light">Pilih menu <ArrowRight size={17} /></Link><span className="cta-decoration">✳</span></section>
    </main>
    <Footer />
  </>
}

function MenuPage({ add, cart, menuProducts }) {
  const [params, setParams] = useSearchParams()
  const [active, setActive] = useState('Semua Menu')
  const [query, setQuery] = useState(params.get('q') || '')
  useEffect(() => { setQuery(params.get('q') || '') }, [params])
  const visible = useMemo(() => menuProducts.filter((p) => (active === 'Semua Menu' || p.category === active) && `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(query.toLowerCase())), [active, menuProducts, query])
  return <><main className="menu-page page-width">
    <div className="breadcrumb"><Link to="/">Beranda</Link><span>/</span><span>Menu</span></div>
    <section className="menu-intro"><div><div className="eyebrow section-eyebrow">DIBUAT SEGAR, SETIAP HARI</div><h1>Semua yang <em>baik</em><br />ada di sini.</h1><p>Pilih menu favoritmu. Semuanya plant-based, penuh rasa, dan siap bikin harimu lebih menyenangkan.</p></div><div className="menu-intro-art"><span>🌿</span><span>🥣</span><span>🌱</span></div></section>
    <div className="menu-controls">
      <div className="category-list">{categories.map((category) => <button key={category} className={`category-chip ${active === category ? 'selected' : ''}`} onClick={() => setActive(category)}>{category}</button>)}</div>
      <label className="catalog-search"><Search size={17} /><input value={query} onChange={(e) => { setQuery(e.target.value); setParams(e.target.value ? { q: e.target.value } : {}) }} placeholder="Cari menu..." /><SlidersHorizontal size={17} /></label>
    </div>
    <div className="catalog-summary"><span><strong>{visible.length}</strong> menu tersedia</span><button className="sort-button" onClick={() => setActive('Semua Menu')}>Rekomendasi <ChevronDown size={15} /></button></div>
    <ProductGrid items={visible} add={add} cart={cart} />
    <div className="menu-hours"><Clock3 size={18} /><span><strong>Pemesanan online 24 jam</strong> Pesan kapan saja, setiap hari</span><span className="open-indicator"><i /> Selalu tersedia</span></div>
  </main><Footer /></>
}

function CartDrawer({ open, onClose, cart, updateQuantity, menuProducts }) {
  const navigate = useNavigate()
  const items = menuProducts.filter((product) => cart[product.id])
  const subtotal = items.reduce((sum, product) => sum + product.price * cart[product.id], 0)
  if (!open) return null
  return <div className="drawer-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
    <aside className="cart-drawer" aria-label="Keranjang belanja">
      <div className="drawer-header"><div><span className="eyebrow section-eyebrow">PILIHAN ENAKMU</span><h2>Keranjang <span>({items.reduce((sum, p) => sum + cart[p.id], 0)})</span></h2></div><button className="icon-btn" onClick={onClose} aria-label="Tutup keranjang"><X size={21} /></button></div>
      {items.length ? <><div className="drawer-items">{items.map((product) => <div className="drawer-item" key={product.id}><img src={product.image} alt="" /><div className="drawer-item-info"><strong>{product.name}</strong><span>{currency(product.price)}</span><div className="quantity-control"><button onClick={() => updateQuantity(product.id, -1)} aria-label="Kurangi"><Minus size={13} /></button><span>{cart[product.id]}</span><button onClick={() => updateQuantity(product.id, 1)} aria-label="Tambah"><Plus size={13} /></button></div></div><strong className="line-total">{currency(product.price * cart[product.id])}</strong></div>)}</div><div className="drawer-total"><div><span>Subtotal</span><strong>{currency(subtotal)}</strong></div><small>Ongkir dihitung saat checkout</small><button className="btn-primary full-btn" onClick={() => { onClose(); navigate('/checkout') }}>Lanjut checkout <ArrowRight size={17} /></button><button className="continue-shopping" onClick={onClose}>Lanjut pilih menu</button></div></> : <div className="empty-cart"><span><ShoppingBasket size={26} /></span><h3>Keranjangmu masih kosong</h3><p>Yuk, temukan menu yang bikin harimu lebih enak.</p><Link className="btn-primary" to="/menu" onClick={onClose}>Jelajahi menu <ArrowRight size={16} /></Link></div>}
    </aside>
  </div>
}

function QrisPaymentPanel({ total }) {
  return <div className="qris-payment-panel">
    <img src={qrisImageUrl} alt="Kode pembayaran QRIS Vegie Ball" />
    <div className="qris-payment-copy">
      <strong>Bayar dengan QRIS</strong>
      <p>Pindai kode dengan mobile banking atau e-wallet, lalu bayar sesuai total pesanan.</p>
      <b>Total: {currency(total)}</b>
      <small>Setelah membayar, kirim bukti ke WhatsApp 0858-6115-0075.</small>
    </div>
  </div>
}

function CheckoutPage({ cart, clearCart, menuProducts, saveOrder, saveTracker }) {
  const navigate = useNavigate()
  const [fulfillment, setFulfillment] = useState('delivery')
  const [deliveryArea, setDeliveryArea] = useState('campus')
  const [payment, setPayment] = useState('cod')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const items = menuProducts.filter((product) => cart[product.id])
  const subtotal = items.reduce((sum, product) => sum + product.price * cart[product.id], 0)
  const deliveryFee = fulfillment === 'delivery' && deliveryArea === 'outside' ? 8000 : 0
  const placeOrder = async (event) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (!items.length) { setError('Keranjang masih kosong. Pilih menu terlebih dahulu.'); return }
    if (!data.get('name') || !data.get('phone') || (fulfillment === 'delivery' && !data.get('address'))) { setError('Lengkapi informasi pemesan dan alamat terlebih dahulu.'); return }
    setSubmitting(true)
    setError('')
    try {
      if (isSupabaseConfigured) {
        const order = await createSupabaseOrder({
          customerName: data.get('name'),
          customerPhone: data.get('phone'),
          address: data.get('address') || '',
          fulfillment,
          deliveryArea: fulfillment === 'delivery' ? deliveryArea : null,
          payment,
          items: items.map((product) => ({ id: product.id, quantity: cart[product.id] })),
        })
        saveTracker({ orderCode: order.order_code, trackingToken: order.tracking_token })
        clearCart()
        navigate(`/pesanan/${order.tracking_token}`)
        return
      }

      const id = `VB${Date.now().toString().slice(-6)}`
      const order = { id, items: items.map((p) => ({ ...p, quantity: cart[p.id] })), name: data.get('name'), phone: data.get('phone'), address: data.get('address') || '', fulfillment, deliveryArea: fulfillment === 'delivery' ? deliveryArea : null, payment, subtotal, deliveryFee, status: 'pending', createdAt: new Date().toISOString() }
      saveOrder(order)
      saveTracker({ orderCode: id, trackingToken: id })
      clearCart()
      navigate(`/pesanan/${id}`)
    } catch (submitError) {
      setError(submitError.message || 'Pesanan gagal disimpan. Silakan coba lagi.')
    } finally {
      setSubmitting(false)
    }
  }
  return <><main className="checkout-page page-width"><div className="breadcrumb"><Link to="/">Beranda</Link><span>/</span><span>Checkout</span></div><Link to="/menu" className="back-link"><ArrowLeft size={16} /> Kembali pilih menu</Link><h1>Satu langkah lagi<br />menuju <em>enak.</em></h1>
    <form className="checkout-layout" onSubmit={placeOrder}><div className="checkout-form">
      <section className="form-section"><div className="form-section-heading"><span className="step-number">01</span><div><h2>Informasi pemesan</h2><p>Kami akan menghubungimu lewat WhatsApp.</p></div></div><label className="field-label">Nama lengkap<input name="name" autoComplete="name" placeholder="Contoh: Dinda Putri" required /></label><label className="field-label">Nomor WhatsApp<input name="phone" type="tel" autoComplete="tel" placeholder="08xx xxxx xxxx" required /></label></section>
      <section className="form-section"><div className="form-section-heading"><span className="step-number">02</span><div><h2>Mau dinikmati di mana?</h2><p>Pilih cara paling nyaman untukmu.</p></div></div><div className="choice-row"><button type="button" className={`choice-card ${fulfillment === 'delivery' ? 'choice-selected' : ''}`} onClick={() => setFulfillment('delivery')}><Truck size={20} /><span><strong>Antar ke rumah</strong><small>Gratis di area kampus UST · luar kampus Rp8.000</small></span>{fulfillment === 'delivery' && <Check size={17} />}</button><button type="button" className={`choice-card ${fulfillment === 'pickup' ? 'choice-selected' : ''}`} onClick={() => setFulfillment('pickup')}><MapPin size={20} /><span><strong>Ambil sendiri</strong><small>Gratis · Waktu pengambilan dikonfirmasi via WhatsApp</small></span>{fulfillment === 'pickup' && <Check size={17} />}</button></div>{fulfillment === 'delivery' && <><div className="delivery-area-options" role="group" aria-label="Pilih area pengantaran"><button type="button" aria-pressed={deliveryArea === 'campus'} className={`payment-option ${deliveryArea === 'campus' ? 'choice-selected' : ''}`} onClick={() => setDeliveryArea('campus')}><MapPin size={17} /><span><strong>Di dalam kampus UST</strong><small>Gratis ongkir</small></span><span className="radio-dot" /></button><button type="button" aria-pressed={deliveryArea === 'outside'} className={`payment-option ${deliveryArea === 'outside' ? 'choice-selected' : ''}`} onClick={() => setDeliveryArea('outside')}><Truck size={17} /><span><strong>Di luar kampus</strong><small>Ongkir Rp8.000</small></span><span className="radio-dot" /></button></div><label className="field-label address-label">Alamat pengantaran<textarea name="address" placeholder="Nama gedung/ruangan, jalan, kecamatan, kota..." rows="3" required /></label></>}{fulfillment === 'pickup' && <div className="pickup-address"><MapPin size={17} /><span><strong>Dapur Vegie Ball</strong><small>Lobby MIPA FKIP UST · Buka 07.00–14.00 WIB</small></span></div>}</section>
      <section className="form-section"><div className="form-section-heading"><span className="step-number">03</span><div><h2>Pilih pembayaran</h2><p>Pembayaran aman, pilih yang kamu suka.</p></div></div><div className="payment-options"><button type="button" className={`payment-option ${payment === 'cod' ? 'choice-selected' : ''}`} onClick={() => setPayment('cod')}><Banknote size={19} /><span><strong>Bayar di tempat (COD)</strong><small>{fulfillment === 'delivery' ? 'Bayar tunai ke kurir saat pesanan tiba' : 'Bayar tunai saat mengambil pesanan'}</small></span><span className="radio-dot" /></button><button type="button" className={`payment-option ${payment === 'digital' ? 'choice-selected' : ''}`} onClick={() => setPayment('digital')}><QrCode size={19} /><span><strong>QRIS</strong><small>Pindai kode QR dengan mobile banking atau e-wallet</small></span><span className="radio-dot" /></button></div>{payment === 'digital' && <QrisPaymentPanel total={subtotal + deliveryFee} />}</section>
      {error && <div className="form-error">{error}</div>}
    </div><aside className="order-summary"><h2>Ringkasan pesanan</h2>{items.length ? <div className="summary-items">{items.map((p) => <div key={p.id}><span>{cart[p.id]}× {p.name}</span><strong>{currency(cart[p.id] * p.price)}</strong></div>)}</div> : <div className="summary-empty">Belum ada menu di keranjang. <Link to="/menu">Pilih menu</Link></div>}<div className="summary-line"><span>Subtotal</span><strong>{currency(subtotal)}</strong></div><div className="summary-line"><span>Ongkos kirim</span><strong>{deliveryFee ? currency(deliveryFee) : 'Gratis'}</strong></div><div className="summary-grand"><span>Total pembayaran</span><strong>{currency(subtotal + deliveryFee)}</strong></div><button className="btn-primary full-btn" type="submit" disabled={!items.length || submitting}>{submitting ? 'Menyimpan pesanan…' : 'Buat pesanan'} {!submitting && <ArrowRight size={17} />}</button><p className="secure-note"><BadgeCheck size={15} /> Tanpa perlu daftar atau masuk akun</p><div className="order-hours"><Clock3 size={15} /> Pesan online 24 jam. Pesanan di luar jam dapur diproses saat dapur buka (07.00–14.00 WIB).</div></aside></form>
  </main><Footer /></>
}

function OrderPage({ orders }) {
  const { orderId } = useParams()
  const localOrder = orders.find((item) => item.id === orderId)
  const [remoteOrder, setRemoteOrder] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    setLoading(true)
    setError('')
    setRemoteOrder(null)
    fetchOrderStatus(orderId)
      .then((data) => { if (active) setRemoteOrder(data) })
      .catch((statusError) => { if (active) setError(statusError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [orderId])

  const order = isSupabaseConfigured ? remoteOrder : localOrder
  const statusLabels = { pending: 'Menunggu konfirmasi', processing: 'Sedang diproses', completed: 'Selesai', cancelled: 'Dibatalkan' }
  const paymentMethod = order?.payment_method || order?.payment
  const paymentMethodLabels = { cod: 'Bayar di tempat (COD)', digital: 'QRIS', transfer: 'Transfer bank (pesanan lama)' }
  const paymentStatusLabel = order?.payment_status === 'verified'
    ? paymentMethod === 'cod' ? 'Sudah dibayar' : 'Terverifikasi'
    : order?.payment_status === 'rejected'
      ? 'Pembayaran belum diterima'
      : paymentMethod === 'cod'
        ? 'Bayar saat pesanan diterima/diambil'
        : paymentMethod === 'transfer' ? 'Menunggu verifikasi transfer' : 'Menunggu pembayaran QRIS'
  const total = order?.total ?? (order ? order.subtotal + order.deliveryFee : 0)
  const orderCode = order?.order_code || order?.id
  return <><main className="order-page page-width"><div className="breadcrumb"><Link to="/">Beranda</Link><span>/</span><span>Status pesanan</span></div><div className="order-card">
    {loading ? <div className="order-success"><span><Clock3 size={23} /></span><h1>Memuat status<br /><em>pesananmu…</em></h1><p>Mohon tunggu sebentar.</p></div>
      : error || !order ? <div className="order-success"><span><Search size={23} /></span><div className="eyebrow section-eyebrow">PESANAN TIDAK DITEMUKAN</div><h1>Belum ada detail<br /><em>untuk pesanan ini.</em></h1><p>{error || 'Periksa kembali tautan status pesananmu.'}</p><Link className="btn-primary order-retry" to="/pesanan">Coba cek pesanan <ArrowRight size={16} /></Link></div>
        : <><div className="order-success"><span><Check size={25} /></span><div className="eyebrow section-eyebrow">PESANAN TERSIMPAN</div><h1>Terima kasih!<br /><em>Pesananmu tercatat.</em></h1><p>Tim kami akan menghubungimu melalui WhatsApp untuk konfirmasi dan pembaruan pesanan.</p></div><div className="order-detail"><div><span>Nomor pesanan</span><strong>{orderCode}</strong></div><div><span>Status</span><strong className="status-pending"><i /> {statusLabels[order.status] || order.status}</strong></div><div><span>Metode pesanan</span><strong>{order.fulfillment === 'delivery' ? 'Antar ke rumah' : 'Ambil sendiri'}</strong></div><div><span>Metode pembayaran</span><strong>{paymentMethodLabels[paymentMethod] || 'Pembayaran'}</strong></div><div><span>Total pembayaran</span><strong>{currency(total)}</strong></div>{order.payment_status && <div><span>Status pembayaran</span><strong>{paymentStatusLabel}</strong></div>}</div>{paymentMethod === 'digital' && order.payment_status !== 'verified' && <QrisPaymentPanel total={total} />}<div className="order-next"><Clock3 size={19} /><span><strong>Selanjutnya</strong><small>Nomor pesanan dan statusnya tersimpan. Simpan tautan ini untuk mengecek pembaruan.</small></span></div><Link className="btn-primary" to="/menu">Kembali ke menu <ArrowRight size={16} /></Link></>}
  </div></main><Footer /></>
}

function OrderLookupPage({ trackers }) {
  const [orderCode, setOrderCode] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const submit = (event) => {
    event.preventDefault()
    const normalized = orderCode.trim().toUpperCase()
    const tracking = trackers.find((item) => item.orderCode.toUpperCase() === normalized)
    if (tracking) {
      navigate(`/pesanan/${encodeURIComponent(tracking.trackingToken)}`)
      return
    }
    setError('Nomor pesanan tidak ditemukan di perangkat ini. Gunakan tautan status dari halaman konfirmasi.')
  }
  return <><main className="order-page page-width"><div className="breadcrumb"><Link to="/">Beranda</Link><span>/</span><span>Cek pesanan</span></div><div className="order-card lookup-card"><div className="order-success"><span><Search size={23} /></span><div className="eyebrow section-eyebrow">PESANANMU, KAMI JAGA</div><h1>Cek status<br /><em>pesananmu.</em></h1><p>Masukkan nomor pesanan yang tertera pada konfirmasi setelah checkout.</p></div><form className="lookup-form" onSubmit={submit}><label className="field-label">Nomor pesanan<input value={orderCode} onChange={(event) => { setOrderCode(event.target.value); setError('') }} placeholder="Contoh: VB123456" required /></label>{error && <div className="form-error">{error}</div>}<button className="btn-primary full-btn" type="submit">Lihat status pesanan <ArrowRight size={16} /></button></form><Link className="continue-shopping" to="/menu">Belum pesan? Lihat menu</Link></div></main><Footer /></>
}

function AdminProductImageEditor({ product, busy, onSave }) {
  const [imageUrl, setImageUrl] = useState(product.image_url)
  const [previewStatus, setPreviewStatus] = useState('loading')
  const previewUrl = normalizeImageUrl(imageUrl)

  const saveImage = (event) => {
    event.preventDefault()
    if (previewStatus !== 'ready') return
    onSave(product.id, { image_url: previewUrl })
  }

  return <form className="admin-image-form" onSubmit={saveImage}>
    {previewUrl
      ? <img src={previewUrl} alt={`Pratinjau foto ${product.name}`} onLoad={() => setPreviewStatus('ready')} onError={() => setPreviewStatus('error')} />
      : <div className="admin-image-preview-empty">Pratinjau</div>}
    <input
      aria-label={`URL foto ${product.name}`}
      name="image_url"
      type="url"
      value={imageUrl}
      onChange={(event) => { setImageUrl(event.target.value); setPreviewStatus('loading') }}
      placeholder="https://.../foto.jpg"
      required
    />
    <button type="submit" disabled={busy || previewStatus !== 'ready'}>Simpan foto</button>
    <small className={previewStatus === 'error' ? 'admin-image-error' : ''}>
      {previewStatus === 'error'
        ? 'Gambar tidak dapat dimuat. Pastikan URL benar dan file Drive dapat diakses siapa saja yang memiliki tautan.'
        : previewStatus === 'ready'
          ? previewUrl !== imageUrl.trim()
            ? 'Pratinjau Drive berhasil dimuat; URL gambar akan disimpan otomatis.'
            : 'Pratinjau gambar berhasil dimuat.'
          : 'Tempel URL gambar atau tautan berbagi file Google Drive.'}
    </small>
  </form>
}

function AdminProductManager({ products: menuItems, onRefresh }) {
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const addProduct = async (event) => {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setFormError('')
    try {
      const { error } = await supabase.from('products').insert({
        id: form.get('id').trim().toLowerCase(),
        name: form.get('name').trim(),
        category: form.get('category').trim(),
        description: form.get('description').trim(),
        price: Number(form.get('price')),
        image_url: normalizeImageUrl(form.get('image_url')),
        sort_order: menuItems.length + 1,
      })
      if (error) throw error
      formElement.reset()
      await onRefresh()
    } catch (error) {
      setFormError(`Gagal menambahkan menu: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  const updateProduct = async (id, changes) => {
    setBusy(true)
    setFormError('')
    try {
      const { error } = await supabase.from('products').update(changes).eq('id', id)
      if (error) throw error
      await onRefresh()
    } catch (error) {
      setFormError(`Gagal memperbarui menu: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  const deleteProduct = async (id) => {
    if (!window.confirm('Hapus menu ini? Riwayat pesanan tetap tersimpan.')) return
    setBusy(true)
    setFormError('')
    try {
      const { error } = await supabase.from('products').delete().eq('id', id)
      if (error) throw error
      await onRefresh()
    } catch (error) {
      setFormError(`Gagal menghapus menu: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  return <section className="admin-orders admin-product-manager">
    <div className="admin-table-heading"><div><h2>Kelola menu</h2><p>Perubahan harga dan ketersediaan langsung tersimpan.</p></div></div>
    {formError && <div className="form-error">{formError}</div>}
    <form className="admin-product-form" onSubmit={addProduct}>
      <label>ID menu<input name="id" placeholder="contoh: tempe-bakar" pattern="[a-z0-9-]+" required /></label>
      <label>Nama<input name="name" placeholder="Nama menu" required /></label>
      <label>Kategori<input name="category" placeholder="Kategori" required /></label>
      <label>Harga<input name="price" type="number" min="1" placeholder="28000" required /></label>
      <label className="admin-product-description">Deskripsi<input name="description" placeholder="Deskripsi singkat" required /></label>
      <label className="admin-product-image">URL foto atau tautan Google Drive<input name="image_url" type="url" placeholder="https://drive.google.com/file/d/..." required /><small>File Drive harus dapat diakses siapa saja yang memiliki tautan.</small></label>
      <button className="btn-primary" type="submit" disabled={busy}>{busy ? 'Menyimpan…' : 'Tambah menu'} <Plus size={15} /></button>
    </form>
    <div className="admin-product-list">{menuItems.map((product) => <div className="admin-product-row" key={product.id}>
      <img src={normalizeImageUrl(product.image_url)} alt="" />
      <div className="admin-product-name"><strong>{product.name}</strong><small>{product.id} · {product.category}</small></div>
      <form className="admin-price-form" onSubmit={(event) => { event.preventDefault(); updateProduct(product.id, { price: Number(new FormData(event.currentTarget).get('price')) }) }}>
        <input aria-label={`Harga ${product.name}`} name="price" type="number" min="1" defaultValue={product.price} />
        <button type="submit" disabled={busy}>Simpan harga</button>
      </form>
      <button className={`stock-toggle ${product.is_available ? 'stock-on' : ''}`} disabled={busy} onClick={() => updateProduct(product.id, { is_available: !product.is_available })}>{product.is_available ? 'Tersedia' : 'Habis'}</button>
      <button className="delete-product" disabled={busy} onClick={() => deleteProduct(product.id)}>Hapus</button>
      <AdminProductImageEditor key={`${product.id}-${product.image_url}`} product={product} busy={busy} onSave={updateProduct} />
    </div>)}</div>
  </section>
}

function PasswordSetupPage({ onComplete }) {
  const [authLoading, setAuthLoading] = useState(false)
  const [checkingLink, setCheckingLink] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let active = true
    if (!supabase) {
      setErrorMessage('Koneksi Supabase belum dikonfigurasi.')
      setCheckingLink(false)
      return () => { active = false }
    }

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error
        if (!data.session) throw new Error('Tautan tidak valid atau sudah kedaluwarsa. Minta email pemulihan baru.')
        if (active) setCheckingLink(false)
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(error.message)
          setCheckingLink(false)
        }
      })

    return () => { active = false }
  }, [])

  const handlePasswordSetup = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') || '')
    const confirmation = String(form.get('confirmation') || '')
    if (password.length < 8) {
      setErrorMessage('Kata sandi harus berisi minimal 8 karakter.')
      return
    }
    if (password !== confirmation) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok.')
      return
    }

    setAuthLoading(true)
    setErrorMessage('')
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      const { data: isAdmin, error: roleError } = await supabase.rpc('is_restaurant_admin')
      if (roleError) throw roleError
      if (!isAdmin) {
        const { error: signOutError } = await supabase.auth.signOut()
        if (signOutError) throw signOutError
        throw new Error('Akun ini tidak memiliki akses pemilik Vegie Ball.')
      }
      onComplete()
    } catch (error) {
      setErrorMessage(error.message || 'Kata sandi gagal disimpan. Coba buka kembali tautan email.')
    } finally {
      setAuthLoading(false)
    }
  }

  return <main className="admin-login-page">
    <div className="admin-login-card">
      <Logo />
      <span className="eyebrow section-eyebrow">AREA PEMILIK</span>
      <h1>Buat kata sandi<br /><em>pemilik.</em></h1>
      <p>{checkingLink ? 'Memeriksa tautan email…' : 'Atur kata sandi untuk mengakses dashboard Vegie Ball.'}</p>
      {errorMessage ? <div className="form-error">{errorMessage}</div> : <form onSubmit={handlePasswordSetup}>
        <label className="field-label">Kata sandi baru<input name="password" type="password" autoComplete="new-password" minLength={8} placeholder="Minimal 8 karakter" required disabled={checkingLink || authLoading} /></label>
        <label className="field-label">Konfirmasi kata sandi<input name="confirmation" type="password" autoComplete="new-password" minLength={8} placeholder="Ulangi kata sandi" required disabled={checkingLink || authLoading} /></label>
        <button className="btn-primary full-btn" type="submit" disabled={checkingLink || authLoading}>{authLoading ? 'Menyimpan kata sandi…' : 'Simpan kata sandi'} {!authLoading && <ArrowRight size={17} />}</button>
      </form>}
      <Link className="back-link" to="/admin"><ArrowLeft size={15} /> Kembali ke halaman admin</Link>
    </div>
    <div className="admin-login-art"><div><span>🌱</span><h2>Rasa baik,<br />dimulai dari sini.</h2><p>Kelola pesanan dan menu Vegie Ball dengan mudah.</p></div></div>
  </main>
}

function AdminPage() {
  const [loggedIn, setLoggedIn] = useState(false)
  const [tab, setTab] = useState('Ringkasan')
  const [status, setStatus] = useState('Semua status')
  const [loginError, setLoginError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [adminOrders, setAdminOrders] = useState([])
  const [adminProducts, setAdminProducts] = useState([])
  const [dashboardError, setDashboardError] = useState('')
  const [dashboardLoading, setDashboardLoading] = useState(false)

  const refreshDashboard = async () => {
    if (!supabase) return
    setDashboardLoading(true)
    setDashboardError('')
    try {
      const [ordersResult, productsResult] = await Promise.all([
        supabase.from('orders').select('id, order_code, customer_name, created_at, total, status, payment_method, payment_status').order('created_at', { ascending: false }).limit(50),
        supabase.from('products').select('id, name, category, price, image_url, is_available').order('sort_order', { ascending: true }),
      ])
      if (ordersResult.error) throw ordersResult.error
      if (productsResult.error) throw productsResult.error
      setAdminOrders(ordersResult.data)
      setAdminProducts(productsResult.data)
    } catch (error) {
      setDashboardError(`Gagal memuat dashboard: ${error.message}`)
    } finally {
      setDashboardLoading(false)
    }
  }

  useEffect(() => {
    if (loggedIn) refreshDashboard()
  }, [loggedIn])

  const updateOrder = async (id, changes) => {
    const { data, error } = await supabase.from('orders').update(changes).eq('id', id).select().single()
    if (error) {
      setDashboardError(`Gagal memperbarui pesanan: ${error.message}`)
      return
    }
    setAdminOrders((current) => current.map((order) => order.id === id ? { ...order, ...data } : order))
  }

  const updateProduct = async (id, changes) => {
    const { data, error } = await supabase.from('products').update(changes).eq('id', id).select().single()
    if (error) {
      setDashboardError(`Gagal memperbarui menu: ${error.message}`)
      return
    }
    setAdminProducts((current) => current.map((product) => product.id === id ? { ...product, ...data } : product))
  }

  useEffect(() => {
    if (!supabase) return
    let active = true
    supabase.auth.getSession()
      .then(async ({ data, error }) => {
        if (error) throw error
        if (!data.session) return
        const { data: isAdmin, error: roleError } = await supabase.rpc('is_restaurant_admin')
        if (roleError) throw roleError
        if (active && isAdmin) setLoggedIn(true)
        if (!isAdmin) await supabase.auth.signOut()
      })
      .catch((error) => { if (active) setLoginError(`Gagal memeriksa sesi admin: ${error.message}`) })
    return () => { active = false }
  }, [])

  const handleLogin = async (event) => {
    event.preventDefault()
    if (!supabase) {
      setLoginError('Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY terlebih dahulu.')
      return
    }
    const form = new FormData(event.currentTarget)
    setAuthLoading(true)
    setLoginError('')
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.get('email'),
        password: form.get('password'),
      })
      if (error) throw error
      const { data: isAdmin, error: roleError } = await supabase.rpc('is_restaurant_admin')
      if (roleError) throw roleError
      if (!isAdmin) {
        await supabase.auth.signOut()
        throw new Error('Akun ini tidak memiliki akses pemilik Vegie Ball.')
      }
      setLoggedIn(true)
    } catch (error) {
      setLoginError(error.message || 'Login gagal. Periksa kembali email dan kata sandi.')
    } finally {
      setAuthLoading(false)
    }
  }

  if (!loggedIn) return <main className="admin-login-page"><div className="admin-login-card"><Logo /><span className="eyebrow section-eyebrow">AREA PEMILIK</span><h1>Selamat datang<br /><em>kembali.</em></h1><p>Masuk untuk mengelola Vegie Ball.</p><form onSubmit={handleLogin}><label className="field-label">Email<input name="email" type="email" autoComplete="username" placeholder="nama@email.com" required /></label><label className="field-label">Kata sandi<input name="password" type="password" autoComplete="current-password" placeholder="Masukkan kata sandi" required /></label>{loginError && <div className="form-error">{loginError}</div>}<button className="btn-primary full-btn" type="submit" disabled={authLoading}>{authLoading ? 'Memeriksa akun…' : 'Masuk ke dashboard'} {!authLoading && <ArrowRight size={17} />}</button></form><Link className="back-link" to="/"><ArrowLeft size={15} /> Kembali ke website</Link></div><div className="admin-login-art"><div><span>🌱</span><h2>Rasa baik,<br />dimulai dari sini.</h2><p>Kelola pesanan dan menu Vegie Ball dengan mudah.</p></div></div></main>
  const dateKey = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date())
  const todaysOrders = adminOrders.filter((order) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date(order.created_at)) === dateKey)
  const completedSales = todaysOrders.filter((order) => order.status === 'completed').reduce((total, order) => total + order.total, 0)
  const pendingCount = adminOrders.filter((order) => order.status === 'pending').length
  const stats = [
    { title: 'Pesanan hari ini', value: String(todaysOrders.length), change: 'Data Supabase', icon: ShoppingBag },
    { title: 'Penjualan selesai hari ini', value: currency(completedSales), change: 'Pesanan berstatus selesai', icon: Banknote },
    { title: 'Menunggu konfirmasi', value: String(pendingCount), change: 'Perlu ditindaklanjuti', icon: Clock3 },
  ]
  const visibleOrders = adminOrders.filter((order) => status === 'Semua status' || order.status === ({ 'Menunggu konfirmasi': 'pending', Diproses: 'processing', Selesai: 'completed', Dibatalkan: 'cancelled' }[status]))
  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) setDashboardError(`Gagal keluar: ${error.message}`)
    else setLoggedIn(false)
  }
  return <div className="admin-shell">
    <aside className="admin-sidebar"><Logo /><span className="admin-side-label">WORKSPACE</span>{['Ringkasan', 'Pesanan', 'Menu makanan', 'Laporan'].map((item) => <button key={item} className={`admin-nav-item ${tab === item ? 'admin-nav-selected' : ''}`} onClick={() => setTab(item)}><span>{item === 'Ringkasan' ? '◫' : item === 'Pesanan' ? '▤' : item === 'Menu makanan' ? '♧' : '▥'}</span>{item}</button>)}<button className="admin-profile" onClick={handleSignOut}><span className="profile-avatar">VB</span><span><strong>Pemilik Vegie Ball</strong><small>Keluar dari dashboard</small></span></button></aside>
    <main className="admin-main">
      <div className="admin-topbar"><div><span className="admin-side-label">{new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date()).toLocaleUpperCase('id-ID')}</span><h1>{tab === 'Ringkasan' ? 'Ringkasan hari ini' : tab}</h1></div><span className="admin-store-status"><span /> {isRestaurantOpen() ? 'Toko buka' : 'Toko tutup'}</span></div>
      <div className="admin-welcome"><div><span className="eyebrow">HALO, PEMILIK VEGIE BALL</span><h2>Hari yang baik untuk<br /><em>makanan yang baik.</em></h2><p>Ringkasan ini terhubung ke data Supabase.</p></div><span className="admin-welcome-art">🌿</span></div>
      {tab !== 'Menu makanan' && <div className="stats-grid">{stats.map(({ title, value, change, icon: Icon }) => <article className="stat-card" key={title}><span className="stat-icon"><Icon size={19} /></span><p>{title}</p><strong>{value}</strong><small>{change}</small></article>)}</div>}
      {dashboardError && <div className="form-error dashboard-error">{dashboardError}</div>}
      {tab !== 'Menu makanan' && <section className="admin-orders"><div className="admin-table-heading"><div><h2>{tab === 'Laporan' ? 'Riwayat transaksi' : 'Pesanan terbaru'}</h2><p>Pantau pembayaran dan status pesanan pelanggan.</p></div><label><select value={status} onChange={(e) => setStatus(e.target.value)}><option>Semua status</option><option>Menunggu konfirmasi</option><option>Diproses</option><option>Selesai</option><option>Dibatalkan</option></select></label></div>
        {dashboardLoading ? <p className="admin-empty">Memuat data Supabase…</p> : <div className="table-scroll"><table><thead><tr><th>NO. PESANAN</th><th>PELANGGAN</th><th>WAKTU</th><th>TOTAL</th><th>STATUS</th><th>PEMBAYARAN</th></tr></thead><tbody>{visibleOrders.map((order) => <tr key={order.id}><td><strong>{order.order_code}</strong></td><td>{order.customer_name}</td><td>{new Date(order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })}</td><td>{currency(order.total)}</td><td><select className="order-status-select" value={order.status} onChange={(event) => updateOrder(order.id, { status: event.target.value })}><option value="pending">Menunggu</option><option value="processing">Diproses</option><option value="completed">Selesai</option><option value="cancelled">Dibatalkan</option></select></td><td>{order.payment_status === 'pending' && ['cod', 'transfer', 'digital'].includes(order.payment_method) ? <button className="verify-btn" onClick={() => updateOrder(order.id, { payment_status: 'verified' })}>{order.payment_method === 'cod' ? 'Tandai dibayar' : order.payment_method === 'digital' ? 'Verifikasi QRIS' : 'Verifikasi transfer'}</button> : <span className="table-status done">{order.payment_status === 'verified' ? (order.payment_method === 'cod' ? 'Dibayar (COD)' : order.payment_method === 'digital' ? 'QRIS terverifikasi' : 'Terverifikasi') : order.payment_method === 'cod' ? 'Bayar di tempat' : order.payment_method === 'transfer' ? 'Transfer bank (lama)' : 'Menunggu pembayaran QRIS'}</span>}</td></tr>)}</tbody></table>{!visibleOrders.length && <p className="admin-empty">Belum ada pesanan untuk ditampilkan.</p>}</div>}
      </section>}
      {tab === 'Menu makanan' ? <AdminProductManager products={adminProducts} onRefresh={refreshDashboard} /> : <section className="admin-menu-preview"><div><h2>Menu makanan</h2><p>Atur harga dan ketersediaan menu.</p></div><button className="view-all" onClick={() => setTab('Menu makanan')}>Kelola menu <ArrowRight size={15} /></button><div className="admin-menu-items">{adminProducts.slice(0, 3).map((product) => <div key={product.id}><img src={normalizeImageUrl(product.image_url)} alt="" /><span><strong>{product.name}</strong><small>{product.category}</small></span><b>{currency(product.price)}</b><span className="stock-tag">{product.is_available ? 'Tersedia' : 'Habis'}</span></div>)}</div></section>}
    </main>
  </div>
}

function App() {
  const [cart, setCart] = useState(() => readStorage('vegieball-cart', {}))
  const [orders, setOrders] = useState(() => readStorage('vegieball-orders', []))
  const [trackers, setTrackers] = useState(() => readStorage('vegieball-trackers', []))
  const [menuProducts, setMenuProducts] = useState(products)
  const [menuError, setMenuError] = useState('')
  const [cartOpen, setCartOpen] = useState(false)
  const [passwordSetupRequired, setPasswordSetupRequired] = useState(() => ['invite', 'recovery'].includes(getAuthLinkType()))
  const navigate = useNavigate()
  useEffect(() => {
    if (!supabase) return
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || ['invite', 'recovery'].includes(getAuthLinkType())) {
        setPasswordSetupRequired(true)
      }
    })
    return () => subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    fetchAvailableProducts()
      .then((items) => { if (active) setMenuProducts(items) })
      .catch((error) => { if (active) setMenuError(error.message) })
    return () => { active = false }
  }, [])
  useEffect(() => { localStorage.setItem('vegieball-cart', JSON.stringify(cart)) }, [cart])
  useEffect(() => { if (!isSupabaseConfigured) localStorage.setItem('vegieball-orders', JSON.stringify(orders)) }, [orders])
  useEffect(() => { localStorage.setItem('vegieball-trackers', JSON.stringify(trackers)) }, [trackers])
  const add = (product) => setCart((current) => ({ ...current, [product.id]: (current[product.id] || 0) + 1 }))
  const updateQuantity = (id, delta) => setCart((current) => { const quantity = (current[id] || 0) + delta; const next = { ...current }; if (quantity <= 0) delete next[id]; else next[id] = quantity; return next })
  const clearCart = () => setCart({})
  const saveOrder = (order) => setOrders((current) => [order, ...current])
  const saveTracker = (tracker) => setTrackers((current) => [tracker, ...current.filter((item) => item.orderCode !== tracker.orderCode)])
  const cartCount = Object.values(cart).reduce((total, count) => total + count, 0)
  const isAdmin = window.location.pathname.startsWith('/admin')
  if (passwordSetupRequired) {
    return <PasswordSetupPage onComplete={() => {
      window.history.replaceState(null, '', '/admin')
      setPasswordSetupRequired(false)
      navigate('/admin', { replace: true })
    }} />
  }
  return <>
    {!isAdmin && <Header cartCount={cartCount} openCart={() => setCartOpen(true)} />}
    {!isAdmin && (!isSupabaseConfigured || menuError) && <div className={`backend-banner ${menuError ? 'backend-error' : ''}`}>{menuError || 'Mode demo aktif. Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY untuk menghubungkan database Supabase.'}</div>}
    <Routes>
      <Route path="/" element={<HomePage add={add} cart={cart} menuProducts={menuProducts} />} />
      <Route path="/menu" element={<MenuPage add={add} cart={cart} menuProducts={menuProducts} />} />
      <Route path="/checkout" element={<CheckoutPage cart={cart} clearCart={clearCart} menuProducts={menuProducts} saveOrder={saveOrder} saveTracker={saveTracker} />} />
      <Route path="/pesanan" element={<OrderLookupPage trackers={trackers} />} />
      <Route path="/pesanan/:orderId" element={<OrderPage orders={orders} />} />
      <Route path="/admin/*" element={<AdminPage />} />
      <Route path="*" element={<main className="not-found"><h1>Halaman tidak ditemukan</h1><Link to="/">Kembali ke beranda <ArrowRight size={16} /></Link></main>} />
    </Routes>
    {!isAdmin && <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} updateQuantity={updateQuantity} menuProducts={menuProducts} />}
    {!isAdmin && cartCount > 0 && <button className="mobile-cart-float" onClick={() => setCartOpen(true)}><ShoppingBag size={18} /> Keranjang <span>{cartCount}</span></button>}
  </>
}

export default App
