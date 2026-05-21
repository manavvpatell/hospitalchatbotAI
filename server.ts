import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import nodemailer from "nodemailer";
import { Booking, HospitalService, EmailLog } from "./src/types";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Hospital static info
const HOSPITAL_INFO = {
  name: "Hope Crest Hospital",
  address: "456 Healthcare Blvd, Medical District, Suite 100, Metropolis",
  phone: "+1 (555) 762-0940",
  email: "appointments@hopecresthospital.org"
};

// Available hospital services & doctors
const HOSPITAL_SERVICES: HospitalService[] = [
  {
    id: "serv-gen-med",
    name: "General Medicine Consult",
    doctor: "Dr. Alan Mercer",
    price: 80,
    department: "General Medicine",
    description: "Routine health checkups, wellness examinations, prescription renewals, and general medical advice.",
    availableSlots: ["09:00 AM", "10:30 AM", "11:30 AM", "02:00 PM", "03:30 PM", "04:30 PM"]
  },
  {
    id: "serv-cardio",
    name: "Cardiology Assessment",
    doctor: "Dr. Sarah Bennett",
    price: 150,
    department: "Cardiology",
    description: "Comprehensive cardiovascular evaluation, chest pain review, heart health reports, and standard ECG diagnostics.",
    availableSlots: ["09:30 AM", "11:00 AM", "01:30 PM", "03:00 PM", "04:00 PM"]
  },
  {
    id: "serv-pedia",
    name: "Pediatric Consultation",
    doctor: "Dr. Marcus Vance",
    price: 100,
    department: "Pediatrics",
    description: "Specialized childcare consults, routine infant immunizations, growth checklists, and generic pediatric wellness.",
    availableSlots: ["10:00 AM", "11:30 AM", "02:30 PM", "03:30 PM", "05:00 PM"]
  },
  {
    id: "serv-ortho",
    name: "Orthopedic Evaluation",
    doctor: "Dr. Elena Rostova",
    price: 125,
    department: "Orthopedics",
    description: "Specialist consultation for joints, back pains, bone fractures, sport injuries, and physiotheraphy reviews.",
    availableSlots: ["09:00 AM", "10:00 AM", "11:00 AM", "01:00 PM", "02:30 PM", "04:00 PM"]
  },
  {
    id: "serv-neuro",
    name: "Neurology consultations",
    doctor: "Dr. Robert Chen",
    price: 200,
    department: "Neurology",
    description: "Comprehensive neurology consult, screening for chronic migraines, nerve pathways, sleep disorders, and motor triggers.",
    availableSlots: ["10:30 AM", "01:00 PM", "03:15 PM", "04:30 PM"]
  },
  {
    id: "serv-derma",
    name: "Dermatological Review",
    doctor: "Dr. Priya Nair",
    price: 110,
    department: "Dermatology",
    description: "Professional skin review, custom acne treatments, cosmetic mole scanning, and general skin disease treatments.",
    availableSlots: ["11:15 AM", "12:00 PM", "02:00 PM", "03:45 PM", "04:45 PM"]
  }
];

// Seed initial bookings for rich dashboard analytical displays
let bookingsList: Booking[] = [
  {
    id: "bk-101",
    patientName: "John Doe",
    patientPhone: "+1 (555) 123-4567",
    service: "General Medicine Consult",
    doctor: "Dr. Alan Mercer",
    date: "2026-05-22",
    time: "10:30 AM",
    price: 80,
    paymentStatus: "completed",
    paymentId: "pay_test_seeded01",
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    cameFromChatbot: true
  },
  {
    id: "bk-102",
    patientName: "Alice Smith",
    patientPhone: "+1 (555) 987-6543",
    service: "Cardiology Assessment",
    doctor: "Dr. Sarah Bennett",
    date: "2026-05-23",
    time: "01:30 PM",
    price: 150,
    paymentStatus: "completed",
    paymentId: "pay_test_seeded02",
    createdAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    cameFromChatbot: true
  },
  {
    id: "bk-103",
    patientName: "Michael Johnson",
    patientPhone: "+1 (555) 441-2091",
    service: "Orthopedic Evaluation",
    doctor: "Dr. Elena Rostova",
    date: "2026-05-24",
    time: "11:00 AM",
    price: 125,
    paymentStatus: "completed",
    paymentId: "pay_test_seeded03",
    createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    cameFromChatbot: false
  },
  {
    id: "bk-104",
    patientName: "Sarah Connor",
    patientPhone: "+1 (555) 773-0102",
    service: "Pediatric Consultation",
    doctor: "Dr. Marcus Vance",
    date: "2026-05-22",
    time: "02:30 PM",
    price: 100,
    paymentStatus: "completed",
    paymentId: "pay_test_seeded04",
    createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    cameFromChatbot: true
  },
  {
    id: "bk-105",
    patientName: "Rohan Sharma",
    patientPhone: "+1 (555) 234-5678",
    service: "Dermatological Review",
    doctor: "Dr. Priya Nair",
    date: "2026-05-25",
    time: "02:00 PM",
    price: 110,
    paymentStatus: "completed",
    paymentId: "pay_test_seeded05",
    createdAt: new Date().toISOString(),
    cameFromChatbot: true
  }
];

// In-memory logs of sent confirmation emails
let emailLogsList: EmailLog[] = [
  {
    id: "em-seeded01",
    toEmail: "john.doe@example.com",
    subject: "Hope Crest Hospital appointment confirmation - John Doe",
    body: `Dear John Doe,\n\nYour appointment booking at Hope Crest Hospital has been confirmed successfully.\n\n--- APPOINTMENT DETAILS ---\nService: General Medicine Consult\nDoctor: Dr. Alan Mercer\nDate: 2026-05-22\nTime: 10:30 AM\n\n--- PATIENT INFORMATION ---\nName: John Doe\nPhone: +1 (555) 123-4567\n\n--- PAYMENT INFORMATION ---\nAmount Paid: $80\nStatus: PAID (Razorpay ID: pay_test_seeded01)\n\n--- HOSPITAL LOCATION ---\nAddress: 456 Healthcare Blvd, Medical District, Suite 100, Metropolis\nPhone: +1 (555) 762-0940\n\nThank you for choosing Hope Crest Hospital.\nBest regards,\nAppointment Registry Desk`,
    sentAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    bookingId: "bk-101",
    patientName: "John Doe"
  }
];

// Endpoint: get list of hospital services/specialties
app.get("/api/services", (req, res) => {
  res.json(HOSPITAL_SERVICES);
});

// Endpoint: get list of appointments/bookings
app.get("/api/bookings", (req, res) => {
  res.json(bookingsList);
});

// Endpoint: create a booking
app.post("/api/bookings", (req, res) => {
  const { patientName, patientPhone, patientEmail, serviceId, date, time, cameFromChatbot } = req.body;

  if (!patientName || !patientPhone || !serviceId || !date || !time) {
    return res.status(400).json({ error: "Missing required booking details." });
  }

  const selectedService = HOSPITAL_SERVICES.find(s => s.id === serviceId);
  if (!selectedService) {
    return res.status(404).json({ error: "Selected service department was not found." });
  }

  // Prevent double booking for the same doctor at the same time and date
  const isSlotTaken = bookingsList.some(b => 
    b.doctor === selectedService.doctor && 
    b.date === date && 
    b.time === time && 
    b.paymentStatus !== "failed"
  );
  
  if (isSlotTaken) {
    return res.status(409).json({ 
      error: `Dr. ${selectedService.doctor} is already booked on ${date} at ${time}. Please select another date/time slot.` 
    });
  }

  const newBooking: Booking = {
    id: `bk-${Math.floor(100000 + Math.random() * 900000)}`,
    patientName,
    patientPhone,
    patientEmail: patientEmail || undefined,
    service: selectedService.name,
    doctor: selectedService.doctor,
    date,
    time,
    price: selectedService.price,
    paymentStatus: "pending",
    createdAt: new Date().toISOString(),
    cameFromChatbot: !!cameFromChatbot
  };

  bookingsList.push(newBooking);
  res.status(201).json(newBooking);
});

// Helper: Send a real email if SMTP settings are configured in environment variables
interface SmtpResult {
  success: boolean;
  error?: string;
}

async function sendRealEmail(toEmail: string, subject: string, body: string): Promise<SmtpResult> {
  const host = process.env.SMTP_HOST;
  const portStr = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const fromName = process.env.SMTP_FROM_NAME || "Hope Crest Hospital";
  const fromEmail = process.env.SMTP_FROM_EMAIL || "appointments@hopecresthospital.org";

  if (!host || !user || !pass) {
    return {
      success: false,
      error: "SMTP environment settings are blank. Configure SMTP_HOST, SMTP_USER, and SMTP_PASS variables via the Settings secret panel."
    };
  }

  const port = portStr ? parseInt(portStr, 10) : 587;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: toEmail,
      subject: subject,
      text: body,
      html: body.split("\n").map(line => {
        if (line.startsWith("---") && line.endsWith("---")) {
          return `<h4 style="margin: 14px 0 6px 0; color: #0d9488; font-family: sans-serif; text-transform: uppercase; font-size: 11px; letter-spacing: 0.05em;">${line.replace(/---/g, '').trim()}</h4>`;
        }
        return `<p style="margin: 4px 0; font-family: sans-serif; font-size: 13px; color: #334155; line-height: 1.5;">${line}</p>`;
      }).join(""),
    });

    console.log(`[SMTP SUCCESS] Real email dispatched successfully to ${toEmail}`);
    return { success: true };
  } catch (err: any) {
    const errText = err.message || "Unknown SMTP compilation error.";
    console.error(`[SMTP FAILURE] Could not send email to ${toEmail}:`, errText);
    return { success: false, error: errText };
  }
}

// Endpoint: pay for a booking (razorpay success callback simulation)
app.post("/api/bookings/:id/pay", async (req, res) => {
  const { id } = req.params;
  const { paymentId, paymentStatus } = req.body;

  const booking = bookingsList.find(b => b.id === id);
  if (!booking) {
    return res.status(404).json({ error: "Booking reference was not found." });
  }

  booking.paymentStatus = paymentStatus || "completed";
  booking.paymentId = paymentId || `pay_rzp_mock_${Math.random().toString(36).substring(2, 9)}`;

  // Generate a mock confirmation email content
  const targetEmail = booking.patientEmail || `${booking.patientName.toLowerCase().replace(/\s+/g, ".")}@example.com`;
  const emailContent = `Dear ${booking.patientName},\n\nYour appointment booking at ${HOSPITAL_INFO.name} has been confirmed successfully!\n\n--- Appointment Details ---\nService Department: ${booking.service}\nSpecialist Doctor: ${booking.doctor}\nScheduled Date: ${booking.date}\nScheduled Time Slot: ${booking.time}\n\n--- Patient Information ---\nFull Name: ${booking.patientName}\nMobile Contact: ${booking.patientPhone}\nEmail Contact: ${targetEmail}\n\n--- Payment Information ---\nTotal Amount Settled: $${booking.price}.00\nAuthorizing Reference: ${booking.paymentId}\nStatus: PAID SUCCESSFULLY\n\n--- Hospital Location ---\nAddress: ${HOSPITAL_INFO.address}\nDistrict Desk: ${HOSPITAL_INFO.phone}\n\nThank you for trusting Hope Crest Hospital with your family healthcare. Please arrive 15 minutes prior to your scheduled slot with a valid government ID or medical prescription history.\n\nBest regards,\nAppointment Registry Desk\n${HOSPITAL_INFO.name}`;

  // Execute real-time trigger to Gmail inbox if configured
  const smtpResult = await sendRealEmail(targetEmail, `${HOSPITAL_INFO.name} Appointment Confirmed - ${booking.patientName}`, emailContent);

  const newEmail: EmailLog = {
    id: `em-${Math.floor(100000 + Math.random() * 900000)}`,
    toEmail: targetEmail,
    subject: `${HOSPITAL_INFO.name} Appointment Confirmation - ${booking.patientName}`,
    body: emailContent,
    sentAt: new Date().toISOString(),
    bookingId: booking.id,
    patientName: booking.patientName,
    realSmtpSent: smtpResult.success,
    smtpError: smtpResult.error
  };

  emailLogsList.push(newEmail);

  res.status(200).json({
    message: "Payment registered successfully.",
    booking,
    email: newEmail
  });
});

// Endpoint: get logs of confirmation emails
app.get("/api/email-logs", (req, res) => {
  res.json(emailLogsList);
});

// Setup the Gemini API Client
let geminiClient: GoogleGenAI | null = null;
const API_KEY = process.env.GEMINI_API_KEY;

if (API_KEY) {
  try {
    geminiClient = new GoogleGenAI({
      apiKey: API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini Client initialized successfully using server-side API Key.");
  } catch (err) {
    console.error("Error setting up Gemini Client:", err);
  }
} else {
  console.log("No GEMINI_API_KEY env key detected. Operating in mock fallback mode.");
}

// Endpoint: chat with hospital chatbot assistant
app.post("/api/chat", async (req, res) => {
  const { messages } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid discussion payload format." });
  }

  // System instructions explaining Hope Crest Hospital's specs, doctors, prices and booking steps.
  const systemInstruction = `You are a warm, highly professional medical receptionist and customer service assistant for Hope Crest Hospital.
Your goal is to answer questions about the hospital services, doctors, scheduling timings, and fees.
Keep your responses friendly, succinct, empathetic, and clear.

Here is the factual directory information you have available:
- Hospital Name: ${HOSPITAL_INFO.name}
- Address: ${HOSPITAL_INFO.address}
- Contact Phone: ${HOSPITAL_INFO.phone}
- Support Email: ${HOSPITAL_INFO.email}

SERVICES & DEPARTMENTS AVAILABLE:
${HOSPITAL_SERVICES.map(s => `- ${s.name} (Doctor: ${s.doctor}, Price: $${s.price}, Dept: ${s.department}). Details: ${s.description}. Standard Slots: ${s.availableSlots.join(", ")}`).join("\n")}

BOOKING TIMINGS & INSTRUCTIONS:
- Users can view and book appointments through the "Book Appointment" widget on the chatbot screen or next to it.
- To book an appointment, they MUST provide their Full Name and Phone Number, then they can pay securely using our integrated Razorpay Test Payment module.
- Remind users that after payment, they will instantly see confirmation details, and a mock verification email containing their booking and address description will be automatically delivered to test.

If a user asks to book an appointment:
1. Enthusiastically check which department or doctor they need.
2. Politely inform them that they can initiate the booking directly in the user-interface booking sidebar or the dynamic button inside the chat!
3. Help answer questions they might have about costs, doctors' names, schedules, or test routes.
4. Try to avoid giving complex diagnostic medical advice; always advise consulting our doctors for personal treatments.`;

  // Fallback assistant logic in case Gemini API is not configured
  if (!geminiClient) {
    const lastUserMessage = messages[messages.length - 1]?.text || "";
    let reply = "Hello! I am your Hope Crest Hospital assistant. I'm currently running in demonstration fallback mode. How can I assist you with standard service details, scheduling, or fee information today?";

    const queryLower = lastUserMessage.toLowerCase();
    if (queryLower.includes("services") || queryLower.includes("departments") || queryLower.includes("available")) {
      reply = `We provide several premium healthcare services:
1. **General Medicine Consult** with Dr. Alan Mercer ($80)
2. **Cardiology Assessment** with Dr. Sarah Bennett ($150)
3. **Pediatric Consultation** with Dr. Marcus Vance ($100)
4. **Orthopedic Evaluation** with Dr. Elena Rostova ($125)
5. **Neurology Consult** with Dr. Robert Chen ($200)
6. **Dermatological Review** with Dr. Priya Nair ($110)

Would you like to book an appointment for any of these? You can fill the details directly in the booking form!`;
    } else if (queryLower.includes("appointment") || queryLower.includes("book") || queryLower.includes("schedule")) {
      reply = "To book an appointment, you can use the interactive **Quick Booking Form** in the sidebar or directly at the top. You just need to enter your Name and Mobile number, choose a department, choose a slot, and proceed with our Razorpay Test Payment. Let me know if you have questions about specific doctors or prices first!";
    } else if (queryLower.includes("doctor") || queryLower.includes("fee") || queryLower.includes("price") || queryLower.includes("cost")) {
      reply = "Our consult prices vary by department: Dr. Mercer (General Med) is $80, Dr. Bennett (Cardiology) is $150, Dr. Vance (Pediatrics) is $100, Dr. Rostova (Orthopedics) is $125, Dr. Chen (Neurology) is $200, and Dr. Nair (Dermatology) is $110. All consultations are 30-45 minutes.";
    } else if (queryLower.includes("address") || queryLower.includes("where") || queryLower.includes("location") || queryLower.includes("phone")) {
      reply = `We are located at:
**${HOSPITAL_INFO.name}**
${HOSPITAL_INFO.address}
Phone: ${HOSPITAL_INFO.phone}`;
    }

    // Delay slightly to simulate AI network response lag
    await new Promise(resolve => setTimeout(resolve, 800));
    return res.json({ text: reply });
  }

  try {
    // Format chat history for @google/genai SDK
    // Map history elements into appropriate types
    const geminiContents = messages.map(msg => ({
      role: msg.role === "model" ? "model" as const : "user" as const,
      parts: [{ text: msg.text }]
    }));

    // Perform generation Content
    const response = await geminiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: geminiContents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text });
  } catch (err: any) {
    console.error("Gemini API server route error:", err);
    res.status(500).json({ error: "Failed to communicate with the medical AI assistant. " + err.message });
  }
});

// Setup Vite Dev Server / Static Assets handling
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server starting on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer();
