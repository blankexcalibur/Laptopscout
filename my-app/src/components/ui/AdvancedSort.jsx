import React, { useState } from 'react';
import { ArrowUpDown, TrendingUp, TrendingDown, Star, DollarSign, Zap, Monitor } from 'lucide-react';
import Button from './Button';

const sortOptions = [
  { 
    key: 'rating', 
    label: 'Rating', 
    icon: Star,
    description: 'Sort by user ratings'
  },
  { 
    key: 'price', 
    label: 'Price', 
    icon: DollarSign,
    description: 'Sort by current price'
  },
  { 
    key: 'performance', 
    label: 'Performance', 
    icon: Zap,
    description: 'Sort by performance score'
  },
  { 
    key: 'display', 
    label: 'Display', 
    icon: Monitor,
    description: 'Sort by display quality'
  },
  { 
    key: 'name', 
    label: 'Name', 
    icon: ArrowUpDown,
    description: 'Sort alphabetically'
  }
];

export default function AdvancedSort({ 
  currentSort, 
  currentOrder, 
  onSortChange,
  className = "" 
}) {
  const [showSortMenu, setShowSortMenu] = useState(false);

  const handleSort = (key, order) => {
    onSortChange(key, order);
    setShowSortMenu(false);
  };

  const getCurrentSortLabel = () => {
    const option = sortOptions.find(opt => opt.key === currentSort);
    return option ? option.label : 'Sort by';
  };

  const getCurrentSortIcon = () => {
    const option = sortOptions.find(opt => opt.key === currentSort);
    return option ? option.icon : ArrowUpDown;
  };

  const Icon = getCurrentSortIcon();

  return (
    <div className={`relative ${className}`}>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowSortMenu(!showSortMenu)}
        className="flex items-center gap-2"
      >
        <Icon className="w-4 h-4" />
        {getCurrentSortLabel()}
        {currentOrder === 'asc' ? (
          <TrendingUp className="w-4 h-4" />
        ) : (
          <TrendingDown className="w-4 h-4" />
        )}
      </Button>

      {showSortMenu && (
        <div className="absolute top-full right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
          <div className="p-2">
            <div className="text-xs font-medium text-gray-500 px-3 py-2 border-b border-gray-100">
              Sort Options
            </div>
            
            {sortOptions.map((option) => {
              const OptionIcon = option.icon;
              const isActive = currentSort === option.key;
              
              return (
                <div key={option.key} className="p-2">
                  <div className="text-sm font-medium text-gray-700 mb-1">
                    {option.label}
                  </div>
                  <div className="text-xs text-gray-500 mb-2">
                    {option.description}
                  </div>
                  
                  <div className="flex gap-1">
                    <Button
                      variant={isActive && currentOrder === 'asc' ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleSort(option.key, 'asc')}
                      className="flex-1 text-xs"
                    >
                      <TrendingUp className="w-3 h-3 mr-1" />
                      Low to High
                    </Button>
                    
                    <Button
                      variant={isActive && currentOrder === 'desc' ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleSort(option.key, 'desc')}
                      className="flex-1 text-xs"
                    >
                      <TrendingDown className="w-3 h-3 mr-1" />
                      High to Low
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
