import React from 'react';

const Card = ({ 
  children, 
  className = "", 
  hover = false, 
  padding = "default",
  ...props 
}) => {
  const paddingClasses = {
    none: "",
    sm: "p-3",
    default: "p-4",
    lg: "p-6",
    xl: "p-8"
  };
  
  return (
    <div 
      className={`bg-white rounded-xl border border-gray-200 shadow-sm ${hover ? 'hover:shadow-lg hover:border-gray-300 transition-all duration-200' : ''} ${paddingClasses[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
