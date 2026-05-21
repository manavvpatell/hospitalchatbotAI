/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Building2, LayoutDashboard, MessageSquareCode, Mail, MapPin, Phone } from "lucide-react";

interface NavbarProps {
  activeTab: "patient" | "admin" | "emails";
  setActiveTab: (tab: "patient" | "admin" | "emails") => void;
  chatbotBookingCount: number;
  emailCount: number;
}

export default function Navbar({ activeTab, setActiveTab, chatbotBookingCount, emailCount }: NavbarProps) {
  return (
    <header className="bg-white border-b border-slate-100 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-4 gap-4">
          {/* Hospital Logo & Brand Info */}
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-teal-50 text-teal-600 rounded-xl border border-teal-100 flex-shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold font-display tracking-tight text-slate-800">
                  Hope Crest Hospital
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                  24/7 Desk
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  456 Healthcare Blvd, Metropolis
                </span>
                <span className="hidden sm:inline text-slate-300">|</span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  +1 (555) 762-0940
                </span>
              </div>
            </div>
          </div>

          {/* Service Pivot Controls */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl self-start md:self-center">
            {/* Patient Workspace button */}
            <button
              id="nav-patient-tab"
              onClick={() => setActiveTab("patient")}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                activeTab === "patient"
                  ? "bg-white text-slate-800 shadow-xs ring-1 ring-slate-100"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <MessageSquareCode className="w-4 h-4 text-teal-500" />
              Patient Assistant
            </button>

            {/* Admin Metrics Portal button */}
            <button
              id="nav-admin-tab"
              onClick={() => setActiveTab("admin")}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                activeTab === "admin"
                  ? "bg-white text-slate-800 shadow-xs ring-1 ring-slate-100"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-slate-500" />
              Admin Portal
              {chatbotBookingCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-teal-500 text-white leading-none">
                  {chatbotBookingCount}
                </span>
              )}
            </button>

            {/* Email Logs Inbox button */}
            <button
              id="nav-emails-tab"
              onClick={() => setActiveTab("emails")}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                activeTab === "emails"
                  ? "bg-white text-slate-800 shadow-xs ring-1 ring-slate-100"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Mail className="w-4 h-4 text-rose-500" />
              Mail Log
              {emailCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white leading-none">
                  {emailCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
