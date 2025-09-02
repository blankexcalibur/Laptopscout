import React, { useState, useEffect, useRef, useMemo } from 'react';

export default function VirtualList({
  items,
  itemHeight = 80,
  containerHeight = 400,
  renderItem,
  className = ""
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef(null);

  const totalHeight = items.length * itemHeight;
  const visibleItemCount = Math.ceil(containerHeight / itemHeight);
  const startIndex = Math.floor(scrollTop / itemHeight);
  const endIndex = Math.min(startIndex + visibleItemCount + 1, items.length);

  const visibleItems = useMemo(() => {
    return items.slice(startIndex, endIndex).map((item, index) => ({
      ...item,
      virtualIndex: startIndex + index
    }));
  }, [items, startIndex, endIndex]);

  const handleScroll = (e) => {
    setScrollTop(e.target.scrollTop);
  };

  const getTransform = (virtualIndex) => {
    return `translateY(${virtualIndex * itemHeight}px)`;
  };

  return (
    <div
      ref={containerRef}
      className={`overflow-auto ${className}`}
      style={{ height: containerHeight }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        {visibleItems.map((item) => (
          <div
            key={item.virtualIndex}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: itemHeight,
              transform: getTransform(item.virtualIndex)
            }}
          >
            {renderItem(item, item.virtualIndex)}
          </div>
        ))}
      </div>
    </div>
  );
}
