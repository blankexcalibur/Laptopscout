import { useState, useEffect, useRef } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Search, Filter, Heart, BarChart3, Cpu, Monitor, HardDrive, Zap, Star, ExternalLink, ChevronDown, X, Plus, ArrowUpDown, TrendingUp, TrendingDown, Minus, ArrowLeft, Clock } from "lucide-react";
import { DataTable } from "./DetailPage";
import { Button, Card, Badge } from './components/ui';
import Navigation from './components/Navigation';
import { ToastProvider } from './components/ui';
import { useToast } from './components/ui';
import LaptopCardSkeleton from './components/ui/LaptopCardSkeleton';
import DetailPageSkeleton from './components/ui/DetailPageSkeleton';
import PriceChart from './components/ui/PriceChart';
import SmartInput from './components/ui/SmartInput';
import Pagination from './components/ui/Pagination';
import AdvancedSort from './components/ui/AdvancedSort';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginForm from './components/auth/LoginForm';
import RegisterForm from './components/auth/RegisterForm';
import ProtectedRoute from './components/auth/ProtectedRoute';
import UserProfile from './components/profile/UserProfile';
import ErrorBoundary from './components/ErrorBoundary';
import UserDashboard from './components/dashboard/UserDashboard';
import ReviewSystem from './components/reviews/ReviewSystem';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Header Component
const Header = ({ onSearchModeChange, searchMode, onSearch }) => {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [query, setQuery] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const searchRef = useRef(null);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches') || '[]';
    setRecentSearches(JSON.parse(saved));
  }, []);

  // Popular search suggestions
  const popularSearches = [
    "Best gaming laptop under ₹80,000",
    "Ultrabook for coding",
    "Laptop with RTX 3060",
    "MacBook Air alternative",
    "Business laptop with i7"
  ];

  // Generate suggestions based on input
  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const filtered = popularSearches.filter(search => 
      search.toLowerCase().includes(query.toLowerCase())
    );
    setSuggestions(filtered);
  }, [query]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (searchQuery = null) => {
    const finalQuery = searchQuery || query.trim();
    if (finalQuery) {
      // Save to recent searches
      const newRecent = [finalQuery, ...recentSearches.filter(s => s !== finalQuery)].slice(0, 5);
      setRecentSearches(newRecent);
      localStorage.setItem('recentSearches', JSON.stringify(newRecent));
      
      const searchData = { 
        query: finalQuery,
      };
      
      if (budgetMax && !isNaN(parseInt(budgetMax))) {
        searchData.budget_max = parseInt(budgetMax);
      }
      
      console.log('Performing search with:', searchData);
      onSearch(searchData);
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setQuery(suggestion);
    handleSearch(suggestion);
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">L</span>
              </div>
              <span className="text-xl font-bold text-gray-900">LaptopScout</span>
            </Link>
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-2xl mx-8">
            <div className="flex flex-col sm:flex-row gap-2 mb-4 justify-center">
              <Button 
                variant={searchMode === "normal" ? "default" : "ghost"}
                onClick={() => onSearchModeChange("normal")}
                className="text-white w-full sm:w-auto"
                size="sm"
              >
                <Search className="w-4 h-4 mr-2" />
                Smart Search
              </Button>
              <Button 
                variant={searchMode === "advanced" ? "default" : "ghost"}
                onClick={() => onSearchModeChange("advanced")}
                className="text-white w-full sm:w-auto"
                size="sm"
              >
                <Filter className="w-4 h-4 mr-2" />
                Advanced Filters
              </Button>
            </div>
            
            {searchMode === "normal" && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1 relative" ref={searchRef}>
                    <input
                      type="text"
                      placeholder="e.g., Best gaming laptop under ₹80,000 with RTX 3060..."
                      className="w-full px-4 py-3 rounded-lg bg-white/20 border border-white/30 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50 text-sm sm:text-base"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setShowSuggestions(true);
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                    />
                    
                    {/* Search Suggestions */}
                    {showSuggestions && (query.trim().length > 0 || recentSearches.length > 0) && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-80 overflow-y-auto">
                        {/* Recent Searches */}
                        {recentSearches.length > 0 && (
                          <div className="p-3 border-b border-gray-100">
                            <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                              <Clock className="w-3 h-3" />
                              Recent Searches
                            </div>
                            {recentSearches.map((search, index) => (
                              <button
                                key={index}
                                onClick={() => handleSuggestionClick(search)}
                                className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md flex items-center gap-2"
                              >
                                <Search className="w-3 h-3 text-gray-400" />
                                {search}
                              </button>
                            ))}
                          </div>
                        )}
                        
                        {/* Suggestions */}
                        {suggestions.length > 0 && (
                          <div className="p-3">
                            <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                              <TrendingUp className="w-3 h-3" />
                              Popular Searches
                            </div>
                            {suggestions.map((suggestion, index) => (
                              <button
                                key={index}
                                onClick={() => handleSuggestionClick(suggestion)}
                                className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        )}
                        
                        {/* Quick Actions */}
                        <div className="p-3 border-t border-gray-100">
                          <div className="text-xs text-gray-500 mb-2">Quick Actions</div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => handleSuggestionClick("Best laptop under ₹50,000")}
                              className="text-left px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-md"
                            >
                              Under ₹50K
                            </button>
                            <button
                              onClick={() => handleSuggestionClick("Gaming laptop with RTX")}
                              className="text-left px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-md"
                            >
                              Gaming RTX
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="w-full sm:w-32">
                    <input
                      type="number"
                      placeholder="Max ₹"
                      className="w-full px-4 py-3 rounded-lg bg-white/20 border border-white/30 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50 text-sm sm:text-base"
                      value={budgetMax}
                      onChange={(e) => setBudgetMax(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                    />
                  </div>
                  
                  <Button onClick={() => handleSearch()} size="lg" className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto">
                    <Search className="w-5 h-5" />
                    <span className="sm:hidden ml-2">Search</span>
                  </Button>
                </div>
                
                <div className="mt-3 text-xs sm:text-sm text-white/70">
                  Try: "Best laptop under 50000", "Gaming laptop with i7 and RTX", "Ultrabook for coding"
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex items-center space-x-4">
            <Link to="/compare" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">
              Compare
            </Link>
            
            {isAuthenticated ? (
              <>
                <Link to="/wishlist" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">
                  Wishlist
                </Link>
                
                {/* User Menu */}
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-medium text-sm">
                        {user?.full_name?.charAt(0) || 'U'}
                      </span>
                    </div>
                    <span>{user?.full_name}</span>
                  </button>
                  
                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50">
                      <Link
                        to="/profile"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        Profile
                      </Link>
                      <button
                        onClick={logout}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">
                  Sign In
                </Link>
                <Link to="/register">
                  <Button size="sm">Sign Up</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
};

// Advanced Search Component
const AdvancedSearch = ({ onSearch, filterOptions }) => {
  const [filters, setFilters] = useState({
    cpu_brand: [],
    cpu_models: [],
    gpu_brand: [],
    gpu_models: [],
    ram_size: [],
    storage_type: [],
    category: [],
    budget_min: "",
    budget_max: "",
    display_size: [],
    refresh_rate: []
  });
  
  const [showFilters, setShowFilters] = useState({});
  const [searchQueries, setSearchQueries] = useState({
    cpu_search: "",
    gpu_search: "",
    ram_search: "",
    storage_search: ""
  });

  // CPU and GPU model suggestions (you can expand this)
  const cpuModels = {
    "Intel": ["i3-1115G4", "i5-1135G7", "i5-1235U", "i7-1165G7", "i7-1260P", "i7-1360P", "i9-12900H"],
    "AMD": ["Ryzen 3 5300U", "Ryzen 5 5500U", "Ryzen 5 5600H", "Ryzen 7 5700U", "Ryzen 7 6800H", "Ryzen 9 6900HX"],
    "Apple": ["M1", "M1 Pro", "M1 Max", "M2", "M2 Pro", "M2 Max", "M3", "M3 Pro", "M3 Max"]
  };

  const gpuModels = {
    "NVIDIA": ["GTX 1650", "GTX 1660 Ti", "RTX 2050", "RTX 3050", "RTX 3060", "RTX 3070", "RTX 3080", "RTX 4060", "RTX 4070"],
    "AMD": ["Radeon 5500M", "Radeon 5600M", "Radeon 6600M", "Radeon 6700M", "Radeon 6800M"],
    "Intel": ["Iris Xe Graphics", "UHD Graphics 620", "UHD Graphics 730"],
    "Apple": ["Apple M1 8-core GPU", "Apple M2 10-core GPU", "Apple M3 10-core GPU"]
  };
  
  const toggleFilter = (filterName) => {
    setShowFilters(prev => ({ 
      ...prev, 
      [filterName]: !prev[filterName]
    }));
    // Close other dropdowns when opening one
    Object.keys(showFilters).forEach(key => {
      if (key !== filterName) {
        setShowFilters(prev => ({ ...prev, [key]: false }));
      }
    });
  };
  
  const updateFilter = (filterName, value, isMultiple = true) => {
    if (isMultiple) {
      setFilters(prev => ({
        ...prev,
        [filterName]: prev[filterName].includes(value)
          ? prev[filterName].filter(v => v !== value)
          : [...prev[filterName], value]
      }));
    } else {
      setFilters(prev => ({ ...prev, [filterName]: value }));
    }
  };
  
  const handleSearch = () => {
    const cleanFilters = {};
    
    // Process array filters
    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value) && value.length > 0) {
        cleanFilters[key] = value;
      } else if (!Array.isArray(value) && value !== "" && value !== null) {
        // Convert budget strings to numbers
        if (key.includes('budget') && value) {
          cleanFilters[key] = parseInt(value);
        } else if (value) {
          cleanFilters[key] = value;
        }
      }
    });
    
    console.log('Advanced search filters:', cleanFilters);
    onSearch(cleanFilters);
  };
  
  const clearFilters = () => {
    setFilters({
      cpu_brand: [],
      gpu_brand: [],
      ram_size: [],
      storage_type: [],
      category: [],
      budget_min: "",
      budget_max: "",
      display_size: [],
      refresh_rate: []
    });
    setShowFilters({});
    setSearchQueries({ cpu_search: "", gpu_search: "", ram_search: "", storage_search: "" });
  };

  // Add this new function for price range
  const handlePriceRangeChange = (values) => {
    setPriceRange(values);
    setFilters(prev => ({
      ...prev,
      budget_min: values[0],
      budget_max: values[1]
    }));
  };
  
  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.filter-dropdown')) {
        setShowFilters({});
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!filterOptions) return null;
  
  return (
    <div className="bg-gray-50 border-b border-gray-200 py-6">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
          
          {/* CPU Brand Filter */}
          <div className="relative filter-dropdown">
            <button
              onClick={() => toggleFilter("cpu_brand")}
              className="w-full flex items-center justify-between px-4 py-3 bg-white border border-gray-300 rounded-lg hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              type="button"
            >
              <span className="text-sm font-medium text-gray-700">
                CPU Brand {filters.cpu_brand.length > 0 && (
                  <span className="ml-1 bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full text-xs">
                    {filters.cpu_brand.length}
                  </span>
                )}
              </span>
              <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showFilters.cpu_brand ? 'rotate-180' : ''}`} />
            </button>
            {showFilters.cpu_brand && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 max-h-48 overflow-y-auto">
                <div className="p-2">
                  {filterOptions.cpu_brands?.map(brand => (
                    <label key={brand} className="flex items-center px-3 py-2 hover:bg-blue-50 rounded cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={filters.cpu_brand.includes(brand)}
                        onChange={() => updateFilter("cpu_brand", brand)}
                        className="mr-3 rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{brand}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* GPU Brand Filter */}
          <div className="relative filter-dropdown">
            <button
              onClick={() => toggleFilter("gpu_brand")}
              className="w-full flex items-center justify-between px-4 py-3 bg-white border border-gray-300 rounded-lg hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              type="button"
            >
              <span className="text-sm font-medium text-gray-700">
                GPU Brand {filters.gpu_brand.length > 0 && (
                  <span className="ml-1 bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full text-xs">
                    {filters.gpu_brand.length}
                  </span>
                )}
              </span>
              <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showFilters.gpu_brand ? 'rotate-180' : ''}`} />
            </button>
            {showFilters.gpu_brand && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                <div className="p-2">
                  {filterOptions.gpu_brands?.map(brand => (
                    <label key={brand} className="flex items-center px-3 py-2 hover:bg-blue-50 rounded cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={filters.gpu_brand.includes(brand)}
                        onChange={() => updateFilter("gpu_brand", brand)}
                        className="mr-3 rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{brand}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RAM Size Filter */}
          <div className="relative filter-dropdown">
            <button
              onClick={() => toggleFilter("ram_size")}
              className="w-full flex items-center justify-between px-4 py-3 bg-white border border-gray-300 rounded-lg hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              type="button"
            >
              <span className="text-sm font-medium text-gray-700">
                RAM Size {filters.ram_size.length > 0 && (
                  <span className="ml-1 bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full text-xs">
                    {filters.ram_size.length}
                  </span>
                )}
              </span>
              <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showFilters.ram_size ? 'rotate-180' : ''}`} />
            </button>
            {showFilters.ram_size && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                <div className="p-2">
                  {filterOptions.ram_sizes?.map(size => (
                    <label key={size} className="flex items-center px-3 py-2 hover:bg-blue-50 rounded cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={filters.ram_size.includes(size)}
                        onChange={() => updateFilter("ram_size", size)}
                        className="mr-3 rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{size}GB</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Category Filter */}
          <div className="relative filter-dropdown">
            <button
              onClick={() => toggleFilter("category")}
              className="w-full flex items-center justify-between px-4 py-3 bg-white border border-gray-300 rounded-lg hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              type="button"
            >
              <span className="text-sm font-medium text-gray-700">
                Category {filters.category.length > 0 && (
                  <span className="ml-1 bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full text-xs">
                    {filters.category.length}
                  </span>
                )}
              </span>
              <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showFilters.category ? 'rotate-180' : ''}`} />
            </button>
            {showFilters.category && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                <div className="p-2">
                  {filterOptions.categories?.map(category => (
                    <label key={category} className="flex items-center px-3 py-2 hover:bg-blue-50 rounded cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={filters.category.includes(category)}
                        onChange={() => updateFilter("category", category)}
                        className="mr-3 rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{category}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Smart Search Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <SmartInput
            label="Search CPU Models"
            value={searchQueries.cpu_search}
            onChange={(value) => setSearchQueries(prev => ({ ...prev, cpu_search: value }))}
            placeholder="e.g., i7-1260P, Ryzen 7 6800H"
            suggestions={filters.cpu_brand.flatMap(brand => cpuModels[brand] || [])}
            onSuggestionSelect={(suggestion) => {
              updateFilter("cpu_models", suggestion);
              setSearchQueries(prev => ({ ...prev, cpu_search: "" }));
            }}
          />
          
          <SmartInput
            label="Search GPU Models"
            value={searchQueries.gpu_search}
            onChange={(value) => setSearchQueries(prev => ({ ...prev, gpu_search: value }))}
            placeholder="e.g., RTX 3060, GTX 1650"
            suggestions={filters.gpu_brand.flatMap(brand => gpuModels[brand] || [])}
            onSuggestionSelect={(suggestion) => {
              updateFilter("gpu_models", suggestion);
              setSearchQueries(prev => ({ ...prev, gpu_search: "" }));
            }}
          />
        </div>
        
        {/* Budget Range */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">Min Budget</label>
            <div className="relative">
              <input
                type="number"
                placeholder="Min ₹"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                value={filters.budget_min}
                onChange={(e) => updateFilter("budget_min", e.target.value, false)}
              />
              <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">₹</span>
            </div>
          </div>
          
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">Max Budget</label>
            <div className="relative">
              <input
                type="number"
                placeholder="Max ₹"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                value={filters.budget_max}
                onChange={(e) => updateFilter("budget_max", e.target.value, false)}
              />
              <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">₹</span>
            </div>
          </div>
        </div>

        {/* Active Filters Display */}
        {Object.values(filters).some(v => Array.isArray(v) ? v.length > 0 : v !== "" && v !== null) && (
          <div className="mb-6 p-4 bg-white border rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-700">Active Filters</h3>
              <button
                onClick={clearFilters}
                className="text-sm text-red-600 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-md transition-colors"
              >
                Clear All
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(filters).map(([key, value]) => {
                if (Array.isArray(value) && value.length > 0) {
                  return value.map((v, i) => (
                    <span key={`${key}-${i}`} className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {key.replace('_', ' ')}: {v}
                      <button
                        onClick={() => updateFilter(key, v)}
                        className="ml-2 text-blue-600 hover:text-blue-800"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ));
                } else if (value !== "" && value !== null) {
                  return (
                    <span key={key} className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {key.replace('_', ' ')}: {value}
                      <button
                        onClick={() => updateFilter(key, "")}
                        className="ml-2 text-blue-600 hover:text-blue-800"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                }
                return null;
              })}
            </div>
          </div>
        )}
        
        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Button onClick={handleSearch} className="flex-1 sm:flex-none">
            <Search className="w-4 h-4 mr-2" />
            Apply Filters
          </Button>
          <Button variant="outline" onClick={clearFilters} className="flex-1 sm:flex-none">
            <X className="w-4 h-4 mr-2" />
            Clear All
          </Button>
        </div>
      </div>
    </div>
  );
};

// Laptop Card Component
const LaptopCard = ({ laptop, onWishlist, onCompare, isInWishlist = false, isSelected = false }) => {
  const [isHovered, setIsHovered] = useState(false);
  const navigate = useNavigate();
  
  return (
    <Link to={`/l/${laptop.id}`} className="block">
      <Card 
        className="overflow-hidden cursor-pointer group" 
        hover={true}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="relative">
          <img 
            src={laptop.image_url} 
            alt={laptop.name}
            className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button 
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onWishlist(laptop.id);
              }}
              className={`p-2 rounded-full backdrop-blur-sm transition-all duration-200 hover:scale-110 ${isInWishlist ? 'bg-red-500 text-white shadow-lg' : 'bg-white/90 text-gray-700 hover:bg-red-50 hover:text-red-600'}`}
              title="Add to Wishlist"
            >
              <Heart className={`w-4 h-4 ${isInWishlist ? 'fill-current' : ''}`} />
            </button>
            <button 
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onCompare(laptop.id);
              }}
              className={`p-2 rounded-full backdrop-blur-sm transition-all duration-200 hover:scale-110 ${isSelected ? 'bg-blue-500 text-white shadow-lg' : 'bg-white/90 text-gray-700 hover:bg-blue-50 hover:text-blue-600'}`}
              title="Add to Compare"
            >
              <BarChart3 className="w-4 h-4" />
            </button>
          </div>
          
          <div className="absolute top-3 left-3">
            <Badge variant="primary" className="text-xs font-semibold">{laptop.category}</Badge>
          </div>
          
          <div className="absolute bottom-3 left-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <div className="bg-black/70 backdrop-blur-sm rounded-lg p-2 text-white text-xs">
              <div className="grid grid-cols-2 gap-1">
                <span>{laptop.display.size}" {laptop.display.panel_type}</span>
                <span>{laptop.display.refresh_rate}Hz</span>
                <span>{laptop.performance.ram_size}GB RAM</span>
                <span>{laptop.performance.storage_size}GB SSD</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="p-4">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-lg text-gray-900 line-clamp-2 flex-1 pr-2">{laptop.name}</h3>
            <div className="flex items-center">
              <Star className="w-4 h-4 text-yellow-400 fill-current" />
              <span className="text-sm text-gray-600 ml-1 font-medium">{laptop.rating}</span>
            </div>
          </div>
          
          <div className="text-2xl font-bold text-blue-600 mb-3">
            ₹{laptop.price_range.current.toLocaleString('en-IN')}
            {laptop.price_range.current < laptop.price_range.max && (
              <span className="text-sm text-gray-400 line-through ml-2">
                ₹{laptop.price_range.max.toLocaleString('en-IN')}
              </span>
            )}
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Cpu className="w-4 h-4 text-gray-400" />
              <span>{laptop.performance.cpu}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Zap className="w-4 h-4 text-gray-400" />
              <span className="truncate">{laptop.performance.gpu}</span>
            </div>
            
            {isHovered && (
              <div className="space-y-1 text-sm text-gray-600 animate-fade-in">
                <div className="flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-gray-400" />
                  <span>{laptop.performance.ram_size}GB {laptop.performance.ram_type} RAM</span>
                </div>
                <div className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-gray-400" />
                  <span>{laptop.performance.storage_size}GB {laptop.performance.storage_type}</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Monitor className="w-3 h-3 text-gray-400" />
                  <span>{laptop.display.size}" {laptop.display.resolution}</span>
                </div>
              </div>
            )}
            
            <div className="flex gap-1 mt-2">
              <Badge variant={laptop.performance.cpu_brand === 'Intel' ? 'primary' : 'default'} className="text-xs">
                {laptop.performance.cpu_brand}
              </Badge>
              <Badge variant={laptop.performance.gpu_brand === 'NVIDIA' ? 'success' : 'default'} className="text-xs">
                {laptop.performance.gpu_brand}
              </Badge>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
};

// Results Section
const ResultsSection = ({ results, loading, onSort, sortBy, sortOrder, onPageChange, currentPage = 1 }) => {
  const [wishlist, setWishlist] = useState(new Set());
  const [compareList, setCompareList] = useState(new Set());
  const navigate = useNavigate();
  const toast = useToast();
  
  const handleWishlist = async (laptopId) => {
    try {
      // Call API to add/remove from wishlist
      await axios.post(`${API}/wishlist`, null, {
        params: { laptop_id: laptopId, user_id: "default_user" }
      });
      
      setWishlist(prev => {
        const newSet = new Set(prev);
        if (newSet.has(laptopId)) {
          newSet.delete(laptopId);
        } else {
          newSet.add(laptopId);
        }
        return newSet;
      });
    } catch (error) {
      console.error('Error updating wishlist:', error);
    }
  };
  
  const handleCompare = (laptopId) => {
    setCompareList(prev => {
      const newSet = new Set(prev);
      if (newSet.has(laptopId)) {
        newSet.delete(laptopId);
      } else if (newSet.size < 3) {
        newSet.add(laptopId);
      } else {
        toast.warning("Select more laptops", "You can compare up to 3 laptops at once");
      }
      return newSet;
    });
  };
  
  const handleCompareNow = async () => {
    if (compareList.size < 2) {
      toast.warning("Select more laptops", "Please select at least 2 laptops to compare");
      return;
    }
    
    try {
      const response = await axios.post(`${BACKEND_URL}/api/compare`, Array.from(compareList));
      console.log('Comparison data:', response.data);
      navigate('/compare');
    } catch (error) {
      console.error('Error comparing laptops:', error);
      toast.error("Comparison failed", "Please try again later");
    }
  };
  
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <LaptopCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }
  
  if (!results || !results.laptops || results.laptops.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No laptops found</h3>
          <p className="text-gray-600 mb-4">Try adjusting your search criteria or filters.</p>
          <div className="text-sm text-gray-500">
            <p>Search suggestions:</p>
            <ul className="mt-2 space-y-1">
              <li>• Try broader terms like "gaming laptop" or "ultrabook"</li>
              <li>• Increase your budget range</li>
              <li>• Remove some specific filters</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
      {/* Results Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Found {results.total} laptop{results.total !== 1 ? 's' : ''}
          </h2>
          {results.llm_analysis && (
            <p className="text-sm text-gray-600 mt-1">AI-powered search results</p>
          )}
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          {/* View Mode Toggle */}
          <div className="flex border border-gray-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-2 text-sm font-medium transition-colors ${
                viewMode === 'grid' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-2 text-sm font-medium transition-colors ${
                viewMode === 'list' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              List
            </button>
          </div>

          {compareList.size > 0 && (
            <Button 
              variant="outline" 
              onClick={handleCompareNow}
              className="w-full sm:w-auto"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Compare ({compareList.size})
            </Button>
          )}
          
          {wishlist.size > 0 && (
            <Button 
              variant="outline" 
              className="w-full sm:w-auto"
            >
              <Heart className="w-4 h-4 mr-2" />
              Wishlist ({wishlist.size})
            </Button>
          )}
          
          {/* Advanced Sorting */}
          <AdvancedSort
            currentSort={sortBy}
            currentOrder={sortOrder}
            onSortChange={onSort}
          />
        </div>
      </div>
      
      {/* Active Filters Display */}
      {results.applied_filters && Object.keys(results.applied_filters).length > 0 && (
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-gray-700">Active filters:</span>
            {Object.entries(results.applied_filters).map(([key, value]) => (
              <Badge key={key} variant="default" className="text-xs">
                {key}: {Array.isArray(value) ? value.join(', ') : value}
              </Badge>
            ))}
          </div>
        </div>
      )}
      
      {/* Laptop Grid/List */}
      <div className={`${
        viewMode === 'grid' 
          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6'
          : 'space-y-4'
      }`}>
        {results.laptops.map(laptop => (
          <LaptopCard
            key={laptop.id}
            laptop={laptop}
            onWishlist={handleWishlist}
            onCompare={handleCompare}
            isInWishlist={wishlist.has(laptop.id)}
            isSelected={compareList.has(laptop.id)}
            viewMode={viewMode}
          />
        ))}
      </div>
      
      {/* Pagination */}
      {results.total > results.laptops.length && (
        <div className="mt-8">
          <Pagination
            currentPage={currentPage}
            totalPages={Math.ceil(results.total / 20)}
            onPageChange={onPageChange}
            totalItems={results.total}
            itemsPerPage={20}
          />
        </div>
      )}
    </div>
  );
};

// Main App Component
const Home = () => {
  const [searchMode, setSearchMode] = useState("normal");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filterOptions, setFilterOptions] = useState(null);
  const [sortBy, setSortBy] = useState("rating");
  const [sortOrder, setSortOrder] = useState("desc");
  const [error, setError] = useState(null);
  
  useEffect(() => {
    fetchFilterOptions();
    fetchInitialLaptops();
  }, []);

  // Add keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl/Cmd + K for search focus
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        // Focus search input
        const searchInput = document.querySelector('input[placeholder*="gaming laptop"]');
        if (searchInput) searchInput.focus();
      }
      
      // Escape to close modals/dropdowns
      if (e.key === 'Escape') {
        // Close any open dropdowns
        setShowFilters({});
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
  
  const fetchFilterOptions = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/filters/options`);
      setFilterOptions(response.data);
      console.log('Filter options loaded:', response.data);
    } catch (error) {
      console.error('Error fetching filter options:', error);
      setError('Failed to load filter options');
    }
  };
  
  const fetchInitialLaptops = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/laptops?sort_by=${sortBy}&sort_order=${sortOrder}`);
      setResults(response.data);
      console.log('Initial laptops loaded:', response.data);
    } catch (error) {
      console.error('Error fetching laptops:', error);
      setError('Failed to load laptops');
    } finally {
      setLoading(false);
    }
  };
  
  const handleNormalSearch = async (searchQuery) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('Sending search request:', searchQuery);
      const response = await axios.post(`${BACKEND_URL}/api/search`, searchQuery);
      console.log('Search response:', response.data);
      
      setResults(response.data);
      
      // Show helpful message if no results
      if (response.data.laptops.length === 0) {
        console.log('No laptops found for query:', searchQuery);
      }
    } catch (error) {
      console.error('Error searching laptops:', error);
      setError(`Search failed: ${error.response?.data?.detail || error.message}`);
      
      // Show fallback results in case of search error
      try {
        const fallbackResponse = await axios.get(`${API}/laptops`);
        setResults(fallbackResponse.data);
      } catch (fallbackError) {
        console.error('Fallback also failed:', fallbackError);
      }
    } finally {
      setLoading(false);
    }
  };
  
  const handleAdvancedSearch = async (filters) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('Sending advanced search request:', filters);
      const response = await axios.post(`${BACKEND_URL}/api/search/advanced`, filters);
      console.log('Advanced search response:', response.data);
      
      setResults(response.data);
      
      if (response.data.laptops.length === 0) {
        console.log('No laptops found for filters:', filters);
      }
    } catch (error) {
      console.error('Error with advanced search:', error);
      setError(`Advanced search failed: ${error.response?.data?.detail || error.message}`);
      
      // Show fallback results
      try {
        const fallbackResponse = await axios.get(`${API}/laptops`);
        setResults(fallbackResponse.data);
      } catch (fallbackError) {
        console.error('Fallback also failed:', fallbackError);
      }
    } finally {
      setLoading(false);
    }
  };
  
  const handleSort = (field, order) => {
    setSortBy(field);
    setSortOrder(order);
    
    if (results && results.laptops && results.laptops.length > 0) {
      const sorted = [...results.laptops].sort((a, b) => {
        let aVal, bVal;
        
        if (field === 'price') {
          aVal = a.price_range.current;
          bVal = b.price_range.current;
        } else {
          aVal = a[field];
          bVal = b[field];
        }
        
        if (typeof aVal === 'string') {
          return order === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
        }
        
        return order === 'asc' ? aVal - bVal : bVal - aVal;
      });
      
      setResults(prev => ({ ...prev, laptops: sorted }));
      console.log(`Sorted by ${field} ${order}:`, sorted.map(l => ({ name: l.name, value: field === 'price' ? l.price_range.current : l[field] })));
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        onSearchModeChange={setSearchMode}
        searchMode={searchMode}
        onSearch={handleNormalSearch}
      />
      
      {searchMode === "advanced" && (
        <AdvancedSearch 
          onSearch={handleAdvancedSearch}
          filterOptions={filterOptions}
        />
      )}
      
      {error && (
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <X className="h-5 w-5 text-red-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Search Error</h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>{error}</p>
                </div>
                <div className="mt-4">
                  <div className="-mx-2 -my-1.5 flex">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setError(null)}
                      className="text-red-800 hover:bg-red-100"
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <ResultsSection 
        results={results}
        loading={loading}
        onSort={handleSort}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onPageChange={fetchInitialLaptops} // Pass the function to update results
        currentPage={1} // Assuming current page is 1 for initial load
      />
    </div>
  );
};

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <div className="App">
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/l/:id" element={<DetailPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/wishlist" element={
                <ProtectedRoute>
                  <WishlistPage />
                </ProtectedRoute>
              } />
              <Route path="/login" element={
                <ProtectedRoute requireAuth={false}>
                  <LoginForm />
                </ProtectedRoute>
              } />
              <Route path="/register" element={
                <ProtectedRoute requireAuth={false}>
                  <RegisterForm />
                </ProtectedRoute>
              } />
              <Route path="/profile" element={
                <ProtectedRoute>
                  <UserProfile />
                </ProtectedRoute>
              } />
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <UserDashboard />
                </ProtectedRoute>
              } />
            </Routes>
          </BrowserRouter>
        </div>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;