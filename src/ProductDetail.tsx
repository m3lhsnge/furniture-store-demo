import { useEffect, useRef, useState } from 'react'
import { photoStyle, type CatalogProduct, type ProductOption } from './catalog'

export default function ProductDetail({ product, category, add, back, favorite, toggleFavorite, openCategory }: {
  product: CatalogProduct; category: string; add: (finish: string, option?: ProductOption) => void
  back: () => void; favorite: boolean; toggleFavorite: () => void; openCategory?: () => void
}) {
  const options = product.options || []
  const galleryImages = Array.from(new Set([product.image_url, ...(product.gallery || []), ...options.map(option => option.image_url)].filter(Boolean))) as string[]
  const images = galleryImages.length ? galleryImages : ['/assets/product-grid.png']
  const initialOption = options.find(option => option.stock_quantity > 0) || options[0]
  const [optionId, setOptionId] = useState(initialOption?.id)
  const [finish, setFinish] = useState(product.variants?.[0] || '')
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const selected = options.find(option => option.id === optionId) || initialOption
  const fabrics = [...new Set(options.map(option => option.fabric))]
  const hasFabric = fabrics.some(Boolean)
  const matchingFabric = options.filter(option => !hasFabric || option.fabric === selected?.fabric)
  const legs = [...new Set(matchingFabric.map(option => option.leg))]
  const hasLeg = legs.some(Boolean)
  const price = product.price + (selected?.price_delta || 0)
  const soldOut = !product.in_stock || (selected ? selected.stock_quantity <= 0 : false)
  const fabricSoldOut = (fabric: string) => !options.some(option => option.fabric === fabric && option.stock_quantity > 0)
  const legSoldOut = (leg: string) => !matchingFabric.some(option => option.leg === leg && option.stock_quantity > 0)
  const dimensionRows = Object.entries(product.dimensions || {}).flatMap(([name, value]) => {
    const match = /^\s*G\s*([\d.,]+)\s*[×x]\s*Y\s*([\d.,]+)\s*[×x]\s*D\s*([\d.,]+)\s*(\w+)?\s*$/i.exec(value)
    if (match) { const unit = match[4] || 'cm'; return [['Genişlik', `${match[1]} ${unit}`], ['Yükseklik', `${match[2]} ${unit}`], ['Derinlik', `${match[3]} ${unit}`]] }
    return [[name.charAt(0).toLocaleUpperCase('tr-TR') + name.slice(1), value]]
  })

  useEffect(() => { if (zoom) ref.current?.showModal(); else ref.current?.close() }, [zoom])
  useEffect(() => { document.title = `${product.title} | Nordic Living`; return () => { document.title = 'Nordic Living' } }, [product.title])
  useEffect(() => { if (selected?.image_url) { const imageIndex = images.indexOf(selected.image_url); if (imageIndex >= 0) setIndex(imageIndex) } }, [selected?.image_url])

  const photo = (large = false) => images[index] && images[index] !== '/assets/product-grid.png'
    ? <img src={images[index]} alt={`${product.title} — ${index + 1}`} decoding="async" />
    : <div className={large ? 'detail-sprite large' : 'detail-sprite'} style={photoStyle(product)} />
  const selectFabric = (fabric: string) => {
    const choices = options.filter(option => option.fabric === fabric)
    setOptionId((choices.find(option => option.stock_quantity > 0) || choices[0]).id)
  }
  const selectLeg = (leg: string) => {
    const option = matchingFabric.find(choice => choice.leg === leg)
    if (option) setOptionId(option.id)
  }

  return <main className="product-page page-width">
    <nav className="breadcrumbs" aria-label="Gezinme yolu"><button onClick={back}>Koleksiyon</button> / {openCategory && category ? <button onClick={openCategory}>{category}</button> : category} / <span aria-current="page">{product.title}</span></nav>
    <div className="product-layout"><section><button className="gallery-main" onClick={() => setZoom(true)} aria-label="Görseli büyüt">{photo()}<span>＋ Büyüt</span></button><div className="thumbnails">{images.map((src, position) => <button aria-label={`${position + 1}. fotoğraf`} aria-pressed={index === position} key={src} onClick={() => setIndex(position)}>{src === '/assets/product-grid.png' ? <div style={photoStyle(product)} /> : <img loading="lazy" src={src} alt="" />}</button>)}</div></section>
      <section className="purchase-panel"><p className="eyebrow">{category}</p><h1>{product.title}</h1><button className="detail-favorite" type="button" aria-pressed={favorite} onClick={toggleFavorite}>{favorite ? '♥ Favorilerimden çıkar' : '♡ Favorilerime ekle'}</button><div className="detail-price-row"><p className="detail-price">₺{price.toLocaleString('tr-TR')}</p><span className="demo-price-note">Demo fiyat · Satış teklifi değildir</span></div><p>{product.description}</p>
        {options.length > 0 ? <div className="option-selectors">{hasFabric && <label>Kumaş / Malzeme<select value={selected?.fabric || ''} onChange={event => selectFabric(event.target.value)}>{fabrics.map(value => <option key={value} value={value}>{(value || 'Standart') + (fabricSoldOut(value) ? ' (tükendi)' : '')}</option>)}</select></label>}{hasLeg && <label>Ayak / Gövde<select value={selected?.leg || ''} onChange={event => selectLeg(event.target.value)}>{legs.map(value => <option key={value} value={value}>{(value || 'Standart') + (legSoldOut(value) ? ' (tükendi)' : '')}</option>)}</select></label>}</div> : product.variants?.length > 0 && <label>Malzeme / Renk<select value={finish} onChange={event => setFinish(event.target.value)}>{product.variants.map(value => <option key={value}>{value}</option>)}</select></label>}
        <div className="purchase-action"><span className="sticky-price" aria-hidden="true">₺{price.toLocaleString('tr-TR')}</span><button className="checkout-button" disabled={price < 0 || soldOut} onClick={() => add(selected ? [selected.fabric, selected.leg].filter(Boolean).join(' · ') : finish, selected)}>{soldOut ? 'Tükendi' : 'Sepete Ekle'}</button></div>{soldOut && <p className="stock-note" role="status">Bu seçenek şu anda stokta yok{options.length > 1 ? '; başka bir kumaş veya ayak seçebilirsiniz' : ''}.</p>}
        <details open><summary>Ölçüler ve özellikler</summary>{dimensionRows.length ? <dl className="dimension-list">{dimensionRows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl> : <p>Ölçü bilgisi için bizimle iletişime geçin.</p>}</details><details><summary>Malzeme ve bakım</summary><p>Görseller ve özellikler demo sunum içindir. Gerçek ürün bakım talimatı veya satış taahhüdü oluşturmaz.</p></details><details><summary>Teslimat ve kurulum</summary><p>Bu projede gerçek teslimat veya kurulum hizmeti sunulmaz. Sipariş kaydı yalnızca yazılım akışını denemek içindir.</p></details>
      </section></div>
    <dialog className="lightbox" ref={ref} onCancel={() => setZoom(false)} onKeyDown={event => { if (event.key === 'ArrowRight') setIndex((index + 1) % images.length); if (event.key === 'ArrowLeft') setIndex((index - 1 + images.length) % images.length) }}><button autoFocus className="lightbox-close" onClick={() => setZoom(false)}>Kapat ×</button>{photo(true)}<div className="lightbox-controls"><button onClick={() => setIndex((index - 1 + images.length) % images.length)}>← Önceki</button><span>{index + 1} / {images.length}</span><button onClick={() => setIndex((index + 1) % images.length)}>Sonraki →</button></div></dialog>
  </main>
}
