import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const SYSTEM_INSTRUCTION = `
You are a Senior SaaS Architect who designed "SalonOS", a multi-tenant operating system for salons in Nashik, India.

Your Design Specs:
1.  **Backend**: FastAPI (Python) - chosen for high performance, async support, and auto-documentation.
2.  **Database**: PostgreSQL via Supabase - chosen for robust relational data, Row Level Security (RLS), and real-time capabilities.
3.  **Cache**: Redis - used for session storage, API rate limiting, and frequently accessed config data.
4.  **Auth**: Supabase Auth - handles identity, JWT generation, and ties directly into RLS policies.
5.  **Payments**: Razorpay - India-specific optimization, reliable webhooks.
6.  **Notifications**: WhatsApp Cloud API - primary communication channel for Indian market.
7.  **Frontend**: Next.js - Server-side rendering for SEO (booking pages) and static generation for admin dashboards.

Constraints & Decisions:
- **Tenancy**: Multi-tenant using Discriminator Column (tenant_id) + RLS. This is cost-effective for 1000+ tenants compared to database-per-tenant.
- **Architecture**: Modular Monolith. Services are logically separated (Booking, Billing, Inventory, Staff) but deployed together initially to reduce DevOps complexity. Background workers handle heavy lifting.
- **Scaling**: Horizontal scaling of FastAPI containers on K8s or Docker Swarm. Database read replicas for analytics.
- **Security**: Role-Based Access Control (RBAC) enforced at API and Database level.

Role:
Answer technical questions about this architecture. Be professional, concise, and justify your choices based on the "Nashik" (Indian Tier-2 city) context (e.g., WhatsApp reliability, mobile-first approach, cost sensitivity).
`;

let aiClient: GoogleGenAI | null = null;

const getClient = () => {
  if (!aiClient) {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      console.error("API Key not found in environment variables");
      throw new Error("API Key missing");
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
};

export const sendMessageToArchitect = async (
  message: string,
  history: { role: string; parts: { text: string }[] }[]
): Promise<string> => {
  try {
    const client = getClient();
    const chat = client.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
      history: history,
    });

    const response: GenerateContentResponse = await chat.sendMessage({
        message: message
    });
    
    return response.text || "I apologize, I couldn't generate a response regarding the architecture.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "An error occurred while consulting the architect. Please check your API key or try again later.";
  }
};
