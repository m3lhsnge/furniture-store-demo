import { lazy, Suspense, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useCommerce } from './commerce'
import { useCatalog, photoStyle, hasPhoto } from './catalog'
import { useFavorites } from './favorites'
import LegalPage from './LegalPage'
const loadAccount=()=>import('./Account')
const Account=lazy(loadAccount)
const ProductDetail=lazy(()=>import('./ProductDetail'))
import {
  ArrowRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react'

const formatPrice = (value: number) => `₺${value.toLocaleString('tr-TR')}`

function Storefront() {
  const catalog = useCatalog()
  const [path,setPath]=useState(window.location.pathname)
  useEffect(()=>{const sync=()=>setPath(window.location.pathname);window.addEventListener('popstate',sync);return ()=>window.removeEventListener('popstate',sync)},[])
  const navigate=(target:string)=>{history.pushState(null,'',target);setPath(target);window.scrollTo({top:0})}
  const visit=(slug:string|null)=>navigate(slug?'/urun/'+encodeURIComponent(slug):'/')
  const visitCategory=(id:number)=>{setQuery('');setMaxPrice('');navigate('/kategori/'+id)}
  const visitFavorites=()=>{setQuery('');setMaxPrice('');navigate('/favorilerim')}
  const visitCollection=()=>{setQuery('');setMaxPrice('');setSort('default');navigate('/koleksiyon')}
  const slug=path.startsWith('/urun/')?decodeURIComponent(path.slice(6)):null
  const categoryPageId=path.startsWith('/kategori/')?Number(path.slice(10)):null
  const favoritesPage=path==='/favorilerim'
  const allProductsPage=path.replace(/\/$/, '')==='/koleksiyon'
  const contactPage=path.replace(/\/$/, '')==='/iletisim'
  const legalPage=path.replace(/\/$/, '')==='/gizlilik' ? 'privacy' : path.replace(/\/$/, '')==='/aydinlatma-metni' ? 'disclosure' : null
  const listingPage=favoritesPage||categoryPageId!==null||allProductsPage
  const [maxPrice,setMaxPrice]=useState('')
  const [sort,setSort]=useState('default')
  const [visibleCount,setVisibleCount]=useState(12)
  const [searchOpen,setSearchOpen]=useState(false)
  const [debounced,setDebounced]=useState('')
  const favorites = useFavorites()
  useEffect(()=>{if(favoritesPage&&!favorites.loading&&!favorites.authenticated)window.location.replace('/account?next=%2Ffavorilerim')},[favoritesPage,favorites.loading,favorites.authenticated])
  const categories = catalog.categories.filter(c=>c.visible)
  const currentCategory=categories.find(category=>category.id===categoryPageId)
  const products = useMemo(()=>catalog.products.map(p=>({...p, in_stock:p.in_stock&&(!p.options?.length||p.options.some(option=>option.stock_quantity>0)), displayPrice:p.price+(p.options?.length?Math.min(...(p.options.some(option=>option.stock_quantity>0)?p.options.filter(option=>option.stock_quantity>0):p.options).map(option=>option.price_delta)):0), name:p.title, category:catalog.categories.find(c=>c.id===p.category_id)?.name || '', position:['0% 0%','100% 0%','0% 100%','100% 100%'][(p.id-1)%4]})),[catalog.products,catalog.categories])
  const categoryPicks=categories.map(category=>products.filter(product=>product.category_id===category.id).sort((a,b)=>Number((b.gallery?.length||0)>0)-Number((a.gallery?.length||0)>0)||b.id-a.id).slice(0,2))
  const featuredProducts=categoryPicks.flatMap((items,index)=>[items[0],items[1]].map((product,round)=>({product,order:round*categories.length+index}))).filter(item=>item.product).sort((a,b)=>a.order-b.order).map(item=>item.product).slice(0,8)
  const commerce = useCommerce()
  const [mobileOpen, setMobileOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const drawer = useRef<HTMLDivElement>(null)
  const drawerWasOpen = useRef(false)
  useEffect(() => {
    if (mobileOpen) { drawerWasOpen.current = true; drawer.current?.querySelector<HTMLElement>('button')?.focus(); const old = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = old } }
    if (drawerWasOpen.current) { drawerWasOpen.current = false; menuButton.current?.focus() }
  }, [mobileOpen])
  const drawerKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') { setMobileOpen(false); return }
    if (event.key !== 'Tab' || !drawer.current) return
    const items = [...drawer.current.querySelectorAll<HTMLElement>('a[href],button')]
    const first = items[0], last = items[items.length - 1]
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }
  const [query, setQuery] = useState('')
  useEffect(()=>{const timer=setTimeout(()=>setDebounced(query.trim()),250);return ()=>clearTimeout(timer)},[query])
  const results=debounced.length>=3?products.filter(p=>(p.name+' '+p.category).toLocaleLowerCase('tr-TR').includes(debounced.toLocaleLowerCase('tr-TR'))):[]
  const active=catalog.products.find(p=>p.slug===slug)
  const visibleProducts = useMemo(() => {
    const normalized = debounced.length>=3?debounced.toLocaleLowerCase('tr-TR'):''
    return products.filter(p=>categoryPageId===null||p.category_id===currentCategory?.id).filter(p=>!favoritesPage||favorites.ids.includes(p.id)).filter((product) => `${product.name} ${product.category}`.toLocaleLowerCase('tr-TR').includes(normalized)).filter(p=>(!maxPrice||p.displayPrice<=Number(maxPrice))).sort((a,b)=>sort==='low'?a.displayPrice-b.displayPrice:sort==='high'?b.displayPrice-a.displayPrice:Number((b.gallery?.length||0)>0)-Number((a.gallery?.length||0)>0)||b.id-a.id)
  }, [debounced, categoryPageId, currentCategory?.id, favoritesPage, products, maxPrice, sort, favorites.ids])
  const displayedProducts=listingPage?visibleProducts:featuredProducts
  const related=active?products.filter(p=>p.category_id===active.category_id&&p.id!==active.id).sort((a,b)=>Number((b.gallery?.length||0)>0)-Number((a.gallery?.length||0)>0)||b.id-a.id).slice(0,4):[]
  const productCard=(product:typeof products[number])=>(
    <article className="product-card" key={product.id}>
      <div className="product-image" style={hasPhoto(product)?undefined:photoStyle(product)}>
        {hasPhoto(product)&&<img className="product-photo" src={product.image_url!} alt="" loading="lazy" decoding="async"/>}
        <a className="product-hit" href={'/urun/'+product.slug} onClick={e=>{e.preventDefault();visit(product.slug)}} aria-label={product.name}/><button className="heart-button" aria-pressed={favorites.ids.includes(product.id)} disabled={favorites.loading} onClick={()=>void favorites.toggle(product.id)} aria-label={`${product.name} ürününü ${favorites.ids.includes(product.id)?'favorilerden çıkar':'favorilere ekle'}`}><Heart size={19} strokeWidth={1.5} /></button>
        <button className="quick-add" tabIndex={-1} aria-hidden="true" onClick={() => visit(product.slug)}>Ürünü İncele <ArrowRight size={17} /></button>
      </div>
      <p className="product-category">{product.category}</p>
      <div className="product-title-row"><h3><a href={'/urun/'+product.slug} onClick={e=>{e.preventDefault();visit(product.slug)}}>{product.name}</a></h3><span>{formatPrice(product.displayPrice)}{Boolean(product.options?.length)&&<small> başlangıç</small>}</span></div>
    </article>
  )
  useEffect(()=>setVisibleCount(12),[categoryPageId,favoritesPage,allProductsPage,debounced,maxPrice,sort])

  return (
    <div className="site-shell">
      <div className="announcement">Demo proje · Gerçek satış, ödeme veya teslimat yapılmaz</div>
      <header className="header">
        <div className="header-main page-width">
          <div className="search-container"><label className="search-field">
            <Search size={19} strokeWidth={1.6} />
            <input
              value={query}
              onFocus={()=>setSearchOpen(true)}
              onKeyDown={e=>{if(e.key==='Escape')setSearchOpen(false);if(e.key==='Enter'&&query.trim().length>=3){setMaxPrice('');navigate('/koleksiyon');setSearchOpen(false)}}}
              onChange={(event) => {setQuery(event.target.value);setSearchOpen(true)}}
              placeholder="Eviniz için ne arıyorsunuz?"
              aria-label="Ürün ara"
            />
          </label>{searchOpen&&query.length>0&&<div className="search-results"><button onClick={()=>setSearchOpen(false)} aria-label="Aramayı kapat">×</button>{query.trim().length<3?<p>En az 3 karakter yazın.</p>:<>{results.slice(0,6).map(p=><button className="search-result" key={p.id} onClick={()=>{visit(p.slug);setSearchOpen(false)}}><span className="search-thumb" style={photoStyle(p)}/><span>{p.name}<small>{formatPrice(p.displayPrice)}</small></span></button>)}{!results.length&&<p>Sonuç bulunamadı.</p>}<a href="/koleksiyon" onClick={e=>{e.preventDefault();setMaxPrice('');navigate('/koleksiyon');setSearchOpen(false)}}>Tüm sonuçları gör ({results.length})</a></>}</div>}</div>
          <button ref={menuButton} className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Menüyü aç" aria-expanded={mobileOpen} aria-controls="mobile-drawer">
            <Menu size={24} />
          </button>
          <a className="logo" href="/" aria-label="Nordic Living ana sayfa">NORDIC LIVING</a>
          <div className="header-actions">
            <button className="action-button favorites-link" onClick={visitFavorites} aria-label={`Favorilerim (${favorites.ids.length})`}><Heart size={21} strokeWidth={1.4} fill={favoritesPage?'currentColor':'none'}/><span>Favorilerim</span></button>
            <button className="action-button" onClick={() => commerce.openCart()} aria-label={commerce.count?`Sepetim (${commerce.count} ürün)`:'Sepetim (boş)'}>
              <span className="icon-wrap"><ShoppingBag size={22} strokeWidth={1.4} />{commerce.count>0&&<b aria-hidden="true">{commerce.count}</b>}</span>
              <span>Sepetim</span>
            </button>
            <span className="action-divider" />
            <a className="action-button account-link" href="/account" aria-label="Hesabım" onPointerEnter={()=>void loadAccount()} onFocus={()=>void loadAccount()} onClick={event=>{if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();history.pushState(null,'','/account');window.dispatchEvent(new PopStateEvent('popstate'));window.scrollTo({top:0})}}><UserRound size={22} strokeWidth={1.4} /><span>Hesabım</span></a>
          </div>
        </div>
        <nav className="category-nav" aria-label="Ürün kategorileri">
          <div className="page-width category-inner">
            <a href="/koleksiyon" onClick={e=>{e.preventDefault();visitCollection()}}>KOLEKSİYON 2026</a>{categories.map((category) => <div className="nav-category" key={category.id}><a href={'/kategori/'+category.id} onClick={e=>{e.preventDefault();visitCategory(category.id)}}>{category.name.toLocaleUpperCase("tr-TR")}</a><div className="category-suggestions"><strong>{category.name}</strong>{products.filter(p=>p.category_id===category.id).sort((a,b)=>Number((b.gallery?.length||0)>0)-Number((a.gallery?.length||0)>0)||b.id-a.id).slice(0,3).map(p=><button key={p.id} onClick={()=>visit(p.slug)}><span className="search-thumb" style={photoStyle(p)}/>{p.name}</button>)}<a href={'/kategori/'+category.id} onClick={e=>{e.preventDefault();visitCategory(category.id)}}>Tüm ürünleri gör →</a></div></div>)}
          </div>
        </nav>
      </header>

      {legalPage ? <LegalPage kind={legalPage} navigate={navigate} /> : contactPage ? <main className="contact-page page-width"><nav className="listing-breadcrumb" aria-label="Gezinme yolu"><a href="/" onClick={e=>{e.preventDefault();visit(null)}}>Ana sayfa</a><span aria-hidden="true">›</span><span aria-current="page">İletişim</span></nav><div className="contact-intro"><p className="eyebrow">NORDIC LIVING DEMO</p><h1>İletişime Geç</h1><p>Bu demo sürüm hakkında benimle aşağıdaki hesaplardan iletişime geçebilirsiniz.</p></div><div className="contact-links"><a href="https://github.com/m3lhsnge" target="_blank" rel="noopener noreferrer"><span className="contact-icon"><img src="/assets/github-mark.svg" width="30" height="30" alt=""/></span><span><strong>GitHub</strong><small>github.com/m3lhsnge</small></span><ArrowRight size={20}/></a><a href="https://www.instagram.com/m3lhakaa/" target="_blank" rel="noopener noreferrer"><span className="contact-icon"><img src="/assets/instagram-mark.svg" width="30" height="30" alt=""/></span><span><strong>Instagram</strong><small>instagram.com/m3lhakaa</small></span><ArrowRight size={20}/></a></div></main> : slug ? active ? <Suspense fallback={<p>Ürün yükleniyor…</p>}><ProductDetail key={active.id} product={active} category={categories.find(c=>c.id===active.category_id)?.name||''} back={()=>visit(null)} add={(finish,option)=>commerce.addProduct({...active,name:active.title,category:'',position:'',price:active.price+(option?.price_delta||0),image_url:option?.image_url||active.image_url,in_stock:active.in_stock&&(!option||option.stock_quantity>0)},finish,option?.id,option?.stock_quantity)} favorite={favorites.ids.includes(active.id)} toggleFavorite={()=>void favorites.toggle(active.id)} openCategory={categories.some(c=>c.id===active.category_id)?()=>visitCategory(active.category_id):undefined}/>{related.length>0&&<section className="related-products page-width" aria-labelledby="related-title"><div className="section-heading"><div><p className="eyebrow">AYNI KATEGORİDEN</p><h2 id="related-title">Benzer Ürünler</h2></div></div><div className="product-grid">{related.map(productCard)}</div></section>}</Suspense> : <main className="page-width"><h1>{catalog.loading?'Ürün yükleniyor…':'Ürün bulunamadı'}</h1>{catalog.error&&<p>{catalog.error}</p>}<button onClick={()=>visit(null)}>Koleksiyona dön</button></main> : <main id="top" className={listingPage?'listing-view':''}>
        {listingPage&&<nav className="listing-breadcrumb page-width" aria-label="Gezinme yolu"><a href="/" onClick={e=>{e.preventDefault();visit(null)}}>Ana sayfa</a><span aria-hidden="true">›</span><span aria-current="page">{favoritesPage?'Favorilerim':allProductsPage?'Tüm Ürünler':currentCategory?.name||'Kategori'}</span></nav>}
        {!listingPage&&<><section className="hero">
          <img src="/assets/nordic-hero.webp" fetchPriority="high" width="1672" height="941" alt="Krem bukle koltuklu sıcak ve dingin Japandi salon" />
          <div className="hero-shade" />
          <div className="page-width hero-content">
            <p className="eyebrow">YENİ KOLEKSİYON</p>
            <h1>2026 Yaşam Alanı<br />Koleksiyonu</h1>
            <p>Sessiz lüks, doğal dokular ve zamansız formlar.</p>
            <a className="primary-button" href="/koleksiyon" onClick={e=>{e.preventDefault();visitCollection()}}>Koleksiyonu Keşfet <ArrowRight size={18} /></a>
          </div>
        </section>

        <section className="room-discovery page-width"><p className="eyebrow">YAŞAM ALANLARINI KEŞFEDİN</p><h2>Her odada, sizin hikâyeniz.</h2><p className="room-description">Yaşam alanlarına göre düzenlenmiş koleksiyonları keşfedin.</p><div className="room-grid">{categories.map(c=>{const p=products.find(p=>p.category_id===c.id&&(p.gallery?.length||0)>0)||products.find(p=>p.category_id===c.id);return <a key={c.id} href={'/kategori/'+c.id} onClick={e=>{e.preventDefault();visitCategory(c.id)}}>{p&&hasPhoto(p)?<img className="room-photo" src={p.image_url!} alt="" loading="lazy" decoding="async"/>:<div className="room-photo" style={p?photoStyle(p):undefined}/>}<span>{c.name}<ArrowRight size={20}/></span></a>})}</div></section></>}
        <section className="collection page-width" id="collection">
          <div className="section-heading">
            <div><p className="eyebrow">{favoritesPage?'KAYDETTİĞİNİZ ÜRÜNLER':allProductsPage?'KOLEKSİYON':categoryPageId!==null?'KATEGORİ':'ÖZENLE SEÇİLDİ'}</p><h2>{favoritesPage?'Favorilerim':allProductsPage?'Tüm Ürünler':categoryPageId!==null?currentCategory?.name||'Kategori bulunamadı':'Seçkin Parçalar'}</h2>{!listingPage&&<p className="section-description">Doğal dokular, dingin renkler ve yaşam alanlarına uyum sağlayan seçilmiş tasarımlar.</p>}</div>
            {allProductsPage?<a href="/" onClick={e=>{e.preventDefault();setQuery('');visit(null)}}>Ana sayfaya dön <ArrowRight size={18}/></a>:<a href="/koleksiyon" onClick={e=>{e.preventDefault();visitCollection()}}>{listingPage?'Tüm Ürünler':'Tümünü Gör'} <ArrowRight size={18}/></a>}
          </div>
          {listingPage&&!favoritesPage&&<nav className="category-chips" aria-label="Kategori filtresi"><a href="/koleksiyon" aria-current={allProductsPage?'page':undefined} onClick={e=>{e.preventDefault();visitCollection()}}>Tümü</a>{categories.map(c=><a key={c.id} href={'/kategori/'+c.id} aria-current={categoryPageId===c.id?'page':undefined} onClick={e=>{e.preventDefault();visitCategory(c.id)}}>{c.name}</a>)}</nav>}{listingPage&&<div className="catalog-filters"><p className="catalog-count" role="status">{visibleProducts.length} ürün</p><label>En yüksek fiyat<input type="number" min="0" placeholder="₺" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/></label><select aria-label="Sıralama" value={sort} onChange={e=>setSort(e.target.value)}><option value="default">Önerilen sıralama</option><option value="low">Fiyat: düşükten yükseğe</option><option value="high">Fiyat: yüksekten düşüğe</option></select></div>}{catalog.loading && <p role="status">Koleksiyon yükleniyor…</p>}{favorites.loading&&<p role="status">Favoriler yükleniyor…</p>}{favorites.message&&<p role="alert">{favorites.message}</p>}{catalog.error && <p role="alert">{catalog.error} <button onClick={()=>void catalog.reload()}>Yeniden Dene</button></p>}
          {displayedProducts.length ? (
            <div className="product-grid">
              {displayedProducts.slice(0,listingPage?visibleCount:8).map(productCard)}
            </div>
          ) : !catalog.loading && !catalog.error ? (
            <div className="empty-search"><Search size={28} /><h3>{favoritesPage?'Henüz favori ürününüz yok.':currentCategory?'Bu kategoride eşleşen ürün bulunamadı.':'Aradığınız ürün bulunamadı.'}</h3><button onClick={() => {setQuery('');setMaxPrice('');if(favoritesPage)visit(null)}}>{favoritesPage?'Koleksiyonu keşfet':'Filtreleri temizle'}</button></div>
          ) : null}
          {listingPage&&visibleProducts.length>visibleCount&&<div className="catalog-more"><button type="button" onClick={()=>setVisibleCount(count=>count+12)}>Daha Fazla Ürün Göster <ArrowRight size={17}/></button></div>}
        </section>

        {!listingPage&&<><section id="story" className="manifesto page-width">
          <div className="manifesto-copy">
            <p className="eyebrow">PROJE HİKÂYESİ</p>
            <h2>Mobilya deneyiminin dijital bir demosu.</h2>
            <p>Nordic Living; mobilya ürünlerini sergileme, demo sipariş akışını deneme ve yönetim takibini gösterme amacıyla hazırlanmış bir yazılım projesidir. Gerçek satış veya ticari faaliyet yürütülmez.</p>
            <a href="/iletisim" onClick={e=>{e.preventDefault();navigate('/iletisim')}}>İletişime Geç <ArrowRight size={17} /></a>
          </div>
          <div className="manifesto-image" aria-label="Doğal ahşap yemek masası" />
          <div className="material-note"><span>01</span><p>Masif ceviz<br /><small>Doğal ve karakterli</small></p></div>
        </section>

        <section className="service-strip">
          <div className="page-width service-grid">
            <div><span>01</span><h3>Ürün Sergisi</h3><p>Kategori ve ürün detaylarını keşfedin.</p></div>
            <div><span>02</span><h3>Demo Sipariş</h3><p>Ödeme alınmadan sipariş akışını deneyin.</p></div>
            <div><span>03</span><h3>Yönetim Takibi</h3><p>Demo sipariş ve katalog yönetimini inceleyin.</p></div>
          </div>
        </section></>}
      </main>}

      <footer className="footer">
        <div className="page-width footer-inner"><div className="footer-brand"><span className="footer-logo">NORDIC LIVING</span><span className="footer-demo">Bu bir demo projesidir. Gerçek bir e-ticaret sitesi değildir; satış, ödeme veya teslimat hizmeti sunmaz.</span><a className="footer-contact" href="/iletisim" onClick={e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate('/iletisim')}}>İletişime Geç <ArrowRight size={16}/></a></div><nav className="footer-legal" aria-label="Yasal bilgiler"><a href="/gizlilik" onClick={e=>{e.preventDefault();navigate('/gizlilik')}}>Gizlilik Metni</a><a href="/aydinlatma-metni" onClick={e=>{e.preventDefault();navigate('/aydinlatma-metni')}}>Kişisel Veriler Aydınlatma Metni</a></nav><span>© 2026 Nordic Living</span></div>
      </footer>

      {commerce.ui}

      <div id="mobile-drawer" ref={drawer} className={`mobile-drawer ${mobileOpen ? 'is-open' : ''}`} role="dialog" aria-modal="true" aria-label="Menü" onKeyDown={drawerKeys}>
        <div><span className="mobile-logo">NORDIC LIVING</span><button onClick={() => setMobileOpen(false)} aria-label="Menüyü kapat"><X /></button></div>
        <nav><a href="/koleksiyon" onClick={e=>{e.preventDefault();setMobileOpen(false);visitCollection()}}>Tüm Ürünler<ArrowRight size={17}/></a>{categories.map((category) => <a key={category.id} href={'/kategori/'+category.id} onClick={e => {e.preventDefault();setMobileOpen(false);visitCategory(category.id)}}>{category.name}<ArrowRight size={17} /></a>)}<a href="/favorilerim" onClick={e=>{e.preventDefault();setMobileOpen(false);visitFavorites()}}>Favorilerim<Heart size={17}/></a><a href="/account" onClick={()=>setMobileOpen(false)}>Hesabım<UserRound size={17}/></a><a href="/iletisim" onClick={e=>{e.preventDefault();setMobileOpen(false);navigate('/iletisim')}}>İletişim<ArrowRight size={17}/></a></nav>
      </div>
    </div>
  )
}

export default function App() { const [path,setPath]=useState(window.location.pathname);useEffect(()=>{const sync=()=>setPath(window.location.pathname);window.addEventListener('popstate',sync);return()=>window.removeEventListener('popstate',sync)},[]);return ['/account', '/login', '/admin'].includes(path.replace(/\/$/, '')) ? <Suspense fallback={<p>Hesabınız yükleniyor…</p>}><Account/></Suspense> : <Storefront/> }
