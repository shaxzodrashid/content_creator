
import React from 'react';

const LightBulbIcon: React.FC<{ className?: string }> = ({ className = "w-6 h-6" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-1.5m-1.5 1.5a6.01 6.01 0 0 1-1.5-1.5m1.5 1.5H12m6.75-3.75a6.01 6.01 0 0 0-1.5-1.5m-1.5 1.5a6.01 6.01 0 0 1-1.5-1.5m1.5 1.5H12m6.75-3.75a6.01 6.01 0 0 0-1.5-1.5m-1.5 1.5H12m-6.75 3.75a6.01 6.01 0 0 1 1.5-1.5m1.5 1.5H12m0 0V6.75m0 0a6.01 6.01 0 0 0 1.5 1.5m-1.5-1.5a6.01 6.01 0 0 1-1.5 1.5m0 0H12" />
  </svg>
);

export default LightBulbIcon;
