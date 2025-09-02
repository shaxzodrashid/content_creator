
import React from 'react';

const NewspaperIcon: React.FC<{ className?: string }> = ({ className = "w-6 h-6" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-12h.008v.008H18V10.5m-3 0h.008v.008H15V10.5m-3 0h.008v.008H12V10.5m-3 0h.008v.008H9V10.5m-3 0h.008v.008H6V10.5m-3 0h.008v.008H3V10.5m18 0h-2.25m-13.5 0H3.75m14.25 0a3 3 0 0 0-3-3h-1.5a3 3 0 0 0-3 3m-4.5 0a3 3 0 0 1 3-3h1.5a3 3 0 0 1 3 3m0 0h-2.25m-13.5 0H3.75m14.25 0v10.5a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5V10.5" />
  </svg>
);

export default NewspaperIcon;
