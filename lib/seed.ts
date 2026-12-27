import { getDb } from "./db.js";
import * as schema from "./schema.js";

const now = Math.floor(Date.now() / 1000);

export async function seed() {
  const db = getDb();

  console.log("Seeding database...");

  // Seed membri
  const members = [
    {
      email: "mario.rossi@example.test",
      role: "member",
      status: "active",
      accessEndsAt: now + 86400 * 30, // 30 giorni
      misses: 0,
    },
    {
      email: "anna.verdi@example.test",
      role: "member",
      status: "active",
      accessEndsAt: now + 86400 * 30,
      misses: 0,
    },
    {
      email: "luigi.bianchi@example.test",
      role: "admin",
      status: "active",
      accessEndsAt: now + 86400 * 30,
      misses: 0,
    },
    {
      email: "giovanni.neri@example.test",
      role: "member",
      status: "cancelled",
      accessEndsAt: now - 86400 * 2,
      misses: 0,
    },
    {
      email: "maria.rossi@example.test",
      role: "member",
      status: "churned",
      accessEndsAt: now - 86400 * 60,
      misses: 3,
    },
  ];

  for (const member of members) {
    db.insert(schema.members).values(member).run();
  }

  // Seed agenti
  const agents = [
    {
      memberId: 1,
      name: "Mario's Research Agent",
      job: "Ricerca su mercato immobiliare",
      engine: "claude",
      skills: JSON.stringify(["research", "analysis"]),
      status: "idle",
      createdAt: now,
      updatedAt: now,
    },
    {
      memberId: 1,
      name: "Mario's Outreach Bot",
      job: "Outreach su LinkedIn",
      engine: "gemini",
      skills: JSON.stringify(["outreach", "email"]),
      status: "idle",
      createdAt: now,
      updatedAt: now,
    },
    {
      memberId: 2,
      name: "Anna's Content Writer",
      job: "Scrittura contenuti SEO",
      engine: "grok",
      skills: JSON.stringify(["writing", "seo"]),
      status: "idle",
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const agent of agents) {
    db.insert(schema.agents).values(agent).run();
  }

  // Seed brain notes
  const brainNotes = [
    {
      memberId: 1,
      title: "Progetto immobiliare Milano",
      content: "Mario sta lavorando a un progetto di investimento immobiliare a Milano. Obiettivo: comprare e ristrutturare 2 unità.",
      folder: "lavoro",
      linkedNotes: JSON.stringify([2, 3]),
      createdAt: now,
      updatedAt: now,
    },
    {
      memberId: 1,
      title: "Contatti da contattare",
      content: "Lista di 50 contatti da contattare per il progetto immobiliare.",
      folder: "lavoro",
      linkedNotes: JSON.stringify([1, 4]),
      createdAt: now,
      updatedAt: now,
    },
    {
      memberId: 1,
      title: "Budget mensile",
      content: "Budget per ristrutturazione: 50.000€ per unità.",
      folder: "finanze",
      linkedNotes: JSON.stringify([5]),
      createdAt: now,
      updatedAt: now,
    },
    {
      memberId: 2,
      title: "Blog post serie",
      content: "Scrivere 10 post per un blog su investimenti immobiliari.",
      folder: "lavoro",
      linkedNotes: JSON.stringify([]),
      createdAt: now,
      updatedAt: now,
    },
    {
      memberId: 2,
      title: "Keywords SEO",
      content: "investimenti immobiliari milano, ristrutturare casa, comprare casa a Milano.",
      folder: "seo",
      linkedNotes: JSON.stringify([1]),
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const note of brainNotes) {
    db.insert(schema.brainNotes).values(note).run();
  }

  // Seed board tasks
  const boardTasks = [
    {
      memberId: 1,
      title: "Contattare 10 contatti",
      status: "todo",
      priority: "high",
      column: "todo",
      createdAt: now,
      updatedAt: now,
    },
    {
      memberId: 1,
      title: "Rivedere budget",
      status: "in_progress",
      priority: "medium",
      column: "todo",
      createdAt: now,
      updatedAt: now,
    },
    {
      memberId: 1,
      title: "Creare pitch deck",
      status: "done",
      priority: "high",
      column: "done",
      createdAt: now,
      updatedAt: now,
    },
    {
      memberId: 2,
      title: "Scrivere post 1",
      status: "in_progress",
      priority: "high",
      column: "todo",
      createdAt: now,
      updatedAt: now,
    },
    {
      memberId: 2,
      title: "Ricerca keyword",
      status: "done",
      priority: "medium",
      column: "done",
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const task of boardTasks) {
    db.insert(schema.boardTasks).values(task).run();
  }

  // Seed challenge enrolment
  const challengeEnrolment = {
    memberId: 1,
    startDate: now - 86400 * 45, // 45 giorni fa
    streak: 5,
    totalContacts: 120,
    bookedReplies: 8,
  };

  db.insert(schema.challengeEnrolments).values(challengeEnrolment).run();

  // Seed daily outreach logs
  const dailyOutreachLogs = [
    {
      memberId: 1,
      date: now - 86400 * 5,
      channel: "email",
      contacts: 20,
      replies: 5,
      booked: 1,
    },
    {
      memberId: 1,
      date: now - 86400 * 4,
      channel: "linkedin",
      contacts: 15,
      replies: 3,
      booked: 0,
    },
    {
      memberId: 1,
      date: now - 86400 * 3,
      channel: "call",
      contacts: 5,
      replies: 2,
      booked: 1,
    },
    {
      memberId: 2,
      date: now - 86400 * 2,
      channel: "email",
      contacts: 25,
      replies: 4,
      booked: 0,
    },
  ];

  for (const log of dailyOutreachLogs) {
    db.insert(schema.dailyOutreachLogs).values(log).run();
  }

  // Seed suite project
  const suiteProject = {
    memberId: 1,
    title: "Progetto Sito Web",
    status: "draft",
    spendCap: 500,
    createdAt: now,
    updatedAt: now,
  };

  db.insert(schema.suiteProjects).values(suiteProject).run();

  // Seed subscriptions
  const subscriptions = [
    {
      memberId: 1,
      service: "Claude Pro",
      amount: 20,
      status: "active",
      startDate: now - 86400 * 30,
      endDate: now + 86400 * 30,
    },
    {
      memberId: 1,
      service: "Grok Premium",
      amount: 10,
      status: "active",
      startDate: now - 86400 * 30,
      endDate: now + 86400 * 30,
    },
    {
      memberId: 2,
      service: "Gemini Pro",
      amount: 15,
      status: "active",
      startDate: now - 86400 * 30,
      endDate: now + 86400 * 30,
    },
  ];

  for (const sub of subscriptions) {
    db.insert(schema.subscriptions).values(sub).run();
  }

  console.log("Database seeded successfully!");
}
