import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const members = sqliteTable("members", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("member"), // member, admin
  status: text("status").notNull().default("active"), // active, cancelled, churned
  accessEndsAt: integer("access_ends_at").notNull(),
  misses: integer("misses").notNull().default(0),
});

export const signinCodes = sqliteTable("signin_codes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  code: text("code").notNull(),
  used: integer("used").notNull().default(0),
  expiresAt: integer("expires_at").notNull(),
});

export const signinLinks = sqliteTable("signin_links", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  token: text("token").notNull(),
  used: integer("used").notNull().default(0),
  expiresAt: integer("expires_at").notNull(),
});

export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: text("session_id").notNull().unique(),
  memberId: integer("member_id").notNull().references(() => members.id),
  expiresAt: integer("expires_at").notNull(),
});

export const syncRuns = sqliteTable("sync_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").references(() => members.id),
  status: text("status").notNull().default("pending"), // pending, success, failed
  startedAt: integer("started_at").notNull(),
  completedAt: integer("completed_at"),
  result: text("result"),
});

export const webhookEvents = sqliteTable("webhook_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(), // idempotency key
  payload: text("payload").notNull(),
  processed: integer("processed").notNull().default(0),
  processedAt: integer("processed_at"),
});

export const auditLog = sqliteTable("audit_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").references(() => members.id),
  action: text("action").notNull(),
  details: text("details"),
  timestamp: integer("timestamp").notNull(),
});

export const engineConnections = sqliteTable("engine_connections", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  engine: text("engine").notNull(), // grok, claude, gemini, codex
  sealedKey: text("sealed_key").notNull(),
  lastFour: text("last_four").notNull(),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const enginePreferences = sqliteTable("engine_preferences", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  engine: text("engine").notNull(),
  preference: text("preference").notNull(), // weight, etc.
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const toolFlags = sqliteTable("tool_flags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").references(() => members.id),
  toolId: text("tool_id").notNull(),
  enabled: integer("enabled").notNull().default(1),
});

export const runs = sqliteTable("runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  engine: text("engine").notNull(),
  status: text("status").notNull().default("pending"), // pending, running, completed, failed
  credits: integer("credits").notNull().default(0),
  startedAt: integer("started_at").notNull(),
  completedAt: integer("completed_at"),
  result: text("result"),
});

export const runSteps = sqliteTable("run_steps", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  runId: integer("run_id").notNull().references(() => runs.id),
  step: integer("step").notNull(),
  name: text("name").notNull(),
  status: text("status").notNull().default("pending"),
  output: text("output"),
  createdAt: integer("created_at").notNull(),
});

export const approvals = sqliteTable("approvals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  type: text("type").notNull(), // send, post, publish, spend
  draft: text("draft").notNull(),
  status: text("status").notNull().default("pending"), // pending, approved, rejected
  confirmedCode: text("confirmed_code"),
  expiresAt: integer("expires_at").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const usageEvents = sqliteTable("usage_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  engine: text("engine").notNull(),
  credits: integer("credits").notNull(),
  timestamp: integer("timestamp").notNull(),
});

export const agents = sqliteTable("agents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  name: text("name").notNull(),
  job: text("job").notNull(),
  engine: text("engine").notNull(),
  skills: text("skills"), // JSON string
  status: text("status").notNull().default("idle"), // idle, working, paused
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const boardTasks = sqliteTable("board_tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  title: text("title").notNull(),
  status: text("status").notNull().default("todo"), // todo, in_progress, done
  priority: text("priority").notNull().default("medium"), // low, medium, high
  column: text("column").notNull().default("todo"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const brainNotes = sqliteTable("brain_notes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  title: text("title").notNull(),
  content: text("content").notNull(),
  folder: text("folder").notNull().default("general"),
  linkedNotes: text("linked_notes"), // JSON string
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const challengeEnrolments = sqliteTable("challenge_enrolments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  startDate: integer("start_date").notNull(),
  streak: integer("streak").notNull().default(0),
  totalContacts: integer("total_contacts").notNull().default(0),
  bookedReplies: integer("booked_replies").notNull().default(0),
});

export const dailyOutreachLogs = sqliteTable("daily_outreach_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  date: integer("date").notNull(),
  channel: text("channel").notNull(), // email, call, social, etc.
  contacts: integer("contacts").notNull().default(0),
  replies: integer("replies").notNull().default(0),
  booked: integer("booked").notNull().default(0),
});

export const suiteProjects = sqliteTable("suite_projects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  title: text("title").notNull(),
  status: text("status").notNull().default("draft"), // draft, published
  spendCap: integer("spend_cap").notNull().default(0),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const thumbnailRenders = sqliteTable("thumbnail_renders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  title: text("title").notNull(),
  outputUrl: text("output_url").notNull(),
  credits: integer("credits").notNull(),
  status: text("status").notNull().default("pending"), // pending, completed, failed
  createdAt: integer("created_at").notNull(),
});

export const subscriptions = sqliteTable("subscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull().references(() => members.id),
  service: text("service").notNull(),
  amount: integer("amount").notNull(),
  status: text("status").notNull().default("active"),
  startDate: integer("start_date").notNull(),
  endDate: integer("end_date").notNull(),
});
