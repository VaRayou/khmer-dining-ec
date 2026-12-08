import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { productService } from '../../services/productService';
import { useWishlist } from '../../context/WishlistContext';
import ProductCard from '../../components/shop/ProductCard';
import { useLanguage } from '../../context/LanguageContext';

function Wishlist() {
  const { ids } = useWishlist();
  const { isKhmer, t } = useLanguage();
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    productService.getProducts().then((d) => { if (alive) { setDishes(d); setLoading(false); } }).catch(() => setLoading(false));
    return () => { alive = false; };
  }, []);

  const saved = useMemo(() => dishes.filter((d) => ids.includes(String(d.id))), [dishes, ids]);

  return (
    <div className="nh-container" style={{ paddingBottom: 100 }}>
      <div className="nh-section-head" style={{ padding: '56px 0 0' }}>
        <div>
          <span className="nh-label">{isKhmer ? 'មុខម្ហូបចូលចិត្ត' : 'Wishlist'}</span>
          <h1 className="nh-h1" style={{ fontSize: 'clamp(40px, 5vw, 72px)', marginTop: 14 }}>
            {isKhmer ? <>មុខម្ហូប <em>ដែលបានរក្សាទុក</em></> : <>Saved <em>dishes</em></>}
          </h1>
        </div>
      </div>
      {loading ? null : saved.length === 0 ? (
        <div className="nh-empty">
          <Heart size={36} color="#b69a70" />
          <h3>{isKhmer ? 'មិនទាន់មានមុខម្ហូបរក្សាទុកទេ' : 'Nothing saved yet'}</h3>
          <p className="nh-muted">{isKhmer ? 'ចុចលើរូបបេះដូងលើមុខម្ហូបណាមួយដើម្បីរក្សាទុកទីនេះ។' : 'Tap the heart on any dish to keep it here.'}</p>
          <Link to="/shop" className="nh-btn nh-btn--gold" style={{ marginTop: 18 }}>{t('cart.browse')}</Link>
        </div>
      ) : (
        <div className="nh-grid nh-grid--4">
          {saved.map((d) => <ProductCard key={d.id} product={d} />)}
        </div>
      )}
    </div>
  );
}

export default Wishlist;
