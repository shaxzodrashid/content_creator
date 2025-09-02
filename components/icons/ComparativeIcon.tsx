import React from 'react';

const ComparativeIcon: React.FC<{ className?: string }> = ({ className = "w-6 h-6" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0 0 12 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c-.618.074-1.244.14-1.875.195m-11.625 0c-.631-.055-1.259-.121-1.875-.195M12 4.5v.75m0-1.5V3m0 12v-6.75m0 6.75a.75.75 0 0 1-.75.75h-3.75a.75.75 0 0 1 0-1.5h3.75a.75.75 0 0 1 .75.75Zm0 0h.008v.008H12v-.008Zm0-6.75a.75.75 0 0 0 .75.75h3.75a.75.75 0 0 0 0-1.5h-3.75a.75.75 0 0 0-.75.75Zm0 0h.008v.008H12v-.008z" />
    </svg>
);

export default ComparativeIcon;
