import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, Star, Heart, BarChart3, X, Plus, TrendingUp, TrendingDown, Minus } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ComparePage() {
  const [compareList, setCompareList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Load compare list from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('laptopCompareList');
    if (saved) {
      try {
        const ids = JSON.parse(saved);
        if (ids.length > 0) {
          fetchCompareData(ids);
        }
      } catch (e) {
        console.error('Failed to parse saved compare list:', e);
      }
    }
  }, []);

  const fetchCompareData = async (laptopIds) => {
    if (laptopIds.length === 0) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await axios.post(`${API}/compare`, laptopIds);
      setCompareList(response.data.laptops || []);
    } catch (err) {
      console.error('Failed to fetch compare data:', err);
      setError('Failed to load comparison data');
    } finally {
      setLoading(false);
    }
  };

  const addToCompare = async (laptopId) => {
    if (compareList.length >= 3) {
      alert('You can compare up to 3 laptops at once');
      return;
    }
    
    if (compareList.find(l => l.id === laptopId)) {
      alert('This laptop is already in your comparison');
      return;
    }

    try {
      const response = await axios.get(`${API}/laptops/${laptopId}`);
      const newLaptop = response.data.laptop;
      const newList = [...compareList, newLaptop];
      setCompareList(newList);
      
      // Save to localStorage
      localStorage.setItem('laptopCompareList', JSON.stringify(newList.map(l => l.id)));
    } catch (err) {
      console.error('Failed to add laptop to compare:', err);
      alert('Failed to add laptop to comparison');
    }
  };

  const removeFromCompare = (laptopId) => {
    const newList = compareList.filter(l => l.id !== laptopId);
    setCompareList(newList);
    
    // Update localStorage
    if (newList.length > 0) {
      localStorage.setItem('laptopCompareList', JSON.stringify(newList.map(l => l.id)));
    } else {
      localStorage.removeItem('laptopCompareList');
    }
  };

  const clearAll = () => {
    setCompareList([]);
    localStorage.removeItem('laptopCompareList');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-lg text-gray-600">Loading comparison...</span>
          </div>
        </div>
      </div>
    );
  }

  if (compareList.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="text-center">
            <BarChart3 className="mx-auto h-16 w-16 text-gray-400 mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Compare Laptops</h1>
            <p className="text-gray-600 mb-6">Select up to 3 laptops to compare their specifications side by side.</p>
            
            <div className="space-y-4">
              <Link 
                to="/"
                className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-5 h-5 mr-2" />
                Browse Laptops
              </Link>
              
              <p className="text-sm text-gray-500">
                Use the compare button on any laptop card to add it to your comparison
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate(-1)} 
                className="text-gray-600 hover:text-gray-900 inline-flex items-center"
              >
                <ArrowLeft className="w-5 h-5 mr-1" /> Back
              </button>
              <h1 className="text-xl font-semibold text-gray-900">Compare Laptops</h1>
              <span className="text-sm text-gray-500">({compareList.length}/3)</span>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={clearAll}
                className="text-sm text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1 rounded-md transition-colors"
              >
                Clear All
              </button>
              <Link
                to="/"
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add More
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-white rounded-lg border overflow-hidden">
          {/* Laptop Headers */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6 border-b bg-gray-50">
            {compareList.map((laptop, index) => (
              <div key={laptop.id} className="text-center">
                <div className="relative">
                  <button
                    onClick={() => removeFromCompare(laptop.id)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                    title="Remove from comparison"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  
                  <img 
                    src={laptop.image_url} 
                    alt={laptop.name}
                    className="w-full h-32 object-cover rounded-lg mb-3"
                  />
                </div>
                
                <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-2">
                  {laptop.name}
                </h3>
                
                <div className="text-lg font-bold text-blue-600 mb-2">
                  ₹{laptop.price_range?.current?.toLocaleString('en-IN')}
                </div>
                
                <div className="flex items-center justify-center text-yellow-500 mb-2">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="ml-1 text-sm font-medium text-gray-700">{laptop.rating}</span>
                </div>
                
                <Link
                  to={`/l/${laptop.id}`}
                  className="text-xs text-blue-600 hover:text-blue-700 hover:underline"
                >
                  View Details →
                </Link>
              </div>
            ))}
          </div>

          {/* Specs Comparison */}
          <div className="divide-y">
            {/* Basic Info */}
            <ComparisonRow 
              label="Basic Information"
              specs={[
                { label: "Brand", key: "brand" },
                { label: "Model", key: "model" },
                { label: "Category", key: "category" },
                { label: "Weight", key: "weight", suffix: " kg" },
                { label: "Battery Life", key: "battery_life" }
              ]}
              laptops={compareList}
            />

            {/* Performance */}
            <ComparisonRow 
              label="Performance"
              specs={[
                { label: "CPU", key: "performance.cpu" },
                { label: "CPU Brand", key: "performance.cpu_brand" },
                { label: "GPU", key: "performance.gpu" },
                { label: "GPU Brand", key: "performance.gpu_brand" },
                { label: "RAM", key: "performance.ram_size", suffix: "GB" },
                { label: "RAM Type", key: "performance.ram_type" },
                { label: "Storage", key: "performance.storage_size", suffix: "GB" },
                { label: "Storage Type", key: "performance.storage_type" }
              ]}
              laptops={compareList}
            />

            {/* Display */}
            <ComparisonRow 
              label="Display"
              specs={[
                { label: "Size", key: "display.size", suffix: '"' },
                { label: "Resolution", key: "display.resolution" },
                { label: "Panel Type", key: "display.panel_type" },
                { label: "Refresh Rate", key: "display.refresh_rate", suffix: "Hz" },
                { label: "Color Accuracy", key: "display.color_accuracy" },
                { label: "Response Time", key: "display.response_time" }
              ]}
              laptops={compareList}
            />

            {/* Ports */}
            <ComparisonRow 
              label="Connectivity & Ports"
              specs={[
                { label: "Ports", key: "ports", isArray: true }
              ]}
              laptops={compareList}
            />
          </div>
        </div>

        {/* Price Analysis */}
        {compareList.length > 1 && (
          <div className="mt-6 bg-white rounded-lg border p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Price Analysis</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {compareList.map((laptop, index) => {
                const prices = compareList.map(l => l.price_range?.current || 0);
                const currentPrice = laptop.price_range?.current || 0;
                const minPrice = Math.min(...prices);
                const maxPrice = Math.max(...prices);
                
                let priceStatus = "neutral";
                let priceIcon = <Minus className="w-4 h-4 text-gray-400" />;
                let priceText = "Average Price";
                
                if (currentPrice === minPrice && currentPrice < maxPrice) {
                  priceStatus = "best";
                  priceIcon = <TrendingDown className="w-4 h-4 text-green-500" />;
                  priceText = "Best Value";
                } else if (currentPrice === maxPrice && currentPrice > minPrice) {
                  priceStatus = "expensive";
                  priceIcon = <TrendingUp className="w-4 h-4 text-red-500" />;
                  priceText = "Most Expensive";
                }

                return (
                  <div key={laptop.id} className="text-center p-4 border rounded-lg">
                    <div className="text-sm text-gray-500 mb-1">{laptop.brand}</div>
                    <div className="text-lg font-bold text-gray-900 mb-2">
                      ₹{currentPrice.toLocaleString('en-IN')}
                    </div>
                    <div className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
                      priceStatus === "best" ? "bg-green-100 text-green-800" :
                      priceStatus === "expensive" ? "bg-red-100 text-red-800" :
                      "bg-gray-100 text-gray-800"
                    }`}>
                      {priceIcon}
                      {priceText}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ComparisonRow({ label, specs, laptops }) {
  return (
    <div className="p-6">
      <h3 className="font-semibold text-gray-900 mb-4 text-sm uppercase tracking-wide text-gray-500">
        {label}
      </h3>
      
      <div className="space-y-3">
        {specs.map((spec) => (
          <div key={spec.key} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="text-sm font-medium text-gray-700 flex items-center">
              {spec.label}
            </div>
            
            {laptops.map((laptop, index) => (
              <div key={`${laptop.id}-${spec.key}`} className="text-sm text-gray-900">
                {(() => {
                  const value = spec.key.split('.').reduce((obj, key) => obj?.[key], laptop);
                  
                  if (spec.isArray && Array.isArray(value)) {
                    return value.length > 0 ? value.join(', ') : 'N/A';
                  }
                  
                  if (value !== undefined && value !== null && value !== '') {
                    return `${value}${spec.suffix || ''}`;
                  }
                  
                  return 'N/A';
                })()}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
