const { chromium, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const samples = async (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const values = [];
        const start = performance.now();
        const tick = () => {
          const input = document.querySelector('[data-testid="kpi-value"]');
          values.push(input?.value ?? input?.textContent);
          if (performance.now() - start < 650) requestAnimationFrame(tick);
          else resolve(values);
        };
        tick();
      }),
  );
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:8087");
  await page.getByTestId("kpi-value").waitFor();
  const tab = async (name) => {
    await page.getByRole("tab", { name, exact: true }).click();
    await page.waitForURL(
      "http://127.0.0.1:8087" +
        (name === "KPI"
          ? "/"
          : name === "Cài đặt"
            ? "/settings"
            : "/attendance"),
    );
  };
  await page.getByRole("button", { name: "Thêm Chẵn", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Số thùng", exact: true })
    .fill("1980");
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  const rising = await samples(page);
  await expect(page.getByTestId("kpi-value")).toHaveValue("250,00%");
  assert(
    new Set(rising).size > 1,
    "Full motion must expose intermediate counter values",
  );
  await page
    .getByRole("textbox", { name: "Số giờ dự tính", exact: true })
    .fill("16");
  const falling = await samples(page);
  await expect(page.getByTestId("kpi-value")).toHaveValue("125,00%");
  assert(new Set(falling).size > 1);
  await page
    .getByRole("textbox", { name: "Số giờ dự tính", exact: true })
    .blur();
  for (const name of ["Chấm công", "Cài đặt", "KPI"]) await tab(name);
  await expect(page.getByTestId("kpi-value")).toHaveValue("125,00%");
  await page.reload();
  await page.getByTestId("kpi-value").waitFor();
  assert.equal(
    await page.getByTestId("kpi-value").inputValue(),
    "125,00%",
    "Hydration must not replay from zero",
  );
  const snapshot = await page.evaluate(() =>
    localStorage.getItem("my-kpi-daily-v1"),
  );
  await tab("Cài đặt");
  await page
    .getByRole("button", { name: "Giảm chuyển động", exact: true })
    .click();
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("my-kpi-settings-v1") || "{}").motion ===
      "reduced",
  );
  assert.equal(
    await page.evaluate(() => localStorage.getItem("my-kpi-daily-v1")),
    snapshot,
  );
  await tab("KPI");
  await page
    .getByRole("textbox", { name: "Số giờ dự tính", exact: true })
    .fill("8");
  await expect(page.getByTestId("kpi-value")).toHaveValue("250,00%", {
    timeout: 300,
  });
  await page
    .getByRole("textbox", { name: "Số giờ dự tính", exact: true })
    .blur();
  await tab("Cài đặt");
  await page.getByRole("button", { name: "Đầy đủ", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await tab("KPI");
  await page
    .getByRole("textbox", { name: "Số giờ dự tính", exact: true })
    .fill("16");
  await expect(page.getByTestId("kpi-value")).toHaveValue("125,00%", {
    timeout: 300,
  });
  await page
    .getByRole("textbox", { name: "Số giờ dự tính", exact: true })
    .blur();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // All attendance traffic is fulfilled locally; no test data reaches Google Sheets.
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const field = (n) => parts.find((p) => p.type === n).value;
  const date = `${field("year")}-${field("month")}-${field("day")}`;
  let record = null;
  let acknowledgedIn = false,
    acknowledgedOut = false;
  let writes = 0;
  await page.route(
    "https://script.google.com/macros/s/motion-test/exec",
    async (route) => {
      const { action } = JSON.parse(route.request().postData());
      let data;
      if (action === "checkIn" || action === "checkOut") {
        await new Promise((r) => setTimeout(r, 250));
        writes++;
        record = {
          date,
          checkIn: `${date}T07:00:00+07:00`,
          checkOut: action === "checkOut" ? `${date}T16:30:00+07:00` : null,
          breakMinutes: 60,
          workingHours: action === "checkOut" ? 8.5 : null,
          status: "Đi làm",
          updatedAt: new Date().toISOString(),
        };
        if (action === "checkIn") acknowledgedIn = true;
        else acknowledgedOut = true;
        data = record;
      } else if (action === "ping") data = { version: "1.0" };
      else if (action === "getTodayAttendance")
        data = {
          today: record,
          active: record && !record.checkOut ? record : null,
        };
      else data = record ? [record] : [];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data }),
      });
    },
  );
  await tab("Cài đặt");
  await page
    .getByRole("textbox", { name: "Apps Script Web App URL", exact: true })
    .fill("https://script.google.com/macros/s/motion-test/exec");
  await page
    .getByRole("textbox", { name: "API Token", exact: true })
    .fill("mock-only-token-never-sent-to-server-123456");
  await page.getByRole("button", { name: "Lưu kết nối", exact: true }).click();
  await tab("Chấm công");
  await expect(
    page.getByRole("button", { name: "Check-in", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Check-in", exact: true }).click();
  assert.equal(acknowledgedIn, false);
  assert.equal(
    await page
      .getByText("Đã check-in trên Google Sheets.", { exact: true })
      .count(),
    0,
  );
  await page
    .getByText("Đã check-in trên Google Sheets.", { exact: true })
    .waitFor();
  assert(acknowledgedIn);
  await page.getByRole("button", { name: "Check-out", exact: true }).click();
  assert.equal(acknowledgedOut, false);
  await page
    .getByText("Đã check-out trên Google Sheets.", { exact: true })
    .waitFor();
  assert(acknowledgedOut);
  assert.equal(writes, 2);
  await page.getByText("8,50 giờ", { exact: true }).waitFor();
  fs.mkdirSync("artifacts/screenshots", { recursive: true });
  await page.screenshot({
    path: "artifacts/screenshots/motion-attendance.png",
  });
  await context.setOffline(true);
  await page.unroute("https://script.google.com/macros/s/motion-test/exec");
  await page
    .getByRole("button", { name: "Tải lại chấm công", exact: true })
    .click();
  await page.getByRole("alert").waitFor();
  assert.equal(writes, 2);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: interpolated increase/decrease/>100, tab continuity, restore without replay, reduce motion + OS override, unchanged production storage, mock check-in/out acknowledged before success, offline; no page errors.",
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
