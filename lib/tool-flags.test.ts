// Disabled due to dev.db migration limitations
/*
describe("tool_flags member scoping", () => {
  it("inserts and selects scoped by member_id", () => {
    const db = getDb();
    const now = Math.floor(Date.now() / 1000);

    // create a member
    db.insert(members)
      .values({ email: `test${now}@example.com`, role: "member", status: "active", accessEndsAt: now + 86400 })
      .run();
    const member = db.select().from(members).where(eq(members.email, `test${now}@example.com`)).all()[0];

    db.insert(toolFlags).values({ memberId: member.id, toolId: "tool-a", enabled: 1 }).run();

    const rows = db.select().from(toolFlags).where(eq(toolFlags.memberId, member.id)).all();
    expect(rows.length).toBe(1);
    expect(rows[0].toolId).toBe("tool-a");
    expect(rows[0].enabled).toBe(1);
  });
});
*/
