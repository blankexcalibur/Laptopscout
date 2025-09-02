import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, Star, ExternalLink, Heart, BarChart3 } from "lucide-react";
import { useToast } from './components/ui';
import DetailPageSkeleton from './components/ui/DetailPageSkeleton';
import PriceChart from './components/ui/PriceChart';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function DetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [imgIndex, setImgIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [compareBusy, setCompareBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    axios.get(`${API}/laptops/${id}`)
      .then(res => { if (mounted) setData(res.data); })
      .catch(e => { if (mounted) setErr(e); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [id]);

  const images = useMemo(() => {
    if (!data?.laptop) return [];
    const base = data.laptop.image_url ? [data.laptop.image_url] : [];
    const more = Array.isArray(data.laptop.images) ? data.laptop.images : [];
    // de-dup
    return Array.from(new Set([...base, ...more]));
  }, [data]);

  const addToWishlist = async () => {
    if (!data?.laptop?.id) return;
    setWishlistBusy(true);
    try {
      await axios.post(`${API}/wishlist`, null, { params: { laptop_id: data.laptop.id, user_id: "default_user" } });
      // naive UX: toast replacement
      alert("Added to wishlist");
    } catch (e) {
      console.error(e);
      alert("Failed to update wishlist");
    } finally {
      setWishlistBusy(false);
    }
  };

  const addToCompare = async () => {
    if (!data?.laptop?.id) return;
    setCompareBusy(true);
    try {
      // Add to compare list in localStorage
      const saved = localStorage.getItem('laptopCompareList') || '[]';
      const compareIds = JSON.parse(saved);
      
      if (compareIds.includes(data.laptop.id)) {
        alert('This laptop is already in your comparison');
        return;
      }
      
      if (compareIds.length >= 3) {
        alert('You can compare up to 3 laptops at once. Please remove one first.');
        return;
      }
      
      compareIds.push(data.laptop.id);
      localStorage.setItem('laptopCompareList', JSON.stringify(compareIds));
      
      // Navigate to compare page
      navigate('/compare');
    } catch (e) {
      console.error(e);
      alert("Failed to add to compare");
    } finally {
      setCompareBusy(false);
    }
  };

  if (loading) return <DetailPageSkeleton />;
  if (err) return <div className="max-w-6xl mx-auto px-4 py-10 text-red-600">Failed to load. <button className="underline" onClick={() => navigate(-1)}>Go back</button></div>;
  if (!data?.laptop) return <div className="max-w-6xl mx-auto px-4 py-10">Not found.</div>;

  const { laptop, price_history = [], reviews = [], price_sources = [] } = data;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-gray-600 hover:text-gray-900 inline-flex items-center">
            <ArrowLeft className="w-5 h-5 mr-1" /> Back
          </button>
          <div className="flex-1" />
          <Link to="/" className="text-sm text-blue-600 hover:underline">Home</Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-start gap-6">
          {/* Image gallery */}
          <div className="w-full md:w-1/2">
            <div className="aspect-[16/10] bg-white border rounded-lg overflow-hidden flex items-center justify-center">
              {images[imgIndex] ? (
                <img src={images[imgIndex]} alt={laptop.name} className="w-full h-full object-cover" />
              ) : (
                <div className="text-gray-400">No image</div>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-2">
                {images.map((src, i) => (
                  <button
                    key={i}
                    onClick={() => setImgIndex(i)}
                    className={`h-16 rounded-md overflow-hidden border ${i === imgIndex ? 'border-blue-500' : 'border-gray-200'} bg-white`}
                    title={`Image ${i + 1}`}
                  >
                    <img src={src} alt={`thumb-${i}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title + price + quick actions */}
          <div className="w-full md:w-1/2">
            <h1 className="text-2xl font-bold text-gray-900">{laptop.name}</h1>
            <div className="mt-1 text-gray-600">{laptop.brand} • {laptop.model}</div>

            <div className="mt-4 flex items-center gap-3">
              <div className="text-3xl font-bold text-blue-600">
                ₹{laptop.price_range?.current?.toLocaleString('en-IN')}
              </div>
              {laptop.price_range?.max && laptop.price_range.current < laptop.price_range.max && (
                <div className="text-gray-400 line-through">
                  ₹{laptop.price_range.max.toLocaleString('en-IN')}
                </div>
              )}
              <div className="ml-auto flex items-center text-yellow-500">
                <Star className="w-5 h-5 fill-current" />
                <span className="ml-1 font-medium text-gray-700">{laptop.rating}</span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                onClick={addToWishlist}
                disabled={wishlistBusy}
                className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Heart className="w-4 h-4 mr-2" /> Add to Wishlist
              </button>
              <button
                onClick={addToCompare}
                disabled={compareBusy}
                className="inline-flex items-center px-4 py-2 rounded-lg border-2 border-blue-600 text-blue-600 hover:bg-blue-50 disabled:opacity-50"
              >
                <BarChart3 className="w-4 h-4 mr-2" /> Add to Compare
              </button>
            </div>

            {/* Key specs summary */}
            <div className="mt-6 bg-white border rounded-lg p-4">
              <h2 className="font-semibold mb-3">Key Specs</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-700">
                <div><span className="text-gray-500">CPU:</span> {laptop.performance?.cpu}</div>
                <div><span className="text-gray-500">GPU:</span> {laptop.performance?.gpu}</div>
                <div><span className="text-gray-500">RAM:</span> {laptop.performance?.ram_size}GB {laptop.performance?.ram_type}</div>
                <div><span className="text-gray-500">Storage:</span> {laptop.performance?.storage_size}GB {laptop.performance?.storage_type}</div>
                <div><span className="text-gray-500">Display:</span> {laptop.display?.size}" {laptop.display?.panel_type} {laptop.display?.refresh_rate}Hz</div>
                <div><span className="text-gray-500">Resolution:</span> {laptop.display?.resolution}</div>
                {laptop.weight && <div><span className="text-gray-500">Weight:</span> {laptop.weight} kg</div>}
                {laptop.battery_life && <div><span className="text-gray-500">Battery:</span> {laptop.battery_life}</div>}
              </div>
            </div>
          </div>
        </div>

        {/* Specs table */}
        <div className="mt-8 bg-white border rounded-lg p-4">
          <h2 className="font-semibold mb-4">Full Specifications</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 text-sm">
            <SpecRow label="Brand" value={laptop.brand} />
            <SpecRow label="Model" value={laptop.model} />
            <SpecRow label="CPU" value={laptop.performance?.cpu} />
            <SpecRow label="CPU Brand" value={laptop.performance?.cpu_brand} />
            <SpecRow label="GPU" value={laptop.performance?.gpu} />
            <SpecRow label="GPU Brand" value={laptop.performance?.gpu_brand} />
            <SpecRow label="RAM Size" value={`${laptop.performance?.ram_size} GB`} />
            <SpecRow label="RAM Type" value={laptop.performance?.ram_type} />
            <SpecRow label="Storage Size" value={`${laptop.performance?.storage_size} GB`} />
            <SpecRow label="Storage Type" value={laptop.performance?.storage_type} />
            <SpecRow label="Display Size" value={`${laptop.display?.size}"`} />
            <SpecRow label="Resolution" value={laptop.display?.resolution} />
            <SpecRow label="Panel Type" value={laptop.display?.panel_type} />
            <SpecRow label="Refresh Rate" value={`${laptop.display?.refresh_rate} Hz`} />
            <SpecRow label="Color Accuracy" value={laptop.display?.color_accuracy} />
            <SpecRow label="Response Time" value={laptop.display?.response_time} />
            <SpecRow label="Ports" value={Array.isArray(laptop.ports) ? laptop.ports.join(", ") : ""} />
            <SpecRow label="Category" value={laptop.category} />
          </div>
        </div>

        {/* Price comparison */}
        <div className="mt-8 bg-white border rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Price Comparison</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {price_sources.map((p, i) => (
              <a key={i} href={p.url || "#"} target="_blank" rel="noreferrer"
                 className="border rounded-lg p-3 hover:border-blue-500 flex items-center justify-between">
                <div>
                  <div className="font-medium">{p.source}</div>
                  <div className="text-sm text-gray-500">Direct purchase</div>
                </div>
                <div className="text-blue-600 font-semibold">
                  ₹{p.price?.toLocaleString('en-IN')}
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 ml-2" />
              </a>
            ))}
            {price_sources.length === 0 && (
              <div className="text-sm text-gray-500">No price sources available.</div>
            )}
          </div>
        </div>

        {/* Price history chart */}
        <PriceChart 
          priceHistory={price_history}
          currentPrice={laptop.price_range?.current}
          className="mt-8"
        />

        {/* Reviews */}
        <ReviewsSection reviews={reviews} />
      </div>
    </div>
  );
}

function SpecRow({ label, value }) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex items-start justify-between py-2 border-b last:border-none">
      <div className="text-gray-500">{label}</div>
      <div className="font-medium text-gray-800 text-right ml-4">{value}</div>
    </div>
  );
}

function ReviewsSection({ reviews }) {
  const [rating, setRating] = useState("all");
  const [source, setSource] = useState("all");

  const filtered = useMemo(() => {
    return reviews.filter(r => {
      const okRating = rating === "all" || String(r.rating) === String(rating);
      const okSource = source === "all" || r.source === source;
      return okRating && okSource;
    });
  }, [reviews, rating, source]);

  const uniqueSources = useMemo(() => Array.from(new Set(reviews.map(r => r.source))), [reviews]);

  return (
    <div className="mt-8 bg-white border rounded-lg p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <h2 className="font-semibold">Reviews</h2>
        <div className="flex gap-2">
          <select value={rating} onChange={e => setRating(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
            <option value="all">All ratings</option>
            <option value="5">5 ★</option>
            <option value="4">4 ★</option>
            <option value="3">3 ★</option>
            <option value="2">2 ★</option>
            <option value="1">1 ★</option>
          </select>
          <select value={source} onChange={e => setSource(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
            <option value="all">All sources</option>
            {uniqueSources.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map(r => (
          <div key={r.id} className="border rounded-lg p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center text-yellow-500">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="ml-1 font-medium text-gray-800">{r.rating}</span>
                </div>
                <div className="text-sm text-gray-500">{r.source}</div>
              </div>
              <div className="text-xs text-gray-500">{r.date}</div>
            </div>
            <div className="mt-1 font-medium">{r.title}</div>
            <div className="mt-1 text-sm text-gray-700">{r.content}</div>
            {r.author && <div className="mt-2 text-xs text-gray-500">by {r.author}</div>}
          </div>
        ))}
        {filtered.length === 0 && <div className="text-sm text-gray-500">No reviews found for selected filters.</div>}
      </div>
    </div>
  );
}