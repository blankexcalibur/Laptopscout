import React from 'react';

const Skeleton = ({ 
  variant = "text", 
  width, 
  height, 
  className = "",
  lines = 1 
}) => {
  const baseClasses = "animate-pulse bg-gray-200 rounded";
  
  if (variant === "text") {
    return (
      <div className={className}>
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={`${baseClasses} mb-2 ${i === lines - 1 ? 'w-3/4' : 'w-full'}`}
            style={{ height: height || '1rem' }}
          />
        ))}
      </div>
    );
  }
  
  if (variant === "avatar") {
    return (
      <div 
        className={`${baseClasses} ${className}`}
        style={{ 
          width: width || '2.5rem', 
          height: height || '2.5rem' 
        }}
      />
    );
  }
  
  if (variant === "image") {
    return (
      <div 
        className={`${baseClasses} ${className}`}
        style={{ 
          width: width || '100%', 
          height: height || '200px' 
        }}
      />
    );
  }
  
  if (variant === "button") {
    return (
      <div 
        className={`${baseClasses} ${className}`}
        style={{ 
          width: width || '80px', 
          height: height || '36px' 
        }}
      />
    );
  }
  
  return (
    <div 
      className={`${baseClasses} ${className}`}
      style={{ width, height }}
    />
  );
};

export default Skeleton;
