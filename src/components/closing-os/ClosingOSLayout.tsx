import React from 'react';
import { Outlet } from 'react-router-dom';
import { ClosingOSSidebar } from './ClosingOSSidebar';

export const ClosingOSLayout: React.FC = () => {
  return (
    <div className="flex h-screen bg-slate-950 text-white overflow-hidden">
      <ClosingOSSidebar />
      <div className="flex-1 overflow-hidden">
        <Outlet />
      </div>
    </div>
  );
};
