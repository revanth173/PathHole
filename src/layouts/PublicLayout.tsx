import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="bg-[#142B49] text-slate-300 border-t border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="font-display text-base font-bold text-white tracking-tight">
              ROADCARE
            </p>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed max-w-xs">
              Smart Pothole Reporting and Road Repair Management System built for
              transparent Panchayat civic infrastructure governance.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-white">Portal Navigation</p>
            <div className="flex flex-col gap-1.5">
              <Link to="/transparency" className="hover:text-white">
                Public Transparency Dashboard
              </Link>
              <Link to="/login" className="hover:text-white">
                Sign In & Demo Accounts
              </Link>
              <Link to="/register" className="hover:text-white">
                Citizen & Contractor Registration
              </Link>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-white">Project & Contact</p>
            <p>Wardha Rural Block Panchayat Civic Desk (Prototype)</p>
            <p className="font-mono tabular-nums">Helpdesk: +91 7152 240 108</p>
            <p>Email: civicdesk@roadcare.demo</p>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>ROADCARE Civic Infrastructure Prototype</span>
            <span>Illustrative demonstration data stored locally in browser</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
