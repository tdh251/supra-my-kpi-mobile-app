const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:8087");
  await page.getByTestId("kpi-value").waitFor();
  const readKpi = async () => {
    await page.waitForTimeout(550);
    const el = page.getByTestId("kpi-value");
    return await el.evaluate((e) =>
      e instanceof HTMLInputElement ? e.value : e.textContent,
    );
  };
  const goTab = async (name) => {
    await page.getByRole("tab", { name, exact: true }).click();
    const route =
      name === "KPI" ? "/" : name === "Cài đặt" ? "/settings" : "/attendance";
    await page.waitForURL(`http://127.0.0.1:8087${route}`);
    // Capture settled screens, rather than the middle of the 200ms tab fade.
    await page.waitForTimeout(260);
    if (name === "KPI") {
      await page.getByTestId("kpi-value").waitFor();
      await page.getByText("My KPI", { exact: true }).scrollIntoViewIfNeeded();
    }
  };
  const add = async (category, value, pcb) => {
    await page
      .getByRole("button", { name: `Thêm ${category}`, exact: true })
      .click();
    if (pcb)
      await page
        .getByRole("textbox", { name: "PCB", exact: true })
        .fill(String(pcb));
    await page
      .getByRole("textbox", {
        name: category === "Mix Lẻ" ? "Số lượng (Units)" : "Số thùng",
        exact: true,
      })
      .fill(String(value));
    await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  };
  await add("Chẵn", 792);
  assert.equal(await readKpi(), "100,00%");
  const hours = page.getByRole("textbox", {
    name: "Số giờ dự tính",
    exact: true,
  });
  await hours.fill("4");
  assert.equal(await readKpi(), "200,00%");
  await hours.fill("");
  assert.equal(await readKpi(), "—");
  await hours.fill("8");
  await hours.blur();
  await goTab("Cài đặt");
  await goTab("KPI");
  assert.equal(await readKpi(), "100,00%");
  await add("Mix Lẻ", 2000);
  await add("Mix Chẵn", 10, 12);
  await add("Mix Chẵn", 5, 24);
  await add("Mix Chẵn", 10, 6);
  await page
    .getByRole("button", { name: "Chi tiết Mix Lẻ", exact: true })
    .click();
  await page.getByText("1.700 Units", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Đóng", exact: true }).last().click();
  await page
    .getByRole("button", { name: "Chi tiết Chẵn", exact: true })
    .click();
  await page.getByRole("button", { name: "Sửa lần nhập 1" }).click();
  await page.getByRole("textbox", { name: "Số thùng", exact: true }).fill("99");
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await page.getByRole("button", { name: "Xóa lần nhập 1" }).click();
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await page
    .getByText("Chưa có sản lượng. Thêm lần nhập đầu tiên.", { exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Đóng", exact: true }).last().click();
  await goTab("Cài đặt");
  await page
    .getByRole("textbox", { name: "Định mức Chẵn", exact: true })
    .fill("100,5");
  await page.getByRole("button", { name: "Lưu định mức", exact: true }).click();
  await page.getByRole("button", { name: /^Mục tiêu KPI ·/ }).click();
  await page.getByRole("button", { name: "Lưu mốc", exact: true }).click();
  await page.getByRole("alert").waitFor();
  const target = page.getByRole("textbox", {
    name: "Mốc KPI (%)",
    exact: true,
  });
  await target.fill("160");
  await page.getByRole("button", { name: "Lưu mốc", exact: true }).click();
  await page.getByRole("dialog").getByText("160%", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Sửa mốc 150", exact: true }).click();
  await page.getByRole("button", { name: "Xóa mốc 80", exact: true }).click();
  await target.fill("155");
  await page.getByRole("button", { name: "Lưu mốc", exact: true }).click();
  await page.getByRole("dialog").getByText("155%", { exact: true }).waitFor();
  assert.equal(
    await page.getByRole("dialog").getByText("150%", { exact: true }).count(),
    0,
  );
  await page.getByRole("button", { name: "Xóa mốc 160", exact: true }).click();
  await page.getByRole("button", { name: "Đóng", exact: true }).last().click();
  await page.getByRole("button", { name: "Tối", exact: true }).click();
  await goTab("KPI");
  fs.mkdirSync("artifacts/screenshots", { recursive: true });
  await page.screenshot({ path: "artifacts/screenshots/kpi-dark.png" });
  await page.reload();
  await page.getByTestId("kpi-value").waitFor();
  assert.notEqual(await readKpi(), "0,00%");
  await goTab("Cài đặt");
  assert.equal(
    await page
      .getByRole("textbox", { name: "Định mức Chẵn", exact: true })
      .inputValue(),
    "100,5",
  );
  await page.getByRole("button", { name: "Sáng", exact: true }).click();
  await goTab("Chấm công");
  await page.getByRole("button", { name: "Mở cài đặt kết nối" }).waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Check-in", exact: true })
      .getAttribute("aria-disabled"),
    "true",
  );
  await page.screenshot({
    path: "artifacts/screenshots/attendance-disconnected.png",
  });
  for (const width of [320, 360, 430]) {
    await page.setViewportSize({ width, height: 740 });
    await goTab("KPI");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    assert.equal(overflow, false, `Horizontal overflow at ${width}`);
    await page.screenshot({ path: `artifacts/screenshots/kpi-${width}.png` });
  }
  await page.context().setOffline(true);
  await page.getByRole("button", { name: "Thêm Chẵn", exact: true }).click();
  await page.setViewportSize({ width: 360, height: 380 });
  await page.getByRole("textbox", { name: "Số thùng", exact: true }).fill("10");
  const confirm = page.getByRole("button", { name: "Xác nhận", exact: true });
  await confirm.scrollIntoViewIfNeeded();
  const bounds = await confirm.boundingBox();
  assert(
    bounds && bounds.y >= 0 && bounds.y + bounds.height <= 380,
    "Confirm must be reachable at keyboard-sized viewport",
  );
  await page.screenshot({ path: "artifacts/screenshots/entry-compact.png" });
  await confirm.click();
  assert.notEqual(await readKpi(), "0,00%");
  assert.deepEqual(errors, []);
  console.log(
    "PASS: CRUD, khấu trừ 1700, giữ dữ liệu qua tab, khởi động mới khôi phục KPI, lưu định mức, theme, chưa kết nối, màn hình 320/360/430px; no JS errors.",
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
