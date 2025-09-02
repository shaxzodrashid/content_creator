
import React from 'react';

const UserGroupIcon: React.FC<{ className?: string }> = ({ className = "w-6 h-6" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m-7.5-2.962c.51.056 1.02.086 1.5.086m-1.5 0c-.51 0-1.02-.03-1.5-.086m7.5 0a9.094 9.094 0 0 1 3.741-.479 3 3 0 0 1-4.682-2.72m-7.5-2.962a3 3 0 0 0-4.682 2.72 9.094 9.094 0 0 0 3.741.479m-4.5 3.562a3 3 0 0 1-4.682 0M12 12.75a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-7.5 3.562a3 3 0 0 0 4.682 0M12 12.75a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm7.5 3.562a3 3 0 0 1 4.682 0M12 12.75a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
  </svg>
);

export default UserGroupIcon;
