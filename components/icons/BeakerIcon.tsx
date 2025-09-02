
import React from 'react';

const BeakerIcon: React.FC<{ className?: string }> = ({ className = "w-6 h-6" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 7.5V6.108c0-1.135.845-2.098 1.976-2.192.373-.03.748-.03 1.125 0 1.131.094 1.976 1.057 1.976 2.192V7.5M8.25 7.5h7.5M8.25 7.5V9a.75.75 0 0 1-.75.75H5.625a.75.75 0 0 1-.75-.75V7.5m7.5 0V9A.75.75 0 0 0 15 9.75h2.625a.75.75 0 0 0 .75-.75V7.5m-7.5 0h7.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M5.625 9.75h12.75v8.25A2.25 2.25 0 0 1 16.125 20.25H7.875A2.25 2.25 0 0 1 5.625 18v-8.25Z" />
  </svg>
);

export default BeakerIcon;
