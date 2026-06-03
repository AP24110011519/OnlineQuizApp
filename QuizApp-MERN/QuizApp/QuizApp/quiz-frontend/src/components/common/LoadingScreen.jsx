import React from 'react';

const LoadingScreen = () => (
  <div className="min-h-screen bg-gray-950 flex items-center justify-center">
    <div className="text-center">
      <div className="w-16 h-16 border-4 border-primary-600/30 border-t-primary-500 rounded-full animate-spin mx-auto mb-4" />
      <p className="text-gray-400 font-medium">Loading...</p>
    </div>
  </div>
);

export default LoadingScreen;
