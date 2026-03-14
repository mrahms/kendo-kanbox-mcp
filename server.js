import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express from "express";
import { z } from "zod";

const KENDO_API_KEY = process.env.KENDO_API_KEY;
const KANBOX_API_KEY = process.env.KANBOX_API_KEY;
const PORT = process.env.PORT || 3000;
const KENDO_BASE = "https://kendoemailapp.com";
const KANBOX_BASE = "https://api.kanbox.io";

function createServer() {
  const server = new McpServer({ name: "kendo-kanbox-mcp", version: "1.0.0" });

  // --- KENDO TOOLS ---
  server.tool("kendo_find_email_by_linkedin",
    "Find a person's verified email address from their LinkedIn profile URL",
    { linkedin_url: z.string().describe("Full LinkedIn profile URL") },
    async ({ linkedin_url }) => {
      const r = await fetch(`${KENDO_BASE}/emailbylinkedin?linkedin_url=${encodeURIComponent(linkedin_url)}&apikey=${KENDO_API_KEY}`);
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kendo_find_email_by_name",
    "Find a person's email by first name, last name and company domain",
    {
      first: z.string().describe("Person's first name"),
      last: z.string().describe("Person's last name"),
      domain: z.string().describe("Company domain e.g. google.com")
    },
    async ({ first, last, domain }) => {
      const r = await fetch(`${KENDO_BASE}/emailbyname?first=${encodeURIComponent(first)}&last=${encodeURIComponent(last)}&domain=${encodeURIComponent(domain)}&apikey=${KENDO_API_KEY}`);
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kendo_company_leads",
    "Get contacts and leads from a company by domain",
    { domain: z.string().describe("Company domain e.g. google.com") },
    async ({ domain }) => {
      const r = await fetch(`${KENDO_BASE}/companyleads?domain=${encodeURIComponent(domain)}&apikey=${KENDO_API_KEY}`);
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kendo_company_leads_info",
    "Get detailed info about company leads by domain",
    { domain: z.string().describe("Company domain e.g. google.com") },
    async ({ domain }) => {
      const r = await fetch(`${KENDO_BASE}/companyleadsinfo?domain=${encodeURIComponent(domain)}&apikey=${KENDO_API_KEY}`);
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kendo_get_credits",
    "Check remaining Kendo Email API credits",
    {},
    async () => {
      const r = await fetch(`${KENDO_BASE}/getcredit?apikey=${KENDO_API_KEY}`);
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kendo_reverse_email",
    "Get name and details from an email address",
    { email: z.string().describe("Email address to look up") },
    async ({ email }) => {
      const r = await fetch(`${KENDO_BASE}/namebyemail?email=${encodeURIComponent(email)}&apikey=${KENDO_API_KEY}`);
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kendo_enrich_by_name",
    "Look up a person's LinkedIn profile by name and company",
    {
      first: z.string().describe("First name"),
      last: z.string().describe("Last name"),
      domain: z.string().describe("Company domain")
    },
    async ({ first, last, domain }) => {
      const r = await fetch(`${KENDO_BASE}/linkedinbyname?first=${encodeURIComponent(first)}&last=${encodeURIComponent(last)}&domain=${encodeURIComponent(domain)}&apikey=${KENDO_API_KEY}`);
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kendo_enrich_by_email",
    "Look up a person's LinkedIn profile by email",
    { email: z.string().describe("Email address") },
    async ({ email }) => {
      const r = await fetch(`${KENDO_BASE}/linkedinbyemail?email=${encodeURIComponent(email)}&apikey=${KENDO_API_KEY}`);
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kendo_company_by_domain",
    "Get company profile by domain",
    { domain: z.string().describe("Company domain") },
    async ({ domain }) => {
      const r = await fetch(`${KENDO_BASE}/companybydomain?domain=${encodeURIComponent(domain)}&apikey=${KENDO_API_KEY}`);
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  // --- KANBOX TOOLS ---
  server.tool("kanbox_search_members",
    "Search inbox, connections, or unread messages in Kanbox",
    {
      q: z.string().optional().describe("Fuzzy name search"),
      type: z.enum(["inbox", "unread_inbox", "connections"]).optional().describe("Filter by member type"),
      limit: z.number().optional().describe("Max results 1-100"),
      offset: z.number().optional().describe("Results to skip")
    },
    async (args) => {
      const params = new URLSearchParams();
      if (args.q) params.set("q", args.q);
      if (args.type) params.set("type", args.type);
      if (args.limit) params.set("limit", String(args.limit));
      if (args.offset) params.set("offset", String(args.offset));
      const r = await fetch(`${KANBOX_BASE}/public/members?${params}`, {
        headers: { "X-API-Key": KANBOX_API_KEY }
      });
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kanbox_search_leads",
    "Search scraped leads in Kanbox by list name or query",
    {
      name: z.string().optional().describe("List name filter"),
      q: z.string().optional().describe("Search query"),
      limit: z.number().optional().describe("Max results 1-100")
    },
    async (args) => {
      const params = new URLSearchParams();
      if (args.name) params.set("name", args.name);
      if (args.q) params.set("q", args.q);
      if (args.limit) params.set("limit", String(args.limit));
      const r = await fetch(`${KANBOX_BASE}/public/leads?${params}`, {
        headers: { "X-API-Key": KANBOX_API_KEY }
      });
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kanbox_list_lists",
    "Get all Kanbox lead lists",
    {},
    async () => {
      const r = await fetch(`${KANBOX_BASE}/public/lists`, {
        headers: { "X-API-Key": KANBOX_API_KEY }
      });
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kanbox_get_messages",
    "Get conversation messages from Kanbox",
    { conversation_id: z.number().describe("Conversation ID from search_members") },
    async ({ conversation_id }) => {
      const r = await fetch(`${KANBOX_BASE}/public/messages?conversation_id=${conversation_id}`, {
        headers: { "X-API-Key": KANBOX_API_KEY }
      });
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool("kanbox_add_lead_url",
    "Add a lead to Kanbox by LinkedIn URL for full enrichment",
    {
      linkedin_profile_url: z.string().describe("Full LinkedIn profile URL"),
      list: z.string().describe("Kanbox list name")
    },
    async ({ linkedin_profile_url, list }) => {
      const r = await fetch(`${KANBOX_BASE}/public/leadurl`, {
        method: "POST",
        headers: { "X-API-Key": KANBOX_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ linkedin_profile_url, list })
      });
      const data = await r.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  return server;
}

const app = express();
app.use(express.json());

app.all("/mcp", async (req, res) => {
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

app.options("/mcp", (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
  res.sendStatus(204);
});

app.get("/", (req, res) => res.json({ status: "Kendo + Kanbox MCP server running" }));

app.listen(PORT, () => console.log(`MCP server on port ${PORT}`));
