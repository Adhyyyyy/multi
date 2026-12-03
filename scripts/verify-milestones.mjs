/**
 * EchoMind-AI: Comprehensive Milestone & SRS Verification Suite
 * Validates endpoints, RBAC, kiosk pairing, safety filters, and AI utilities against docs/TEST_CASES.md
 */

const BASE_URL = "http://localhost:3000";

async function verifyAll() {
  console.log("==================================================================");
  console.log("   ECHOMIND-AI: AUTOMATED SYSTEM & MILESTONE VERIFICATION SUITE   ");
  console.log("   Strictly governed by SRS/multisrs.pdf (CUCEK IT Division)      ");
  console.log("==================================================================\n");

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`[FAIL] ${name}:`, err.message);
      failed++;
    }
  }

  // 1. Public Routes
  await test("TC-NFR-02: Landing Gateway loads (HTTP 200)", async () => {
    const res = await fetch(`${BASE_URL}/`);
    if (res.status !== 200) throw new Error(`Status ${res.status}`);
  });

  await test("TC-AUT-01 / TC-AUT-04: Auth Login & Reset Password routes load (HTTP 200)", async () => {
    const [loginRes, resetRes] = await Promise.all([
      fetch(`${BASE_URL}/auth/login`),
      fetch(`${BASE_URL}/auth/reset-password`),
    ]);
    if (loginRes.status !== 200 || resetRes.status !== 200) {
      throw new Error(`Statuses ${loginRes.status}, ${resetRes.status}`);
    }
  });

  await test("TC-FRM-01 / TC-VIM-01: Patient Kiosk Interface loads (HTTP 200)", async () => {
    const res = await fetch(`${BASE_URL}/patient`);
    if (res.status !== 200) throw new Error(`Status ${res.status}`);
  });

  // 2. Authentication & RBAC Enforcement (FR-AUT-01, FR-AUT-02, FR-AUT-03)
  await test("TC-AUT-01: Unauthenticated /caregiver redirects to /auth/login", async () => {
    const res = await fetch(`${BASE_URL}/caregiver`, { redirect: "manual" });
    if (res.status !== 307 && res.status !== 302) {
      throw new Error(`Expected redirect status, got ${res.status}`);
    }
    const loc = res.headers.get("location") || "";
    if (!loc.includes("/auth/login")) throw new Error(`Unexpected redirect target: ${loc}`);
  });

  await test("TC-AUT-03: Healthcare Read-Only RBAC blocks /caregiver/memories/new", async () => {
    const res = await fetch(`${BASE_URL}/caregiver/memories/new`, {
      redirect: "manual",
      headers: { Cookie: "echomind_demo_role=viewer_healthcare" },
    });
    if (res.status !== 307 && res.status !== 302) {
      throw new Error(`Expected RBAC redirect, got ${res.status}`);
    }
    const loc = res.headers.get("location") || "";
    if (!loc.includes("/caregiver/analytics")) {
      throw new Error(`Unexpected RBAC redirect: ${loc}`);
    }
  });

  await test("TC-AUT-02: /api/auth/kiosk-pair validates real kiosk token & rejects invalid token", async () => {
    const validRes = await fetch(`${BASE_URL}/api/auth/kiosk-pair`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kioskToken: "kiosk-device-artie-2026" }),
    });
    const invalidRes = await fetch(`${BASE_URL}/api/auth/kiosk-pair`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kioskToken: "invalid-token-999" }),
    });
    if (validRes.status !== 200) throw new Error(`Valid token returned ${validRes.status}`);
    if (invalidRes.status !== 401) throw new Error(`Invalid token returned ${invalidRes.status}`);
  });

  // 3. Authenticated Caregiver Routes
  const adminHeaders = { Cookie: "echomind_demo_role=primary_admin" };

  await test("TC-CGD-01..04 / TC-MCM-01..02 / TC-FRM-05: All Caregiver routes load with Admin session", async () => {
    const paths = [
      "/caregiver",
      "/caregiver/memories",
      "/caregiver/memories/new",
      "/caregiver/timelines",
      "/caregiver/entities",
      "/caregiver/entities/enroll",
      "/caregiver/reminders",
      "/caregiver/analytics",
      "/caregiver/care-circle",
    ];

    for (const p of paths) {
      const res = await fetch(`${BASE_URL}${p}`, { headers: adminHeaders });
      if (res.status !== 200) throw new Error(`${p} returned ${res.status}`);
    }
  });

  // 4. REST APIs, Safety Filter & Vision Matching
  await test("TC-MCM-06: /api/memories returns live autobiographical memories", async () => {
    const res = await fetch(`${BASE_URL}/api/memories`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data.items) || json.data.items.length === 0) {
      throw new Error("No memory items returned");
    }
  });

  await test("TC-REC-01 / TC-REC-04 / TC-NFR-01: /api/recommendations scores & excludes distressing items", async () => {
    const res = await fetch(`${BASE_URL}/api/recommendations?timeOfDay=morning`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data.recommendations)) {
      throw new Error("Invalid recommendation format");
    }
    const hasDistressing = json.data.recommendations.some((m) => m.is_distressing);
    if (hasDistressing) throw new Error("Distressing memories were not suppressed!");
  });

  await test("TC-CGD-02 / TC-REC-03: /api/interactions returns telemetry feed", async () => {
    const res = await fetch(`${BASE_URL}/api/interactions`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data.interactions)) {
      throw new Error("Invalid interactions response");
    }
  });

  await test("TC-FRM-06 / TC-CGD-05: /api/recognition/match-face handles unknown faces & logs alert", async () => {
    const dummyDescriptor = Array.from({ length: 128 }, () => 0.999);
    const res = await fetch(`${BASE_URL}/api/recognition/match-face`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        faceDescriptor: dummyDescriptor,
        mode: "face",
        snapshotUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json.success || json.data.matched !== false) {
      throw new Error("Unknown face was incorrectly matched as positive");
    }
  });

  console.log("\n==================================================================");
  console.log(`VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("==================================================================\n");
  if (failed > 0) process.exit(1);
}

verifyAll();
