/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Booking {
  id: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  service: string;
  doctor: string;
  date: string;
  time: string;
  price: number;
  paymentStatus: 'pending' | 'completed' | 'failed';
  paymentId?: string;
  createdAt: string;
  cameFromChatbot: boolean;
}

export interface HospitalService {
  id: string;
  name: string;
  doctor: string;
  price: number;
  department: string;
  description: string;
  availableSlots: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: string;
  // Option to embed a interactive wizard directly inside the chat flow for smooth booking
  bookingWidget?: {
    step: 'form' | 'payment' | 'success';
    selectedServiceId?: string;
    patientName?: string;
    patientPhone?: string;
    patientEmail?: string;
    date?: string;
    time?: string;
    bookingId?: string;
    isPaymentLoading?: boolean;
  };
}

export interface EmailLog {
  id: string;
  toEmail: string;
  subject: string;
  body: string;
  sentAt: string;
  bookingId: string;
  patientName: string;
  realSmtpSent?: boolean;
  smtpError?: string;
}
