import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, Heart, Star, ExternalLink, Trash2, BarChart3, ShoppingCart, Eye } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function WishlistPage() {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState("added");
  const [sortOrder, setSortOrder] = useState("desc");
  const [filterCategory, setFilterCategory] = useState("all");
  const [priceRange, setPriceRange] = useState({ min: "", max: "" });
  const navigate = useNavigate();

  useEffect(() => {
    fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await axios.get(`${API}/wishlist/default_user`);
      setWishlist(response.data.wishlist || []);
    } catch (err) {
      console.error('Failed to fetch wishlist:', err);
      setError('Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  };

  const removeFromWishlist = async (laptopId) => {
    try {
      await axios.delete(`${API}/wishlist/${laptopId}`, {
        params: { user_id: "default_user" }
      });
      
      setWishlist(prev => prev.filter(laptop => laptop.id !== laptopId));
    } catch (err) {
      console.error('Failed to remove from wishlist:', err);
      alert('Failed to remove from wishlist');
    }
  };

  const addToCompare = async (laptopId) => {
    try {
      // Get current compare list from localStorage
      const saved = localStorage.getItem('laptopCompareList') || '[]';
      const compareIds = JSON.parse(saved);
      
      if (compareIds.includes(laptopId)) {
        alert('This laptop is already in your comparison');
        return;
      }
      
      if (compareIds.length >= 3) {
        alert('You can compare up to 3 laptops at once. Please remove one first.');
        return;
      }
      
      compareIds.push(laptopId);
      localStorage.setItem('laptopCompareList', JSON.stringify(compareIds));
      
      // Navigate to compare page
      navigate('/compare');
    } catch (err) {
      console.error('Failed to add to compare:', err);
      alert('Failed to add to compare');
    }
  };

  const createPriceAlert = async (laptopId, targetPrice) => {
    try {
      await axios.post(`${API}/price-alerts`, null, {
        params: {
          laptop_id: laptopId,
          target_price: targetPrice,
          user_email: "user@example.com" // This should come from user auth
        }
      });
      alert('Price alert created successfully!');
    } catch (err) {
      console.error('Failed to create price alert:', err);
      alert('Failed to create price alert');
    }
  };

  // Filter and sort wishlist
  const filteredAndSortedWishlist = wishlist
    .filter(laptop => {
      if (filterCategory !== "all" && laptop.category !== filterCategory) return false;
      
      if (priceRange.min && laptop.price_range.current < parseInt(priceRange.min)) return false;
      if (priceRange.max && laptop.price_range.current > parseInt(priceRange.max)) return false;
      
      return true;
    })
    .sort((a, b) => {
      let aVal, bVal;
      
      switch (sortBy) {
        case "price":
          aVal = a.price_range.current;
          bVal = b.price_range.current;
          break;
        case "rating":
          aVal = a.rating;
          bVal = b.rating;
          break;
        case "name":
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case "added":
        default:
          // For added date, we'll use a simple timestamp since we don't have actual dates
          aVal = a.id; // Using ID as proxy for added date
          bVal = b.id;
          break;
      }
      
      if (typeof aVal === 'string') {
        return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      
      return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
    });

  const categories = [...new Set(wishlist.map(l => l.category))];
  const totalValue = wishlist.reduce((sum, l) => sum + (l.price_range?.current || 0), 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-lg text-gray-600">Loading wishlist...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="text-center">
            <div className="text-red-500 text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Wishlist</h1>
            <p className="text-gray-600 mb-6">{error}</p>
            <button 
              onClick={fetchWishlist}
              className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (wishlist.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="text-center">
            <Heart className="mx-auto h-16 w-16 text-gray-400 mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Your Wishlist is Empty</h1>
            <p className="text-gray-600 mb-6">Start building your wishlist by browsing laptops and adding your favorites.</p>
            
            <Link 
              to="/"
              className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Browse Laptops
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <button 
                onClick={() => navigate(-1)} 
                className="text-gray-600 hover:text-gray-900 inline-flex items-center mb-2"
              >
                <ArrowLeft className="w-5 h-5 mr-1" /> Back
              </button>
              <h1 className="text-3xl font-bold text-gray-900">My Wishlist</h1>
              <p className="text-gray-600 mt-1">
                {wishlist.length} laptop{wishlist.length !== 1 ? 's' : ''} • 
                Total Value: ₹{totalValue.toLocaleString('en-IN')}
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <Link
                to="/compare"
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                Compare
              </Link>
              <Link
                to="/"
                className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Browse More
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Sort */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-white rounded-lg border p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex flex-wrap gap-4">
              {/* Category Filter */}
              <select 
                value={filterCategory} 
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              >
                <option value="all">All Categories</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>

              {/* Price Range */}
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min ₹"
                  value={priceRange.min}
                  onChange={(e) => setPriceRange(prev => ({ ...prev, min: e.target.value }))}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
                <span className="text-gray-500">-</span>
                <input
                  type="number"
                  placeholder="Max ₹"
                  value={priceRange.max}
                  onChange={(e) => setPriceRange(prev => ({ ...prev, max: e.target.value }))}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Sort by:</span>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              >
                <option value="added">Recently Added</option>
                <option value="price">Price</option>
                <option value="rating">Rating</option>
                <option value="name">Name</option>
              </select>
              <button
                onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                title={`Sort ${sortOrder === 'asc' ? 'Descending' : 'Ascending'}`}
              >
                {sortOrder === 'asc' ? '↑' : '↓'}
              </button>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-4">
          <p className="text-sm text-gray-600">
            Showing {filteredAndSortedWishlist.length} of {wishlist.length} laptops
          </p>
        </div>

        {/* Wishlist Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAndSortedWishlist.map(laptop => (
            <WishlistCard
              key={laptop.id}
              laptop={laptop}
              onRemove={removeFromWishlist}
              onCompare={addToCompare}
              onCreatePriceAlert={createPriceAlert}
            />
          ))}
        </div>

        {filteredAndSortedWishlist.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">🔍</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No laptops match your filters</h3>
            <p className="text-gray-600">Try adjusting your search criteria or clear some filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function WishlistCard({ laptop, onRemove, onCompare, onCreatePriceAlert }) {
  const [showPriceAlert, setShowPriceAlert] = useState(false);
  const [targetPrice, setTargetPrice] = useState("");

  const handleCreatePriceAlert = () => {
    if (!targetPrice || isNaN(parseInt(targetPrice))) {
      alert('Please enter a valid price');
      return;
    }
    
    onCreatePriceAlert(laptop.id, parseInt(targetPrice));
    setShowPriceAlert(false);
    setTargetPrice("");
  };

  return (
    <div className="bg-white rounded-lg border shadow-sm hover:shadow-md transition-shadow">
      {/* Image and Actions */}
      <div className="relative">
        <img 
          src={laptop.image_url} 
          alt={laptop.name}
          className="w-full h-48 object-cover rounded-t-lg"
        />
        
        {/* Action Buttons */}
        <div className="absolute top-3 right-3 flex gap-2">
          <button
            onClick={() => onRemove(laptop.id)}
            className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
            title="Remove from wishlist"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
        
        {/* Category Badge */}
        <div className="absolute top-3 left-3">
          <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded-full">
            {laptop.category}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">{laptop.name}</h3>
        
        <div className="flex items-center justify-between mb-3">
          <div className="text-2xl font-bold text-blue-600">
            ₹{laptop.price_range?.current?.toLocaleString('en-IN')}
          </div>
          <div className="flex items-center text-yellow-500">
            <Star className="w-4 h-4 fill-current" />
            <span className="ml-1 text-sm font-medium text-gray-700">{laptop.rating}</span>
          </div>
        </div>

        {/* Quick Specs */}
        <div className="space-y-2 text-sm text-gray-600 mb-4">
          <div className="flex items-center gap-2">
            <span className="font-medium">CPU:</span>
            <span>{laptop.performance?.cpu}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">GPU:</span>
            <span>{laptop.performance?.gpu}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">RAM:</span>
            <span>{laptop.performance?.ram_size}GB {laptop.performance?.ram_type}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">Display:</span>
            <span>{laptop.display?.size}" {laptop.display?.panel_type}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2">
          <Link
            to={`/l/${laptop.id}`}
            className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          >
            <Eye className="w-4 h-4 mr-2" />
            View Details
          </Link>
          
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onCompare(laptop.id)}
              className="inline-flex items-center justify-center px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
            >
              <BarChart3 className="w-4 h-4 mr-1" />
              Compare
            </button>
            
            <button
              onClick={() => setShowPriceAlert(true)}
              className="inline-flex items-center justify-center px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
            >
              <ShoppingCart className="w-4 h-4 mr-1" />
              Price Alert
            </button>
          </div>
        </div>
      </div>

      {/* Price Alert Modal */}
      {showPriceAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Set Price Alert</h3>
            <p className="text-sm text-gray-600 mb-4">
              Get notified when the price of {laptop.name} drops below your target.
            </p>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Price (₹)
              </label>
              <input
                type="number"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder="Enter target price"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowPriceAlert(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreatePriceAlert}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Set Alert
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
