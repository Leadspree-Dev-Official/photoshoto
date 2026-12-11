import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Security regression tests for migration 0006.
 *
 * They need a disposable Supabase project (or local Supabase) with the
 * migrations applied and these env vars:
 *
 *   SUPABASE_TEST_URL
 *   SUPABASE_TEST_ANON_KEY
 *   SUPABASE_TEST_SERVICE_ROLE_KEY
 *
 * Run with:
 *   SUPABASE_TEST_URL=... SUPABASE_TEST_ANON_KEY=... \
 *   SUPABASE_TEST_SERVICE_ROLE_KEY=... npm test
 *
 * Without them the suite is skipped so the normal unit run stays green.
 */

const url = process.env.SUPABASE_TEST_URL;
const anonKey = process.env.SUPABASE_TEST_ANON_KEY;
const serviceKey = process.env.SUPABASE_TEST_SERVICE_ROLE_KEY;
const configured = Boolean(url && anonKey && serviceKey);

const email = `rls-test-${Date.now()}@photoshoto.test`;
const password = `Test-${Math.random().toString(36).slice(2)}-Pass1!`;

describe.skipIf(!configured)("security hardening (RLS)", () => {
  let service: SupabaseClient;
  let anon: SupabaseClient;
  let userId: string;
  let studioId: string;
  let invoiceId: string;
  let domainId: string;

  beforeAll(async () => {
    service = createClient(url!, serviceKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    anon = createClient(url!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: created, error: createError } =
      await service.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
    if (createError || !created.user) {
      throw new Error(`Could not create test user: ${createError?.message}`);
    }
    userId = created.user.id;

    // Service role is allowed to create the fixture in a trusted state.
    const { data: studio, error: studioError } = await service
      .from("photographer_studios")
      .insert({
        owner_id: userId,
        name: "RLS Test Studio",
        slug: `rls-test-${Date.now()}`,
        city: "Mumbai",
        status: "pending_review",
        verification: "pending",
        plan_code: "free",
      })
      .select("id")
      .single();
    if (studioError || !studio) {
      throw new Error(`Could not create studio: ${studioError?.message}`);
    }
    studioId = studio.id;

    const { data: invoice, error: invoiceError } = await service
      .from("invoices")
      .insert({
        studio_id: studioId,
        number: `RLS-${Date.now()}`,
        issue_date: new Date().toISOString().slice(0, 10),
        due_date: new Date().toISOString().slice(0, 10),
        subtotal: 1000,
        total_amount: 1000,
        balance_due: 1000,
        status: "sent",
      })
      .select("id")
      .single();
    if (invoiceError || !invoice) {
      throw new Error(`Could not create invoice: ${invoiceError?.message}`);
    }
    invoiceId = invoice.id;

    const { error: signInError } = await anon.auth.signInWithPassword({
      email,
      password,
    });
    if (signInError) {
      throw new Error(`Could not sign in test user: ${signInError.message}`);
    }
  }, 30_000);

  afterAll(async () => {
    if (domainId) await service.from("domains").delete().eq("id", domainId);
    if (invoiceId) await service.from("invoices").delete().eq("id", invoiceId);
    if (studioId) await service.from("photographer_studios").delete().eq("id", studioId);
    if (userId) await service.auth.admin.deleteUser(userId);
  }, 30_000);

  it("does not let a user promote themselves to admin", async () => {
    await anon.from("profiles").update({ role: "admin" }).eq("id", userId);

    const { data } = await service
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    expect(data?.role).toBe("photographer");
  });

  it("does not let a photographer self-activate or self-verify a studio", async () => {
    await anon
      .from("photographer_studios")
      .update({ status: "active", verification: "verified", plan_code: "pro" })
      .eq("id", studioId);

    const { data } = await service
      .from("photographer_studios")
      .select("status, verification, plan_code")
      .eq("id", studioId)
      .single();

    expect(data?.status).toBe("pending_review");
    expect(data?.verification).toBe("pending");
    expect(data?.plan_code).toBe("free");
  });

  it("adds domains as pending and blocks direct verification updates", async () => {
    const { data: created, error } = await anon.rpc("add_domain", {
      p_studio: studioId,
      p_hostname: `rls-${Date.now()}.example.com`,
    });
    expect(error).toBeNull();
    expect(created).toBeTruthy();
    domainId = created as string;

    const { data: before } = await service
      .from("domains")
      .select("status, ssl_status")
      .eq("id", domainId)
      .single();
    expect(before?.status).toBe("pending");
    expect(before?.ssl_status).toBe("pending");

    const { error: updateError } = await anon
      .from("domains")
      .update({ status: "active", ssl_status: "active" })
      .eq("id", domainId);

    // Column/table write is revoked for members; either an error or a
    // preserved value is acceptable, but it must never become active.
    if (!updateError) {
      const { data: after } = await service
        .from("domains")
        .select("status")
        .eq("id", domainId)
        .single();
      expect(after?.status).toBe("pending");
    }
  });

  it("does not let an invoice be marked paid without a payment", async () => {
    await anon
      .from("invoices")
      .update({ status: "paid", amount_paid: 1000, balance_due: 0 })
      .eq("id", invoiceId);

    const { data } = await service
      .from("invoices")
      .select("status, amount_paid, balance_due")
      .eq("id", invoiceId)
      .single();

    expect(data?.status).toBe("sent");
    expect(Number(data?.amount_paid)).toBe(0);
    expect(Number(data?.balance_due)).toBe(1000);
  });

  it("prevents direct inserts of an already-paid invoice", async () => {
    const { error } = await anon.from("invoices").insert({
      studio_id: studioId,
      number: `RLS-DIRECT-${Date.now()}`,
      issue_date: new Date().toISOString().slice(0, 10),
      due_date: new Date().toISOString().slice(0, 10),
      subtotal: 500,
      total_amount: 500,
      amount_paid: 500,
      balance_due: 0,
      status: "paid",
    });

    // Either RLS rejects the insert outright, or the protection trigger
    // rewrites it to a draft. Both are safe; a paid invoice is not.
    if (!error) {
      const { data } = await service
        .from("invoices")
        .select("status, amount_paid")
        .like("number", "RLS-DIRECT-%")
        .order("created_at", { ascending: false })
        .limit(1)
        .single();
      expect(data?.status).toBe("draft");
      expect(Number(data?.amount_paid)).toBe(0);
    }
  });
});
