import React, { useState } from 'react';
import { Bell, TrendingDown, Mail, Smartphone, X } from 'lucide-react';
import Button from './Button';

export default function PriceAlertModal({ 
  laptop, 
  isOpen, 
  onClose, 
  onCreateAlert 
}) {
  const [alertType, setAlertType] = useState('email');
  const [targetPrice, setTargetPrice] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [frequency, setFrequency] = useState('daily');

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!targetPrice || isNaN(parseInt(targetPrice))) {
      alert('Please enter a valid target price');
      return;
    }

    if (alertType === 'email' && !email) {
      alert('Please enter your email address');
      return;
    }

    if (alertType === 'phone' && !phone) {
      alert('Please enter your phone number');
      return;
    }

    const alertData = {
      laptopId: laptop.id,
      targetPrice: parseInt(targetPrice),
      type: alertType,
      contact: alertType === 'email' ? email : phone,
      frequency
    };

    onCreateAlert(alertData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Set Price Alert</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center gap-3">
              <img 
                src={laptop.image_url} 
                alt={laptop.name}
                className="w-16 h-16 object-cover rounded-lg"
              />
              <div>
                <h3 className="font-medium text-gray-900 text-sm">{laptop.name}</h3>
                <p className="text-sm text-gray-600">Current: ₹{laptop.price_range?.current?.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Target Price */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Price (₹)
              </label>
              <input
                type="number"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder="Enter your target price"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                We'll notify you when the price drops below this amount
              </p>
            </div>

            {/* Alert Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notification Method
              </label>
              <div className="flex gap-3">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="email"
                    checked={alertType === 'email'}
                    onChange={(e) => setAlertType(e.target.value)}
                    className="mr-2"
                  />
                  <Mail className="w-4 h-4 mr-1" />
                  Email
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="phone"
                    checked={alertType === 'phone'}
                    onChange={(e) => setAlertType(e.target.value)}
                    className="mr-2"
                  />
                  <Smartphone className="w-4 h-4 mr-1" />
                  SMS
                </label>
              </div>
            </div>

            {/* Contact Input */}
            {alertType === 'email' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
            )}

            {/* Frequency */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Alert Frequency
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="immediate">Immediate</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1"
              >
                <Bell className="w-4 h-4 mr-2" />
                Set Alert
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
