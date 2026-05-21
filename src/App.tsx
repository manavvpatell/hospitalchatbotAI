/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  Sparkles,
  Send,
  Clock,
  User,
  Phone,
  Calendar,
  CreditCard,
  Building2,
  Mail,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Users,
  TrendingUp,
  DollarSign,
  Search,
  ExternalLink,
  ChevronRight,
  Stethoscope,
  Maximize2,
  Check,
  RotateCcw,
  BadgeAlert
} from "lucide-react";
import { Booking, HospitalService, EmailLog, ChatMessage } from "./types";

export default function App() {
  // Navigation & Filtering
  const [services, setServices] = useState<HospitalService[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [emails, setEmails] = useState<EmailLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Chatbot State
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: "bot-welcome",
      role: "model",
      text: "Hello! Welcome to Hope Crest Hospital Reception. 🏥\n\nI can help you explore our specialized departments, doctor consulting fees, check available slots, or schedule an appointment.\n\nType your question below or click any of the quick-prompt pills. You can also book directly using our registration desk on the right!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);

  // Form Booking State
  const [patientName, setPatientName] = useState<string>("");
  const [patientPhone, setPatientPhone] = useState<string>("");
  const [patientEmail, setPatientEmail] = useState<string>("");
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>("2026-05-22");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [bookingProgress, setBookingProgress] = useState<'idle' | 'submitting' | 'payment_required' | 'success'>('idle');
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);

  // Razorpay Test Model simulation state
  const [isRazorpayOpen, setIsRazorpayOpen] = useState<boolean>(false);
  const [razorpayCountdown, setRazorpayCountdown] = useState<number>(0);
  const [razorpayMethod, setRazorpayMethod] = useState<'card' | 'upi' | 'netbanking'>('upi');
  const [razorpayCardNo, setRazorpayCardNo] = useState<string>("4111 2222 3333 4444");
  const [razorpayUPI, setRazorpayUPI] = useState<string>("patient@okhdfcbank");
  const [razorpayLoading, setRazorpayLoading] = useState<boolean>(false);
  const [razorpayStatus, setRazorpayStatus] = useState<'idle' | 'processing' | 'success' | 'failure'>('idle');

  // Utility to close Razorpay overlay and scroll chatbot into view
  const handleCloseRazorpayAndRedirectToChat = () => {
    setIsRazorpayOpen(false);
    setRazorpayCountdown(0);
    // Smoothly scroll chatbot 
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 150);
  };

  // Timer countdown for Razorpay payment success screen auto-redirection
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRazorpayOpen && razorpayStatus === 'success') {
      setRazorpayCountdown(5);
      timer = setInterval(() => {
        setRazorpayCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            handleCloseRazorpayAndRedirectToChat();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isRazorpayOpen, razorpayStatus]);

  // Search filter on patient dashboard logs
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [tabFilter, setTabFilter] = useState<'all' | 'chatbot' | 'manual'>('all');

  // Interactive selected email view in Inbox Log
  const [selectedEmail, setSelectedEmail] = useState<EmailLog | null>(null);

  // Bottom scroll reference for chatbot
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Fetch initial data from server on load
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Scroll chatbot to bottom when message arrives
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isChatLoading]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [resServices, resBookings, resEmails] = await Promise.all([
        fetch("/api/services"),
        fetch("/api/bookings"),
        fetch("/api/email-logs")
      ]);

      if (resServices.ok && resBookings.ok && resEmails.ok) {
        const servicesData = await resServices.json();
        const bookingsData = await resBookings.json();
        const emailsData = await resEmails.json();

        setServices(servicesData);
        setBookings(bookingsData);
        setEmails(emailsData);

        // Prepopulate select service with first item in list
        if (servicesData.length > 0) {
          setSelectedServiceId(servicesData[0].id);
          // Set first available slot as default if available
          if (servicesData[0].availableSlots.length > 0) {
            setSelectedTime(servicesData[0].availableSlots[0]);
          }
        }

        // Pre-select first email for preview
        if (emailsData.length > 0) {
          setSelectedEmail(emailsData[0]);
        }
      }
    } catch (err) {
      console.error("Error communicating with hospital service catalog limits:", err);
    } finally {
      setLoading(false);
    }
  };

  // Interactive Booking Widget State Mutator inside Chat Messages
  const updateWidgetState = (messageId: string, newState: Partial<Exclude<ChatMessage['bookingWidget'], undefined>>) => {
    setChatHistory(prev => prev.map(m => {
      if (m.id === messageId && m.bookingWidget) {
        return {
          ...m,
          bookingWidget: {
            ...m.bookingWidget,
            ...newState
          }
        };
      }
      return m;
    }));
  };

  // Triggers Guided booking card inside the chatbot log on clicking buttons
  const triggerInlineGuidedBooking = () => {
    const guidId = `guided-bot-${Date.now()}`;
    const firstService = services[0] || { id: "serv-gen-med", availableSlots: ["09:00 AM"] };
    const botMessage: ChatMessage = {
      id: guidId,
      role: "model",
      text: "Lovely! I am happy to guide you through booking right here in our conversation workspace. Please select doctors/departments and enter your contact details below:",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      bookingWidget: {
        step: 'form',
        selectedServiceId: selectedServiceId || firstService.id,
        patientName: patientName || "",
        patientPhone: patientPhone || "",
        patientEmail: patientEmail || "",
        date: selectedDate || "2026-05-22",
        time: selectedTime || (firstService.availableSlots ? firstService.availableSlots[0] : "09:00 AM")
      }
    };
    setChatHistory(prev => [...prev, botMessage]);
  };

  // Submit patient intake booking from direct chat widget form to servers
  const handleWidgetSubmit = async (messageId: string) => {
    const msg = chatHistory.find(m => m.id === messageId);
    if (!msg || !msg.bookingWidget) return;

    const { 
      selectedServiceId: wServiceId, 
      patientName: wPatientName, 
      patientPhone: wPatientPhone, 
      patientEmail: wPatientEmail, 
      date: wDate, 
      time: wTime 
    } = msg.bookingWidget;

    if (!wPatientName || !wPatientName.trim()) {
      alert("Please provide the Patient Full Name in the chatbot form.");
      return;
    }
    if (!wPatientPhone || !wPatientPhone.trim()) {
      alert("Please enter patient Mobile contact line.");
      return;
    }
    if (!wServiceId) {
      alert("Please select consultation specialist doctor department.");
      return;
    }
    if (!wTime) {
      alert("Please choose appointment time slot.");
      return;
    }

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: wPatientName.trim(),
          patientPhone: wPatientPhone.trim(),
          patientEmail: wPatientEmail ? wPatientEmail.trim() : "",
          serviceId: wServiceId,
          date: wDate || "2026-05-22",
          time: wTime,
          cameFromChatbot: true
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Unable to save patient booking record.");
      }

      const activeBookingData = await response.json();
      setActiveBooking(activeBookingData);
      
      // Update widget step to 'payment'
      updateWidgetState(messageId, {
        step: 'payment',
        bookingId: activeBookingData.id,
        patientName: wPatientName.trim(),
        patientPhone: wPatientPhone.trim(),
        patientEmail: wPatientEmail ? wPatientEmail.trim() : "",
        date: wDate || "2026-05-22",
        time: wTime
      });

      // Synchronize with right desk panel forms
      setPatientName(wPatientName.trim());
      setPatientPhone(wPatientPhone.trim());
      setPatientEmail(wPatientEmail ? wPatientEmail.trim() : "");
      setSelectedServiceId(wServiceId);
      setSelectedDate(wDate || "2026-05-22");
      setSelectedTime(wTime);
      setBookingProgress('payment_required');
      
      // Also open overlay Razorpay checkout portal 
      setIsRazorpayOpen(true);
      setRazorpayStatus('idle');

    } catch (err: any) {
      alert("Error booking appt: " + err.message);
    }
  };

  // Complete Simulated direct Razorpay transaction on chat-bubble card
  const handleWidgetPayment = async (messageId: string, bookingId: string, success: boolean) => {
    const msg = chatHistory.find(m => m.id === messageId);
    if (!msg || !msg.bookingWidget) return;

    updateWidgetState(messageId, { isPaymentLoading: true });

    try {
      // Handshake simulator
      await new Promise(resolve => setTimeout(resolve, 1200));

      if (!success) {
        alert("Transaction declined by the Razorpay bank sandbox simulation.");
        updateWidgetState(messageId, { isPaymentLoading: false });
        return;
      }

      const paymentId = `pay_rzp_live_${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

      const res = await fetch(`/api/bookings/${bookingId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId,
          paymentStatus: 'completed'
        })
      });

      if (!res.ok) throw new Error("Could not finalize payment confirmation with server.");
      const data = await res.json();

      // Synchronize back to state registries
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, paymentStatus: 'completed', paymentId } : b));
      if (data.email) {
        setEmails(prev => [data.email, ...prev]);
        setSelectedEmail(data.email);
      }

      setRazorpayStatus('success');
      setBookingProgress('success');

      // Update chatbot widget to displays success screen
      updateWidgetState(messageId, {
        step: 'success',
        bookingId: bookingId,
        isPaymentLoading: false
      });

      // Refresh records logs
      fetchInitialData();

    } catch (err: any) {
      alert("Razorpay interaction error: " + err.message);
      updateWidgetState(messageId, { isPaymentLoading: false });
    }
  };

  // Chat Submission Handler
  const handleSendChat = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isChatLoading) return;

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedHistory = [...chatHistory, userMessage];
    setChatHistory(updatedHistory);
    setChatInput("");
    setIsChatLoading(true);

    try {
      const serverPayload = updatedHistory.map(m => ({
        role: m.role === 'model' ? 'model' : 'user',
        text: m.text
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: serverPayload })
      });

      if (!res.ok) throw new Error("Could not contact receptionist core.");
      const data = await res.json();

      // Check for booking keywords
      const lowerText = trimmed.toLowerCase();
      const isBookingKeywords = lowerText.includes("book") || lowerText.includes("appoint") || lowerText.includes("schedule") || lowerText.includes("consult");

      const botMessage: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: "model",
        text: data.text || "Hello. I registered your input safely. How can I help you book?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ...(isBookingKeywords ? {
          bookingWidget: {
            step: 'form',
            selectedServiceId: selectedServiceId || (services[0]?.id || "serv-gen-med"),
            patientName: patientName || "",
            patientPhone: patientPhone || "",
            patientEmail: patientEmail || "",
            date: selectedDate || "2026-05-22",
            time: selectedTime || (services[0]?.availableSlots ? services[0].availableSlots[0] : "09:00 AM")
          }
        } : {})
      };

      setChatHistory(prev => [...prev, botMessage]);

      if (isBookingKeywords) {
        // Find best service match
        const matchingService = services.find(s => 
          lowerText.includes(s.name.toLowerCase()) || 
          lowerText.includes(s.department.toLowerCase()) ||
          lowerText.includes(s.doctor.toLowerCase().split(' ').pop() || "")
        );
        if (matchingService) {
          setSelectedServiceId(matchingService.id);
          if (matchingService.availableSlots.length > 0) {
            setSelectedTime(matchingService.availableSlots[0]);
          }
        }
      }
    } catch (err: any) {
      const fallbackErrorMessage: ChatMessage = {
        id: `bot-err-${Date.now()}`,
        role: "model",
        text: `⚠️ I had a temporary system connection issue: "${err.message}". However, our registration registers are 100% active, and you can book using the panel.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, fallbackErrorMessage]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Service change updates doctors list & defaults timeslots
  const handleServiceSelect = (serviceId: string) => {
    setSelectedServiceId(serviceId);
    const s = services.find(serv => serv.id === serviceId);
    if (s && s.availableSlots.length > 0) {
      setSelectedTime(s.availableSlots[0]);
    }
  };

  // Patient Registration Submission (Initiate booking)
  const handleInitiateBooking = async (e: React.FormEvent, cameFromChatbot: boolean = false) => {
    e.preventDefault();

    if (!patientName.trim()) {
      alert("Please provide the patient name.");
      return;
    }
    if (!patientPhone.trim()) {
      alert("Please provide a contact phone number.");
      return;
    }
    if (!selectedServiceId) {
      alert("Please choose a medical service specialty.");
      return;
    }
    if (!selectedTime) {
      alert("Please select a valid time slot.");
      return;
    }

    setBookingProgress('submitting');

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: patientName.trim(),
          patientPhone: patientPhone.trim(),
          patientEmail: patientEmail ? patientEmail.trim() : "",
          serviceId: selectedServiceId,
          date: selectedDate,
          time: selectedTime,
          cameFromChatbot
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Hospital record insert failed.");
      }

      const activeBookingData = await response.json();
      setActiveBooking(activeBookingData);
      setBookingProgress('payment_required');
      
      // Auto-trigger Razorpay Modal
      setIsRazorpayOpen(true);
      setRazorpayStatus('idle');

    } catch (err: any) {
      alert("Error: " + err.message);
      setBookingProgress('idle');
    }
  };

  // Handle actual Razorpay payment callback simulation
  const handleCompleteRazorpayPayment = async (success: boolean) => {
    if (!activeBooking) return;

    setRazorpayLoading(true);
    setRazorpayStatus('processing');

    try {
      // Small simulated bank network latency
      await new Promise(resolve => setTimeout(resolve, 1500));

      if (!success) {
        setRazorpayStatus('failure');
        setRazorpayLoading(false);
        return;
      }

      const paymentId = `pay_rzp_live_${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

      const res = await fetch(`/api/bookings/${activeBooking.id}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId,
          paymentStatus: 'completed'
        })
      });

      if (!res.ok) throw new Error("Could not update transaction history.");
      const data = await res.json();

      // Reflect state updates back to records pool
      setBookings(prev => prev.map(b => b.id === activeBooking.id ? { ...b, paymentStatus: 'completed', paymentId } : b));
      if (data.email) {
        setEmails(prev => [data.email, ...prev]);
        setSelectedEmail(data.email);
      }

      // Ensure local activeBooking displays transaction parameters
      setActiveBooking(prev => prev ? { ...prev, paymentStatus: 'completed', paymentId } : null);

      setRazorpayStatus('success');
      setBookingProgress('success');
      
      // Synchronize in-chat interactive widgets if applicable
      setChatHistory(prev => prev.map(m => {
        if (m.bookingWidget && (m.bookingWidget.bookingId === activeBooking.id || m.bookingWidget.step === 'payment')) {
          return {
            ...m,
            bookingWidget: {
              ...m.bookingWidget,
              step: 'success',
              bookingId: activeBooking.id
            }
          };
        }
        return m;
      }));

      // Fetch latest lists to ensure exact state syncing
      fetchInitialData();

      // Feed verification announcement inside chatbot
      const resolvedEmail = activeBooking.patientEmail || `${activeBooking.patientName.toLowerCase().replace(/\s+/g, ".")}@example.com`;
      const chatConfirmMessage: ChatMessage = {
        id: `bot-booking-success-${Date.now()}`,
        role: "model",
        text: `🎉 Thank you, ${activeBooking.patientName}! Your appointment for **${activeBooking.service}** with **${activeBooking.doctor}** has been successfully booked.\n\n📅 Date: ${activeBooking.date} at ${activeBooking.time}\n💳 Payment: Checked with Razorpay test server (ID: ${paymentId}).\n📧 A test booking receipt and hospital route code was sent to: **${resolvedEmail}**`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, chatConfirmMessage]);

    } catch (err: any) {
      console.error(err);
      setRazorpayStatus('failure');
    } finally {
      setRazorpayLoading(false);
    }
  };

  const handleResetForm = () => {
    setPatientName("");
    setPatientPhone("");
    setPatientEmail("");
    setBookingProgress('idle');
    setActiveBooking(null);
    setIsRazorpayOpen(false);
  };

  // Metrics calculators
  const totalBookingsCount = bookings.length;
  const chatbotBookingsCount = bookings.filter(b => b.cameFromChatbot).length;
  const manualBookingsCount = totalBookingsCount - chatbotBookingsCount;
  const chatbotConversionPercentage = totalBookingsCount > 0 
    ? Math.round((chatbotBookingsCount / totalBookingsCount) * 100) 
    : 0;

  const totalRevenueUSD = bookings
    .filter(b => b.paymentStatus === 'completed')
    .reduce((sum, b) => sum + b.price, 0);

  // Filtered appointments lists for table display
  const filteredBookings = bookings.filter(b => {
    const matchesSearch = b.patientName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          b.patientPhone.includes(searchTerm) ||
                          b.service.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          b.doctor.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (tabFilter === 'all') return matchesSearch;
    if (tabFilter === 'chatbot') return matchesSearch && b.cameFromChatbot;
    if (tabFilter === 'manual') return matchesSearch && !b.cameFromChatbot;
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      
      {/* Top Header Bento Box Row */}
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-4 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-teal-600 rounded-xl flex items-center justify-center text-white shadow-md border border-teal-500">
                <Stethoscope className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-extrabold tracking-tight text-slate-900 font-display">
                    Hope Crest Hospital
                  </h1>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-md uppercase tracking-wider border border-emerald-200">
                    24/7 Desk Active
                  </span>
                </div>
                <p className="text-xs text-slate-500">Advanced AI Chatbot Reception & Patient Onboarding</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-lg">
                <MapPin className="w-4 h-4 text-teal-600" />
                <span>456 Healthcare Blvd, Metropolis</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-lg">
                <Phone className="w-4 h-4 text-teal-600" />
                <span>+1 (555) 762-0940</span>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Bento Grid Layout */}
        <div className="grid grid-cols-12 gap-5 auto-rows-max">

          {/* KPI Dashboard Bento Block - Spans Full Width */}
          <div className="col-span-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-900 text-white rounded-3xl p-6 shadow-md border border-slate-800">
            
            {/* KPI Card 1 */}
            <div className="flex items-center justify-between p-4 bg-slate-800/60 rounded-2xl border border-slate-700/50">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Patient Intake</p>
                <p className="text-3xl font-extrabold mt-1 font-display">{totalBookingsCount}</p>
                <div className="flex items-center gap-1 text-[11px] text-teal-400 mt-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-ping"></span>
                  <span>Updating in real-time</span>
                </div>
              </div>
              <div className="p-3 bg-teal-600/25 text-teal-400 rounded-xl">
                <Users className="w-6 h-6" />
              </div>
            </div>

            {/* KPI Card 2 */}
            <div className="flex items-center justify-between p-4 bg-slate-800/60 rounded-2xl border border-slate-700/50">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Acquired via AI Bot</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <p className="text-3xl font-extrabold font-display text-teal-300">{chatbotBookingsCount}</p>
                  <span className="text-xs text-slate-400">({chatbotConversionPercentage}%)</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Patient reservations driven by bot conversations</p>
              </div>
              <div className="p-3 bg-teal-400/25 text-teal-300 rounded-xl">
                <Sparkles className="w-6 h-6" />
              </div>
            </div>

            {/* KPI Card 3 */}
            <div className="flex items-center justify-between p-4 bg-slate-800/60 rounded-2xl border border-slate-700/50">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Manual Form Registrations</p>
                <p className="text-3xl font-extrabold mt-1 font-display text-slate-200">{manualBookingsCount}</p>
                <p className="text-[11px] text-slate-400 mt-1">Direct walk-in or phone reservations</p>
              </div>
              <div className="p-3 bg-slate-600/30 text-slate-400 rounded-xl">
                <User className="w-6 h-6" />
              </div>
            </div>

            {/* KPI Card 4 */}
            <div className="flex items-center justify-between p-4 bg-slate-800/60 rounded-2xl border border-slate-700/50 font-sans">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Revenue Accrued</p>
                <p className="text-3xl font-extrabold mt-1 text-emerald-400 font-display">${totalRevenueUSD}</p>
                <p className="text-[11px] text-emerald-400/80 mt-1">Verified with Razorpay Test Model</p>
              </div>
              <div className="p-3 bg-emerald-600/25 text-emerald-400 rounded-xl">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>

          </div>

          {/* LEFT BENTO BLOCK: Medical Chatbot Desk (Spans 12 on mobile, 7 on desktop) */}
          <div className="col-span-12 lg:col-span-7 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col min-h-[620px]">
            
            {/* Chat Header */}
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-teal-500 rounded-full animate-ping"></div>
                <span className="font-bold text-slate-800 flex items-center gap-1.5 font-display text-sm tracking-tight">
                  <MessageSquare className="w-4 h-4 text-teal-600" />
                  Hope Crest Receptionist Bot (Gemini Active)
                </span>
              </div>
              <span className="text-[11px] font-mono bg-slate-200/80 text-slate-700 px-2 py-0.5 rounded-md font-semibold">
                UTC Desk
              </span>
            </div>

            {/* Chat History Messages area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/40 text-sm max-h-[460px]">
              {chatHistory.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 items-start ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role !== 'user' && (
                    <div className="w-8 h-8 rounded-full bg-slate-950 flex items-center justify-center font-mono font-bold text-teal-400 text-xs border border-slate-800 flex-shrink-0">
                      H
                    </div>
                  )}

                  <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} max-w-[80%] w-full`}>
                    <div
                      className={`px-4 py-3 rounded-2xl whitespace-pre-line leading-relaxed border w-full ${
                        msg.role === 'user'
                          ? 'bg-teal-600 text-white border-teal-500 rounded-tr-none shadow-xs'
                          : msg.id.includes('err')
                          ? 'bg-rose-50 border-rose-100 text-rose-900 rounded-tl-none font-medium'
                          : 'bg-white border-slate-200/70 text-slate-800 rounded-tl-none shadow-xs'
                      }`}
                    >
                      {msg.text}

                      {msg.id === "bot-welcome" && (
                        <div className="mt-3.5 flex flex-col sm:flex-row gap-2 pt-3 border-t border-slate-100 w-full">
                          <button
                            type="button"
                            onClick={() => triggerInlineGuidedBooking()}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95 text-left shrink-0"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-indigo-200 animate-pulse" />
                            Book Appointment inside Chat (Bot Mode)
                          </button>
                        </div>
                      )}
                    </div>

                    {msg.bookingWidget && (
                      <div className="mt-3 w-full bg-slate-900 text-slate-100 border border-slate-800 rounded-2xl p-4 shadow-md space-y-3.5 text-xs font-sans">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-teal-400" />
                            Interactive Bot Booking Desk
                          </span>
                          <span className="px-1.5 py-0.5 bg-teal-950 text-teal-400 rounded text-[9px] font-mono font-bold uppercase">
                            Step {msg.bookingWidget.step === 'form' ? '1: Details' : msg.bookingWidget.step === 'payment' ? '2: Payment' : 'Confirmed'}
                          </span>
                        </div>

                        {msg.bookingWidget.step === 'form' && (
                          <div className="space-y-3">
                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Select Doctor & Specialty</label>
                              <select
                                value={msg.bookingWidget.selectedServiceId || ""}
                                onChange={(e) => {
                                  const s_id = e.target.value;
                                  const s = services.find(x => x.id === s_id);
                                  updateWidgetState(msg.id, {
                                    selectedServiceId: s_id,
                                    time: s && s.availableSlots.length > 0 ? s.availableSlots[0] : ""
                                  });
                                }}
                                className="w-full bg-slate-850 border border-slate-700 text-white rounded-lg p-2 focus:ring-1 focus:ring-teal-500 text-xs focus:outline-hidden font-medium"
                              >
                                {services.map((s) => (
                                  <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                                    {s.doctor} ({s.department} • ${s.price})
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Preferred Date</label>
                                <input
                                  type="date"
                                  min="2026-05-21"
                                  value={msg.bookingWidget.date || "2026-05-22"}
                                  onChange={(e) => updateWidgetState(msg.id, { date: e.target.value })}
                                  className="w-full bg-slate-850 border border-slate-700 text-white rounded-lg p-1.5 text-xs focus:outline-hidden"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Select Time Slot</label>
                                <select
                                  value={msg.bookingWidget.time || ""}
                                  onChange={(e) => updateWidgetState(msg.id, { time: e.target.value })}
                                  className="w-full bg-slate-850 border border-slate-700 text-white rounded-lg p-1.5 text-xs focus:outline-hidden"
                                >
                                  {services.find(s => s.id === (msg.bookingWidget?.selectedServiceId || ""))?.availableSlots.map(slot => (
                                    <option key={slot} value={slot} className="bg-slate-900 text-white">{slot}</option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Patient Name *</label>
                              <input
                                type="text"
                                value={msg.bookingWidget.patientName || ""}
                                placeholder="Your full name"
                                onChange={(e) => updateWidgetState(msg.id, { patientName: e.target.value })}
                                className="w-full bg-slate-850 border border-slate-700 text-white rounded-lg p-2.5 text-xs focus:outline-hidden placeholder:text-slate-500"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Patient Mobile Number *</label>
                              <input
                                type="tel"
                                value={msg.bookingWidget.patientPhone || ""}
                                placeholder="+1 (555) 000-0000"
                                onChange={(e) => updateWidgetState(msg.id, { patientPhone: e.target.value })}
                                className="w-full bg-slate-850 border border-slate-700 text-white rounded-lg p-2.5 text-xs focus:outline-hidden font-mono placeholder:text-slate-500"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
                                <span>Patient Email</span>
                                <span className="text-[9px] text-slate-500 lowercase font-normal italic">optional</span>
                              </label>
                              <input
                                type="email"
                                value={msg.bookingWidget.patientEmail || ""}
                                placeholder="patient@example.com"
                                onChange={(e) => updateWidgetState(msg.id, { patientEmail: e.target.value })}
                                className="w-full bg-slate-850 border border-slate-700 text-white rounded-lg p-2.5 text-xs focus:outline-hidden placeholder:text-slate-500"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => handleWidgetSubmit(msg.id)}
                              className="w-full py-2.5 bg-teal-500 hover:bg-teal-400 active:scale-98 transition-all text-slate-950 font-black rounded-xl text-xs cursor-pointer flex items-center justify-center gap-1.5 mt-2"
                            >
                              <span>Confirm Details & Settle Payment</span>
                              <ChevronRight className="w-4 h-4 text-slate-950" />
                            </button>
                          </div>
                        )}

                        {msg.bookingWidget.step === 'payment' && (
                          <div className="space-y-3.5">
                            <div className="p-3 bg-[#1e293b]/70 rounded-xl border border-slate-800 text-slate-300 space-y-1">
                              <p className="flex justify-between text-[11px]">
                                <span className="text-slate-500">Ref Code:</span>
                                <span className="font-mono font-bold text-white">{msg.bookingWidget.bookingId}</span>
                              </p>
                              <p className="flex justify-between text-[11px]">
                                <span className="text-slate-500">Medical specialist:</span>
                                <span className="text-teal-400 font-bold">
                                  {services.find(s => s.id === msg.bookingWidget?.selectedServiceId)?.doctor || "Dr. Alan Mercer"}
                                </span>
                              </p>
                              <p className="flex justify-between text-[11px]">
                                <span className="text-slate-500">Total Consult Fee:</span>
                                <span className="text-emerald-400 font-extrabold text-xs">
                                  ${services.find(s => s.id === msg.bookingWidget?.selectedServiceId)?.price || 80}
                                </span>
                              </p>
                            </div>

                            {/* Embedded inline RAZORPAY TEST payment simulation */}
                            <div className="bg-[#182232] border border-blue-900/30 rounded-xl p-3.5 space-y-3">
                              <div className="flex items-center justify-between text-[10px] text-blue-400 font-bold uppercase tracking-wider">
                                <span className="flex items-center gap-1">
                                  <CreditCard className="w-3.5 h-3.5 text-blue-400" />
                                  Razorpay Secure Test Gateway
                                </span>
                                <span className="animate-pulse bg-blue-950 px-1.5 py-0.5 rounded text-[8px] border border-blue-800/30 font-extrabold uppercase">
                                  SANDBOX
                                </span>
                              </div>

                              <p className="text-[10px] text-slate-400 leading-normal">
                                Proceed with Simulated payment. Both online popup simulation and direct inline triggers are synchronized automatically.
                              </p>

                              {/* Action buttons inside the message widget itself */}
                              <div className="flex flex-col gap-1.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleWidgetPayment(msg.id, msg.bookingWidget?.bookingId || "", true)}
                                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 active:scale-98 transition-all text-white rounded-lg font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                                >
                                  {msg.bookingWidget.isPaymentLoading ? (
                                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-200" />
                                  )}
                                  <span>💳 Confirm UPI / Card Pay (${services.find(s => s.id === msg.bookingWidget?.selectedServiceId)?.price || 80})</span>
                                </button>
                                
                                <button
                                  type="button"
                                  onClick={() => handleWidgetPayment(msg.id, msg.bookingWidget?.bookingId || "", false)}
                                  className="w-full py-1 text-[10px] text-slate-500 hover:text-slate-400 font-semibold"
                                >
                                  Simulate Checkout Failure
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {msg.bookingWidget.step === 'success' && (
                          <div className="p-3.5 bg-emerald-950/40 border border-emerald-900/40 rounded-xl space-y-2.5 text-center text-emerald-300">
                            <p className="font-black text-white text-sm flex items-center justify-center gap-1.5">
                              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                              Appointment Confirmed!
                            </p>
                            <p className="text-[11px] text-emerald-200/90 leading-normal">
                              Your healthcare reservation has been successfully booked & authorized.
                            </p>
                            <div className="bg-slate-900/95 border border-slate-805 rounded-xl p-3 text-left text-[11px] text-slate-350 space-y-1 shadow-inner">
                              <p><span className="text-slate-500 font-bold uppercase text-[9px] tracking-wider block">Patient</span> {msg.bookingWidget.patientName}</p>
                              <p><span className="text-slate-500 font-bold uppercase text-[9px] tracking-wider block mt-1.5">Assigned Specialist</span> {services.find(s => s.id === msg.bookingWidget?.selectedServiceId)?.doctor}</p>
                              <p><span className="text-slate-500 font-bold uppercase text-[9px] tracking-wider block mt-1.5">Scheduled Slot</span> {msg.bookingWidget.date} @ {msg.bookingWidget.time}</p>
                              <p><span className="text-slate-500 font-bold uppercase text-[9px] tracking-wider block mt-1.5">Verified Razorpay Reference</span> <strong className="text-slate-100 font-mono text-[10px]">{bookings.find(b => b.id === msg.bookingWidget?.bookingId)?.paymentId || "pay_rzp_live"}</strong></p>
                            </div>
                            <p className="text-[9.5px] text-emerald-400/90 bg-emerald-950/60 p-2 rounded-lg leading-normal">
                              📧 A clinical confirmation receipt detailing metropolis directions and secure invoice summaries was delivered to: <strong>{msg.bookingWidget.patientEmail || `${(msg.bookingWidget.patientName || "").toLowerCase().replace(/\s+/g, ".")}@example.com`}</strong>
                            </p>
                          </div>
                        )}

                      </div>
                    )}

                    <span className="text-[10px] text-slate-400 mt-1 px-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-300" />
                      {msg.timestamp}
                    </span>
                  </div>

                  {msg.role === 'user' && (
                    <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center font-bold text-teal-800 text-xs border border-teal-200 flex-shrink-0">
                      P
                    </div>
                  )}
                </div>
              ))}

              {isChatLoading && (
                <div className="flex gap-3 justify-start items-center">
                  <div className="w-8 h-8 rounded-full bg-slate-950 flex items-center justify-center font-mono font-bold text-teal-400 text-xs border border-slate-800 flex-shrink-0">
                    H
                  </div>
                  <div className="bg-white border border-slate-200 px-4 py-2.5 rounded-2xl rounded-tl-none flex items-center gap-1 shadow-xs">
                    <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-bounce [animation-delay:0.1s]"></span>
                    <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-bounce [animation-delay:0.3s]"></span>
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Quick Prompt Pills Selector */}
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 overflow-x-auto whitespace-nowrap flex items-center gap-1.5">
              <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 mr-2 flex items-center gap-0.5">
                Quick Prompts:
              </span>
              {[
                { label: "Available Doctors & Prices", q: "What doctors are available and what are counseling fee prices?" },
                { label: "Check Cardiology", q: "How much are cardiology consult services?" },
                { label: "Pediatrics Slots", q: "Tell me about pediatric consultation timings and slots." },
                { label: "Clinic Location", q: "Where is Hope Crest Hospital located?" }
              ].map((pill, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendChat(pill.q)}
                  className="px-3 py-1 bg-white hover:bg-slate-100 text-xs text-slate-600 hover:text-slate-800 rounded-full border border-slate-200 cursor-pointer transition-all shrink-0 font-medium active:scale-95"
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Chat Box Input Form */}
            <form onSubmit={(e) => { e.preventDefault(); handleSendChat(chatInput); }} className="p-4 border-t border-slate-100 bg-white flex gap-2">
              <input
                id="chatbot-input-element"
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about pediatricians, consult doctor fees, clinic directions..."
                disabled={isChatLoading}
                className="flex-1 text-sm bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-4 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
              <button
                id="chatbot-send-button"
                type="submit"
                disabled={!chatInput.trim() || isChatLoading}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-all shrink-0"
              >
                <span>Inquire</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

          </div>

          {/* RIGHT BENTO BLOCK: Quick Appointment Reservation Desk (Spans 12 on mobile, 5 on desktop) */}
          <div className="col-span-12 lg:col-span-5 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col">
            
            <div className="p-4 bg-teal-50/50 border-b border-teal-100 flex items-center justify-between">
              <h3 className="font-bold text-teal-900 flex items-center gap-2 font-display text-sm tracking-tight">
                <Calendar className="w-4 h-4 text-teal-700" />
                Patient Registration Desk
              </h3>
              <span className="px-2 py-0.5 bg-teal-100/80 text-teal-800 text-[10px] font-bold rounded-sm">
                Instantly Secure Slot
              </span>
            </div>

            {bookingProgress === 'success' ? (
              <div className="p-6 text-center space-y-4 flex-1 flex flex-col justify-center items-center">
                <div className="w-16 h-16 bg-emerald-100 border border-emerald-200 text-emerald-600 rounded-full flex items-center justify-center shadow-xs">
                  <Check className="w-8 h-8 stroke-[3]" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-slate-800">Appointment Registered!</h4>
                  <p className="text-xs text-slate-500 mt-1">Our system generated clinical file references securely.</p>
                </div>

                {activeBooking && (
                  <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs">
                    <p className="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-2">Registry Card</p>
                    <div className="flex justify-between pb-1 border-b border-slate-200/50">
                      <span className="text-slate-500">Booking Reference:</span>
                      <span className="font-mono font-bold text-slate-800">{activeBooking.id}</span>
                    </div>
                    <div className="flex justify-between pb-1 border-b border-slate-200/50">
                      <span className="text-slate-500">Patient Full Name:</span>
                      <span className="font-semibold text-slate-800">{activeBooking.patientName}</span>
                    </div>
                    <div className="flex justify-between pb-1 border-b border-slate-200/50">
                      <span className="text-slate-500">Cell Contact:</span>
                      <span className="font-mono text-slate-800">{activeBooking.patientPhone}</span>
                    </div>
                    <div className="flex justify-between pb-1 border-b border-slate-200/50">
                      <span className="text-slate-500">Service Specialty:</span>
                      <span className="font-semibold text-slate-800">{activeBooking.service}</span>
                    </div>
                    <div className="flex justify-between pb-1 border-b border-slate-200/50">
                      <span className="text-slate-500">Assigned MD:</span>
                      <span className="text-teal-700 font-semibold">{activeBooking.doctor}</span>
                    </div>
                    <div className="flex justify-between pb-1 border-b border-slate-200/50">
                      <span className="text-slate-500">Timings Slot:</span>
                      <span className="font-mono text-slate-800">{activeBooking.date} • {activeBooking.time}</span>
                    </div>
                    <div className="flex justify-between pb-1 border-b border-slate-200/50">
                      <span className="text-slate-500">Fee Standard:</span>
                      <span className="font-bold text-slate-800">${activeBooking.price}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-slate-500">Razorpay Transaction:</span>
                      <span className="font-mono text-emerald-600 font-bold underline bg-emerald-50 px-1 py-0.5 rounded text-[10px]">
                        {activeBooking.paymentId || "Verifying..."}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 w-full pt-2">
                  <button
                    onClick={handleResetForm}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Book Another
                  </button>
                  <a
                    href="#patient-logs-table"
                    className="flex-1 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5"
                  >
                    <span>View in Dashboard</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : bookingProgress === 'payment_required' ? (
              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-indigo-800 bg-indigo-50 border border-indigo-100 p-3 rounded-xl mb-4">
                    <BadgeAlert className="w-5 h-5 flex-shrink-0 text-indigo-600" />
                    <div className="text-xs">
                      <p className="font-bold">Awaits Test Payment</p>
                      <p className="text-slate-500 mt-0.5">Please settle consultation fee through our test checkout to confirm.</p>
                    </div>
                  </div>

                  <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50 text-xs space-y-2">
                    <div className="flex justify-between text-slate-500">
                      <span>Ref Code:</span>
                      <span className="font-mono font-bold text-slate-800">{activeBooking?.id}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Intake Patient:</span>
                      <span className="font-semibold text-slate-800">{activeBooking?.patientName}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Doctor Specialist:</span>
                      <span className="font-semibold text-slate-800">{activeBooking?.doctor}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Session Slot:</span>
                      <span className="font-mono text-slate-800">{activeBooking?.date} @ {activeBooking?.time}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 pt-2 border-t border-slate-200">
                      <span className="font-bold text-slate-700">Admission Fee:</span>
                      <span className="text-sm font-extrabold text-slate-950 font-display">${activeBooking?.price}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-4">
                  <button
                    onClick={() => setIsRazorpayOpen(true)}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    Open Razorpay Test Popup
                  </button>
                  <button
                    onClick={handleResetForm}
                    className="w-full py-2 text-slate-400 hover:text-slate-600 rounded-lg text-[11px] font-bold tracking-tight text-center"
                  >
                    Cancel Booking Process
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => handleInitiateBooking(e, false)} className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-3.5">
                  
                  {/* Item: Name */}
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Patient Full Name</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        id="form-patient-name"
                        type="text"
                        required
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-teal-500"
                      />
                    </div>
                  </div>

                  {/* Item: Phone */}
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Contact Mobile Number *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Phone className="w-4 h-4" />
                      </div>
                      <input
                        id="form-patient-phone"
                        type="tel"
                        required
                        value={patientPhone}
                        onChange={(e) => setPatientPhone(e.target.value)}
                        placeholder="+1 (555) 762-0940"
                        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-teal-500"
                      />
                    </div>
                  </div>

                  {/* Item: Email */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center animate-fade-in">
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Patient Email Address</label>
                      <span className="text-[10px] text-slate-400 font-medium tracking-normal lowercase bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">optional</span>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        id="form-patient-email"
                        type="email"
                        value={patientEmail}
                        onChange={(e) => setPatientEmail(e.target.value)}
                        placeholder="john.doe@example.com"
                        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-teal-500"
                      />
                    </div>
                  </div>

                  {/* Grid Date & Service */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Select Department</label>
                      <select
                        id="form-service-select"
                        value={selectedServiceId}
                        onChange={(e) => handleServiceSelect(e.target.value)}
                        className="w-full py-2 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-teal-500 font-medium"
                      >
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.department} (${s.price})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Appointment Date</label>
                      <input
                        id="form-booking-date"
                        type="date"
                        min="2026-05-21"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full py-2 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-teal-500"
                      />
                    </div>
                  </div>

                  {/* Select Timeslot */}
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Available Slots (Today/Tomorrow)</label>
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {services.find(s => s.id === selectedServiceId)?.availableSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedTime(slot)}
                          className={`py-2 text-[11px] font-mono font-bold rounded-lg border cursor-pointer text-center transition-all ${
                            selectedTime === slot
                              ? 'bg-teal-600 text-white border-teal-600'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {slot}
                        </button>
                      )) || (
                        <p className="col-span-3 text-xs text-slate-400 py-1">Please select medical service first</p>
                      )}
                    </div>
                  </div>

                  {/* Price Banner Display */}
                  {selectedServiceId && (
                    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/50 flex justify-between items-center text-xs">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        Assigned: <strong className="text-slate-800">{services.find(s => s.id === selectedServiceId)?.doctor}</strong>
                      </span>
                      <span className="font-extrabold text-slate-900 bg-slate-200 px-3 py-1 rounded-full text-xs">
                        ${services.find(s => s.id === selectedServiceId)?.price}
                      </span>
                    </div>
                  )}

                </div>

                <div className="pt-4">
                  {/* Hidden trigger to let dashboard know if booking came from Chat conversation */}
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold text-xs shadow-md cursor-pointer transition-all flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Register Direct Booking
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => {
                        triggerInlineGuidedBooking();
                        // Scroll chatbot container to view the newly opened card
                        chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="py-3 px-4 bg-slate-950 hover:bg-slate-850 text-teal-300 rounded-xl font-bold text-xs cursor-pointer transition-all flex items-center gap-1 border border-slate-700"
                      title="Mark as chat conversion patient intake"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-teal-400 animate-pulse" />
                      Book via Bot Mode
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2 text-center">
                    Proceeding opens the dummy **Razorpay secure mock gateway integration**.
                  </p>
                </div>
              </form>
            )}

          </div>

          {/* PATIENT CONVERSIONS LOG BENTO PANEL: Recent Patients Dashboard Table */}
          <div id="patient-logs-table" className="col-span-12 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs flex flex-col pt-1">
            
            {/* Header info */}
            <div className="p-6 border-b border-indigo-100 bg-white flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900 text-lg font-display tracking-tight flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-600" />
                  Recent Patient Conversions Dashboard
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Comprehensive audit ledger listing chatbot conversions, physical registry entries, and transactional states.
                </p>
              </div>

              {/* Dynamic Filtering Panel */}
              <div className="flex flex-wrap items-center gap-3">
                
                {/* Search Bar */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Search className="w-4 h-4" />
                  </div>
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search name, phone, department..."
                    className="pl-9 pr-3 py-1.5 text-xs bg-slate-100 rounded-xl focus:bg-white border-0 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 w-48 sm:w-56"
                  />
                </div>

                {/* Pivot tab filter */}
                <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                  <button
                    onClick={() => setTabFilter('all')}
                    className={`px-3 py-1 font-semibold rounded-lg transition-all ${
                      tabFilter === 'all' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    All Accounts ({bookings.length})
                  </button>
                  <button
                    onClick={() => setTabFilter('chatbot')}
                    className={`px-3 py-1 font-semibold rounded-lg flex items-center gap-1 transition-all ${
                      tabFilter === 'chatbot' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 text-teal-500" />
                    AI Bot ({bookings.filter(b => b.cameFromChatbot).length})
                  </button>
                  <button
                    onClick={() => setTabFilter('manual')}
                    className={`px-3 py-1 font-semibold rounded-lg transition-all ${
                      tabFilter === 'manual' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Direct ({bookings.filter(b => !b.cameFromChatbot).length})
                  </button>
                </div>

              </div>
            </div>

            {/* Patients Ledger Table Container */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] text-slate-400 tracking-wider uppercase font-bold border-b border-slate-100">
                    <th className="px-6 py-3.5">Reference ID</th>
                    <th className="px-6 py-3.5">Patient Details</th>
                    <th className="px-6 py-3.5">Contact Line</th>
                    <th className="px-6 py-3.5">Acquisition Channel</th>
                    <th className="px-6 py-3.5">Assigned Service</th>
                    <th className="px-6 py-3.5">Scheduled Date & Time</th>
                    <th className="px-6 py-3.5">Price</th>
                    <th className="px-6 py-3.5">Payment State</th>
                    <th className="px-6 py-3.5 text-right">Razorpay ID</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-slate-100 bg-white">
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center text-slate-400 bg-slate-50/50">
                        <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                        <p className="font-bold text-slate-600">No Patient Consult Recycled Yet</p>
                        <p className="text-xs text-slate-400 mt-0.5">Filter criteria or search query returned empty logs.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 font-mono text-[11px] text-slate-500">
                          {b.id}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-bold text-slate-900">{b.patientName}</p>
                          <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3 text-slate-300" /> Registered: {new Date(b.createdAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-600">{b.patientPhone}</td>
                        <td className="px-6 py-4">
                          {b.cameFromChatbot ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                              <Sparkles className="w-3 h-3 text-teal-600" /> Chatbot AI
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              <User className="w-3 h-3 text-slate-600" /> Manual Registry
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-slate-800">{b.service}</p>
                          <p className="text-[10px] text-teal-700 font-medium">Doc: {b.doctor}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-medium text-slate-800">{b.date}</span>
                          <p className="text-[10px] font-mono font-bold text-slate-500">{b.time}</p>
                        </td>
                        <td className="px-6 py-4 font-bold text-slate-800">${b.price}</td>
                        <td className="px-6 py-4">
                          {b.paymentStatus === 'completed' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              PAID
                            </span>
                          ) : b.paymentStatus === 'failed' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-rose-850 border border-rose-200">
                              FAILED
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                              PENDING
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-[11px] text-slate-800 font-bold">
                          {b.paymentId ? (
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                              {b.paymentId}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Dashboard Footer metadata */}
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 text-slate-400 text-[10px] flex justify-between items-center whitespace-nowrap">
              <span>Showing {filteredBookings.length} of {bookings.length} Registered Bookings</span>
              <span>Hope Crest Registry Audit Engine v2.1</span>
            </div>
            
          </div>

          {/* SIMULATED HOSPTIAL MAIL SERVER / EMBEDDED NOTIFICATION LOG BENTO BOX (Spans 12) */}
          <div className="col-span-12 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs grid grid-cols-12">
            
            {/* Left selector sidebar inside inbox log box */}
            <div className="col-span-12 md:col-span-4 bg-slate-50 border-r border-slate-200 p-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <span className="font-bold text-xs font-display tracking-tight text-slate-800 uppercase flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-rose-500" />
                  Client Mock Post Office
                </span>
                <span className="px-1.5 py-0.5 bg-rose-100 text-rose-700 text-[9px] font-bold rounded">
                  {emails.length} Mail Delivery Logs
                </span>
              </div>

              <div className="space-y-2 mt-3 overflow-y-auto max-h-[300px]">
                {emails.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">No test confirmation emails emitted yet.</p>
                ) : (
                  emails.map((em) => (
                    <div
                      key={em.id}
                      onClick={() => setSelectedEmail(em)}
                      className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all ${
                        selectedEmail?.id === em.id
                          ? 'bg-white border-rose-500 shadow-2xs font-semibold'
                          : 'bg-slate-100/50 hover:bg-slate-100 border-transparent text-slate-600'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-slate-800 truncate block max-w-[150px]">{em.patientName}</span>
                        <span className="text-[10px] text-slate-400">{new Date(em.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 truncate">{em.subject}</p>
                      <span className="text-[9px] text-slate-400 uppercase mt-2 font-mono block">Log: {em.id}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right reader sandbox */}
            <div className="col-span-12 md:col-span-8 p-6 flex flex-col justify-between min-h-[350px]">
              {selectedEmail ? (
                <div className="space-y-4">
                  
                  {/* Email header details mock */}
                  <div className="pb-4 border-b border-slate-100 space-y-1 text-xs">
                    <p className="text-slate-400"><strong className="text-slate-600 font-bold text-xs">From:</strong> registry-system@hopecresthospital.org</p>
                    <p className="text-slate-400"><strong className="text-slate-600 font-bold text-xs">To:</strong> {selectedEmail.toEmail}</p>
                    <p className="text-slate-400"><strong className="text-slate-600 font-bold text-xs">Subject:</strong> {selectedEmail.subject}</p>
                    <p className="text-slate-400"><strong className="text-slate-600 font-bold text-xs">Date:</strong> {new Date(selectedEmail.sentAt).toLocaleString()}</p>
                  </div>

                  {/* Mail markup formatting preview box */}
                  <div className="bg-slate-950 p-4 rounded-2xl text-slate-200 text-xs font-mono whitespace-pre-wrap leading-relaxed max-h-[250px] overflow-y-auto border border-slate-800 selection:bg-teal-500/30">
                    {selectedEmail.body}
                  </div>

                  <p className="text-[10px] text-slate-400 flex items-center gap-1 bg-slate-50 p-2 rounded-lg">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    Simulated Email Delivery Successful. Address directions and payment Razorpay metadata embedded.
                  </p>

                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center h-full py-12 text-slate-400">
                  <Mail className="w-8 h-8 text-slate-300 mb-2" />
                  <p className="font-bold text-slate-600">No Email Log Selected</p>
                  <p className="text-xs text-slate-400 max-w-xs mt-0.5">Please book a test appointment above. A patient confirmation email will automatically populate here!</p>
                </div>
              )}
            </div>

          </div>

        </div>

      </main>

      {/* RAZORPAY TEST PAYMENT POPUP MODAL OVERLAY */}
      {isRazorpayOpen && activeBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-xs p-4 animate-fade-in">
          
          <div className="bg-[#111827] text-white w-full max-w-[430px] rounded-3xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col font-sans">
            
            {/* Razorpay Brand Header */}
            <div className="p-5 bg-[#1a2536] border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center font-bold font-display italic text-white text-base">
                  R
                </div>
                <div>
                  <h4 className="text-sm font-extrabold tracking-tight">Razorpay Test Checkout</h4>
                  <p className="text-[10px] text-slate-400">Hope Crest Hospital Registry</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Amount Settle</p>
                <p className="text-base font-extrabold text-blue-400 font-mono">${activeBooking.price}.00</p>
              </div>
            </div>

            {/* Test model instructions banner */}
            <div className="bg-amber-900/30 border-b border-amber-500/20 px-4 py-2 flex items-center gap-2 text-[10px] text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 animate-bounce" />
              <span>TEST TRANSACTION ENVIRONMENT — No real money or actual card credentials required.</span>
            </div>

            {razorpayStatus === 'success' ? (
              <div className="p-6 flex flex-col items-center text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-950 text-emerald-400 rounded-full flex items-center justify-center border border-emerald-500/40 shadow-lg shadow-emerald-500/20">
                  <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
                </div>

                <div className="space-y-1">
                  <h4 className="text-base font-black text-emerald-400 tracking-tight">Payment Completed Successfully!</h4>
                  <p className="text-[11px] text-slate-300">Your patient registration has been authorized.</p>
                </div>

                {/* Patient / Payment Summary Details Panel */}
                <div className="w-full bg-[#182232] border border-slate-800/80 rounded-2xl p-4 text-left text-xs space-y-2.5">
                  <div className="flex justify-between border-b border-slate-800 pb-1.5 text-slate-400">
                    <span className="text-slate-500 font-medium">Receipt Ref:</span>
                    <span className="font-mono font-bold text-white text-[11px]">
                      {activeBooking.paymentId || "pay_rzp_live_SECURE"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Patient Full Name:</span>
                    <span className="font-semibold text-slate-200">{activeBooking.patientName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Assigned Doctor:</span>
                    <span className="font-semibold text-teal-400">{activeBooking.doctor}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Service Department:</span>
                    <span className="text-slate-300 font-medium">{activeBooking.service}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Appointment Time:</span>
                    <span className="font-medium text-indigo-300">{activeBooking.date} @ {activeBooking.time}</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-slate-800">
                    <span className="text-slate-400 font-bold">Total Settled Fee:</span>
                    <span className="text-emerald-400 font-extrabold font-mono text-sm">${activeBooking.price}.00</span>
                  </div>
                </div>

                {/* Auto-redirect indicator */}
                <div className="text-[10px] text-slate-400 bg-slate-900/50 py-2 w-full rounded-xl border border-slate-800/40 flex items-center justify-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-teal-400 animate-ping"></div>
                  <span>Returning you back to Chatbot Assistant in <strong className="text-teal-400 text-xs font-bold">{razorpayCountdown}s</strong>...</span>
                </div>

                <button
                  type="button"
                  onClick={handleCloseRazorpayAndRedirectToChat}
                  className="w-full py-3 sm:py-3.5 bg-teal-500 hover:bg-teal-450 active:scale-98 text-slate-950 font-black rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                >
                  <MessageSquare className="w-4 h-4 text-slate-950" />
                  <span>Return to Chat Desk Now</span>
                </button>
              </div>
            ) : (
              <>
                {/* Simulated Payment forms content */}
                <div className="p-5 space-y-4 flex-grow">
                  
                  {/* Patient overview recap */}
                  <div className="bg-[#1e293b]/70 rounded-2xl p-3.5 border border-slate-800 text-xs space-y-1.5 text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Patient:</span>
                      <span className="font-bold text-white">{activeBooking.patientName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Service:</span>
                      <span className="text-blue-300-">{activeBooking.service}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Mobile Contact:</span>
                      <span className="font-mono text-slate-400">{activeBooking.patientPhone}</span>
                    </div>
                  </div>

                  {/* Payment methods selector */}
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Select Pay Channel</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'upi', label: 'UPI / QR' },
                        { id: 'card', label: 'Debit/Credit' },
                        { id: 'netbanking', label: 'Netbanking' }
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setRazorpayMethod(m.id as any)}
                          className={`py-2 text-[11px] font-semibold rounded-xl border text-center transition-all cursor-pointer ${
                            razorpayMethod === m.id
                              ? 'bg-blue-600 text-white border-blue-500 font-bold'
                              : 'bg-[#182232] hover:bg-[#1f2d42] text-slate-300 border-slate-800'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Method Detail Subform Inputs */}
                  <div className="bg-[#182232] border border-slate-800/80 rounded-2xl p-4 min-h-[90px] flex flex-col justify-center">
                    {razorpayMethod === 'upi' ? (
                      <div className="space-y-2 text-xs">
                        <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Enter Virtual Payment Address (VPA)</p>
                        <input
                          type="text"
                          value={razorpayUPI}
                          onChange={(e) => setRazorpayUPI(e.target.value)}
                          placeholder="patient@okhdfcbank"
                          className="w-full bg-[#111827] text-white border border-slate-800 px-3 py-2 rounded-lg text-xs font-mono focus:outline-hidden focus:border-blue-500"
                        />
                        <p className="text-[9px] text-slate-500">* You can type any mock UPI string for testing checkout results.</p>
                      </div>
                    ) : razorpayMethod === 'card' ? (
                      <div className="space-y-2 text-xs">
                        <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Dummy Card Information</p>
                        <input
                          type="text"
                          value={razorpayCardNo}
                          onChange={(e) => setRazorpayCardNo(e.target.value)}
                          placeholder="4111 2222 3333 4444"
                          className="w-full bg-[#111827] text-white border border-slate-800 px-3 py-2 rounded-lg text-xs font-mono focus:outline-hidden focus:border-blue-500"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            defaultValue="12/28"
                            disabled
                            className="bg-[#111827] text-slate-500 border border-slate-800 px-3 py-1.5 rounded-lg text-xs text-center font-mono"
                          />
                          <input
                            type="password"
                            defaultValue="123"
                            disabled
                            className="bg-[#111827] text-slate-500 border border-slate-100/10 px-3 py-1.5 rounded-lg text-xs text-center font-mono"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs space-y-2">
                        <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Simulated Retail Netbanking Core</p>
                        <select className="w-full bg-[#111827] text-white border border-slate-800 px-3 py-1.5 rounded-lg text-xs focus:outline-hidden">
                          <option>HDFC Retail Bank Test Sandbox</option>
                          <option>ICICI Core Net Portal</option>
                          <option>State Bank of India Corporate</option>
                          <option>Axis National Bank</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Status information */}
                  {razorpayStatus === 'processing' && (
                    <div className="flex items-center gap-2 text-blue-400 text-xs justify-center py-2">
                      <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                      <span>Contacting Razorpay Secure API Gateway...</span>
                    </div>
                  )}

                  {razorpayStatus === 'failure' && (
                    <div className="bg-rose-950/30 text-rose-300 border border-rose-900/30 p-2.5 rounded-xl text-center text-xs">
                      ⚠️ Transaction has been declined by the mock bank test pipeline.
                    </div>
                  )}

                </div>

                {/* Razorpay Footer Control Area */}
                <div className="p-4 bg-[#1a2536] border-t border-slate-800/60 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsRazorpayOpen(false)}
                    disabled={razorpayLoading}
                    className="flex-1 py-3.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 rounded-2xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Go Back
                  </button>
                  
                  <div className="flex-1 flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => handleCompleteRazorpayPayment(true)}
                      disabled={razorpayLoading}
                      className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-1 cursor-pointer shadow-md"
                    >
                      Confirm Pay ${activeBooking.price}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompleteRazorpayPayment(false)}
                      disabled={razorpayLoading}
                      className="w-full text-center text-[9px] text-slate-500 hover:text-slate-400"
                    >
                      Simulate Failed Payment
                    </button>
                  </div>
                </div>
              </>
            )}

          </div>

        </div>
      )}

      {/* Sticky footer for hospital address verification branding */}
      <footer className="bg-slate-900 text-slate-400 py-10 border-t border-slate-800 text-xs mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
          
          <div>
            <span className="font-bold text-white tracking-widest uppercase text-xs block mb-3 font-display">Hope Crest Hospital</span>
            <p className="leading-relaxed">
              We leverage safe electronic health registry models and local clinic assistants to streamline appointments and emergency consultations seamlessly for global medical hubs.
            </p>
          </div>

          <div>
            <span className="font-bold text-white tracking-widest uppercase text-xs block mb-3 font-display">Specialist Doctors Directory</span>
            <ul className="space-y-1 text-slate-400">
              <li>• Dr. Alan Mercer — General Medicine Consult ($80)</li>
              <li>• Dr. Sarah Bennett — Cardiology Assessment ($150)</li>
              <li>• Dr. Marcus Vance — Pediatric Consultation ($100)</li>
              <li>• Dr. Elena Rostova — Orthopedic Evaluation ($125)</li>
              <li>• Dr. Robert Chen — Neurology Specialist ($200)</li>
              <li>• Dr. Priya Nair — Dermatological Review ($110)</li>
            </ul>
          </div>

          <div className="space-y-2">
            <span className="font-bold text-white tracking-widest uppercase text-xs block mb-2 font-display">Address & Location Desk</span>
            <p className="flex items-center gap-1">
              <MapPin className="w-4 h-4 text-teal-500 shrink-0" />
              <span>456 Healthcare Blvd, Medical District, Metropolis</span>
            </p>
            <p className="flex items-center gap-1">
              <Phone className="w-4 h-4 text-teal-500 shrink-0" />
              <span>+1 (555) 762-0940 (Registry desk line)</span>
            </p>
            <p className="flex items-center gap-1">
              <Mail className="w-4 h-4 text-teal-500 shrink-0" />
              <span>appointments@hopecresthospital.org</span>
            </p>
          </div>

        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 border-t border-slate-800 text-center text-[10px] text-slate-500 mt-6 select-none leading-none">
          © {new Date().getFullYear()} Hope Crest Hospital Management System. All rights reserved. Razorpay test models configured inside metropolis containers.
        </div>
      </footer>

    </div>
  );
}
