import { useState, useCallback } from 'react';
import { useToast } from './use-toast';

export const useErrorHandler = () => {
  const [errors, setErrors] = useState([]);
  const { toast } = useToast();

  const handleError = useCallback((error, context = '') => {
    const errorMessage = error?.response?.data?.detail || error?.message || 'An unexpected error occurred';
    
    // Add to errors state
    const newError = {
      id: Date.now(),
      message: errorMessage,
      context,
      timestamp: new Date(),
      stack: error?.stack
    };
    
    setErrors(prev => [...prev, newError]);
    
    // Show toast notification
    toast({
      title: "Error",
      description: errorMessage,
      type: "error"
    });
    
    // Log error in development
    if (process.env.NODE_ENV === 'development') {
      console.error(`Error in ${context}:`, error);
    }
    
    return errorMessage;
  }, [toast]);

  const clearError = useCallback((errorId) => {
    setErrors(prev => prev.filter(error => error.id !== errorId));
  }, []);

  const clearAllErrors = useCallback(() => {
    setErrors([]);
  }, []);

  return {
    errors,
    handleError,
    clearError,
    clearAllErrors
  };
};
