import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, ShoppingBag, Eye, Star, Check, ShieldCheck, Zap } from 'lucide-react';
import { useCart } from '../../context/CartContext';

function QuickViewModal({ product, isOpen, onClose }) {
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [selectedColor, setSelectedColor] = useState('Cosmic Black');
  const [selectedKit, setSelectedKit] = useState('Standard');
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  if (!isOpen || !product) return null;

  const basePrice = Number(product.price) || 0;
  const kitMultiplier = selectedKit === 'Creator Bundle' ? 1.2 : selectedKit === 'Endurance Kit' ? 1.12 : 1;
  const currentPrice = Number((basePrice * kitMultiplier).toFixed(2));
  const currentPriceKHR = Math.round(currentPrice * 4080);

  const handleAddToCart = () => {
    setIsAdding(true);
    addToCart({ ...product, price: currentPrice, selectedColor, selectedKit }, quantity);
    setTimeout(() => {
      setIsAdding(false);
      onClose();
    }, 350);
  };

  const handleBuyNow = () => {
    addToCart({ ...product, price: currentPrice, selectedColor, selectedKit }, quantity);
    onClose();
    navigate('/checkout');
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row text-zinc-900 max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-800 flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Product Media Column */}
        <div className="w-full md:w-1/2 bg-[#F5F5F7] p-6 flex flex-col items-center justify-center relative">
          <span className="absolute top-4 left-4 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase bg-[#FFE100] text-black">
            Official Store
          </span>

          <div className="w-full h-56 sm:h-72 flex items-center justify-center p-4">
            <img
              src={product.image || '/media/products/product1.jpg'}
              alt={product.name}
              className="max-h-full max-w-full object-contain rounded-xl"
              onError={(e) => {
                e.target.src = '/media/products/product1.jpg';
              }}
            />
          </div>

          <div className="mt-4 flex items-center gap-3 text-xs text-zinc-600">
            <span className="flex items-center gap-1 text-emerald-600 font-semibold">
              <Check className="w-3.5 h-3.5" /> In Stock
            </span>
            &bull;
            <span className="flex items-center gap-1 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-zinc-800" /> 1-Year Warranty
            </span>
          </div>
        </div>

        {/* Config Column */}
        <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="flex items-center gap-1 text-amber-500 text-xs mb-1">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
              ))}
              <span className="font-bold ml-1 text-zinc-800">5.0</span>
            </div>

            <h3 className="text-xl md:text-2xl font-extrabold text-zinc-900 leading-snug mb-2">
              {product.name}
            </h3>

            <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed mb-4">
              {product.description || product.shortDescription}
            </p>

            <div className="p-3.5 rounded-2xl bg-[#F5F5F7] mb-5 flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-extrabold text-zinc-900 font-mono">
                  ${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
                <span className="text-xs text-zinc-500 font-mono ml-2">
                  (៛ {currentPriceKHR.toLocaleString()} KHR)
                </span>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                Free Delivery
              </span>
            </div>

            {/* Color Variants */}
            <div className="mb-4">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 mb-2">
                Finish: <span className="text-zinc-900">{selectedColor}</span>
              </label>
              <div className="flex items-center gap-2">
                {['Cosmic Black', 'Stellar White'].map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setSelectedColor(col)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                      selectedColor === col
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400'
                    }`}
                  >
                    {col}
                  </button>
                ))}
              </div>
            </div>

            {/* Kit Options */}
            <div className="mb-5">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 mb-2">
                Bundle Kit:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['Standard', 'Creator Bundle', 'Endurance Kit'].map((kit) => (
                  <button
                    key={kit}
                    type="button"
                    onClick={() => setSelectedKit(kit)}
                    className={`p-2 rounded-xl text-center border transition-all ${
                      selectedKit === kit
                        ? 'border-zinc-900 bg-[#FFE100]/30 text-zinc-900'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400'
                    }`}
                  >
                    <span className="block text-[11px] font-bold truncate">{kit}</span>
                    <span className="block text-[10px] text-zinc-500 font-mono">
                      {kit === 'Standard' ? 'Base' : kit === 'Creator Bundle' ? '+20%' : '+12%'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Qty */}
            <div className="flex items-center gap-3 mb-5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">Qty:</span>
              <div className="inline-flex items-center rounded-full border border-zinc-200 bg-[#F5F5F7] p-1">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-7 h-7 rounded-full bg-white text-zinc-900 font-bold text-sm shadow-sm"
                >
                  -
                </button>
                <span className="w-9 text-center font-bold text-sm font-mono">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-7 h-7 rounded-full bg-white text-zinc-900 font-bold text-sm shadow-sm"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-zinc-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isAdding}
                className="flex-1 py-3 px-4 rounded-full bg-[#FFE100] hover:bg-[#F2D500] text-black font-extrabold text-xs flex items-center justify-center gap-1.5 shadow"
              >
                <ShoppingBag className="w-4 h-4" />
                {isAdding ? 'Adding...' : 'Add to Cart'}
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                className="flex-1 py-3 px-4 rounded-full bg-zinc-900 hover:bg-black text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
              >
                <Zap className="w-4 h-4 text-[#FFE100]" /> Buy Now
              </button>
            </div>
            <Link
              to={`/shop/${product.id}`}
              onClick={onClose}
              className="w-full text-center py-2 text-xs font-bold text-zinc-500 hover:text-zinc-900 flex items-center justify-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" /> Full Product Details &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QuickViewModal;
