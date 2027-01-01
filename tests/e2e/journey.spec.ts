import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import type { Browser, Page } from "@playwright/test";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, quietLink, signIn, signUp } from "./helpers";
const answers = JSON.parse(readFileSync("src/product/practice-answers.json", "utf8")) as { what: string; verdict: string }[];

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

const art = "public/practice/trail.png";
/** Draws a rectangle on the artwork, given in the artwork's own points. */
async function draw(page: Page, [x, y, w, h]: number[]) { const a = page.locator(".area"); await a.scrollIntoViewIfNeeded(); const b = (await a.boundingBox())!, k = b.width / 1200; await page.mouse.move(b.x + x * k, b.y + y * k); await page.mouse.down(); await page.mouse.move(b.x + (x + w / 2) * k, b.y + (y + h / 2) * k); await page.mouse.move(b.x + (x + w) * k, b.y + (y + h) * k); await page.mouse.up(); }
async function person(page: Page, name: string, pin: string, may = false) { await page.goto("/app/people"); await page.getByLabel("Name, as it should stand in the log").fill(name); await page.getByLabel("PIN", { exact: true }).fill(pin); if (may) await page.getByLabel("May let a stopped box through").check(); await page.getByRole("button", { name: "Add person" }).click(); await expect(page.getByText(name, { exact: true })).toBeVisible(); }
async function newJob(page: Page, lot = "L2719B") {
  await page.goto("/app/jobs/new"); await page.getByLabel("Product name").fill("Trail mix"); await page.getByLabel("Client", { exact: true }).fill("Fern Hollow Foods"); await page.getByLabel("PDF, PNG or JPEG of the label").setInputFiles(art); await page.getByRole("button", { name: "Use the whole page" }).click();
  await page.getByLabel("Number from the client's order").fill("061414100045"); await expect(page.getByText(/The artwork reads 0?061414100038/)).toBeVisible({ timeout: 40_000 }); await page.getByLabel("Number from the client's order").fill("061414100038"); await expect(page.getByText("The artwork has the same UPC-A.")).toBeVisible();
  await page.getByLabel("Exactly as printed").nth(0).fill(lot); await page.getByLabel("Exactly as printed").nth(1).fill("BB 14AUG27"); await draw(page, [644, 594, 512, 78]); await draw(page, [644, 678, 512, 78]); await expect(page.getByText("All places are marked.")).toBeVisible();
  await page.getByLabel("How the date was worked out").fill("12 months after packing"); await checkPage(page); await page.getByRole("button", { name: "Send for approval" }).click(); await page.waitForURL(/\/app\/jobs\/[0-9a-f-]{36}$/);
}
async function colleague(page: Page, browser: Browser): Promise<Page> {
  const guest = newEmail("guest"); await page.goto("/app/settings"); await page.getByLabel("Email of the person to invite").fill(guest); await page.getByRole("button", { name: "Invite", exact: true }).click(); await expect(page.getByText(guest)).toBeVisible();
  const other = await (await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `10.9.${Date.now() % 250}.${Math.floor(Math.random() * 250)}` } })).newPage(); await other.goto(linkIn(lastMail(guest))); await other.getByLabel("Your name").fill("Guest"); await other.getByLabel("Password").fill(password); await other.getByRole("button", { name: "Create account and join" }).click(); await other.waitForURL("**/app"); return other;
}
/** The camera is a drawing that the test changes: the bare table, or a box on it, with the small noise of a real camera. */
async function fakeCamera(page: Page) {
  await page.addInitScript(() => {
    const c = document.createElement("canvas"); c.width = 1600; c.height = 1200; const g = c.getContext("2d")!; let img: ImageBitmap | null = null;
    (window as never as { put: (u: string | null) => Promise<void> }).put = async (u) => { img = u ? await createImageBitmap(await (await fetch(u)).blob()) : null; };
    let k = 0; setInterval(() => { g.fillStyle = "#6d7278"; g.fillRect(0, 0, 1600, 1200); if (img) g.drawImage(img, 0, 0, 1600, 1200); k = (k + 1) % 5; g.fillStyle = `rgba(${k % 2 ? 255 : 0},${k % 2 ? 255 : 0},${k % 2 ? 255 : 0},${0.004 * (k + 1)})`; g.fillRect(0, 0, 1600, 1200); }, 70);
    navigator.mediaDevices.getUserMedia = async () => c.captureStream(15);
  });
}
const put = (page: Page, u: string | null) => page.evaluate((x) => (window as never as { put: (u: string | null) => Promise<void> }).put(x), u);
const screen = (page: Page) => page.locator(".say h1"), tally = (page: Page) => page.locator(".tally");
async function signFirst(page: Page) {
  await expect(page.getByRole("heading", { name: "Do these two match?" })).toBeVisible({ timeout: 40_000 }); await checkPage(page);
  await page.getByLabel("First person").selectOption({ label: "Dana" }); await page.getByLabel("Their PIN").nth(0).fill("1111"); await page.getByLabel("Second person").selectOption({ label: "Ines" }); await page.getByLabel("Their PIN").nth(1).fill("2222"); await page.getByRole("button", { name: "Both confirm, start the run" }).click();
}

test("from artwork to the client's report, with the camera", async ({ page, browser }, info) => {
  test.setTimeout(300_000); const errors: string[] = [], outside: string[] = [], sent: string[] = []; page.on("request", (r) => { if (/\/picture$/.test(new URL(r.url()).pathname) || (r.method() !== "GET" && (r.postDataBuffer()?.length ?? 0) > 20_000)) sent.push(r.url()); }); page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); }); page.on("request", (r) => { const u = new URL(r.url()); if (u.protocol.startsWith("http") && u.host !== new URL(info.project.use.baseURL!).host) outside.push(r.url()); });
  await fakeCamera(page); await signUp(page); await expect(page.getByRole("heading", { name: "Before the first box" })).toBeVisible(); await checkPage(page);
  await page.goto("/app/people"); await page.getByLabel("Name of the table").fill("Table 1"); await page.getByRole("button", { name: "Add table" }).click(); await expect(page.getByText("1 of 2 in your plan.")).toBeVisible();
  await person(page, "Dana", "1111"); await person(page, "Ines", "2222", true); await newJob(page); const job = page.url(); sent.length = 0;
  // The person who made the job can't approve it.
  await expect(page.getByText("You set this up, so somebody else has to approve it.")).toBeVisible(); await expect(page.getByRole("button", { name: "Approve this job" })).toHaveCount(0);
  const other = await colleague(page, browser); await other.goto(job); await checkPage(other); await other.getByRole("button", { name: "Approve this job" }).click(); await expect(other.getByRole("link", { name: "Run this job" })).toBeVisible(); await other.context().close();
  await page.goto(job); await page.getByRole("link", { name: "Run this job" }).click(); await page.getByLabel("Who packs").selectOption({ label: "Dana" }); await page.getByLabel(/No people are in view/).check(); await page.getByRole("button", { name: "Start the camera" }).click();
  await page.getByRole("button", { name: "The table is empty" }).click({ timeout: 60_000 });
  // A first box with another lot is refused. Nobody is asked to sign.
  await put(page, "/practice/03.jpg"); await page.waitForTimeout(500); await page.getByRole("button", { name: "Look at this box" }).click(); await expect(page.getByRole("heading", { name: "This box isn't right for the job" })).toBeVisible({ timeout: 40_000 }); await expect(page.getByRole("button", { name: /Both confirm/ })).toHaveCount(0); await checkPage(page);
  await put(page, "/practice/first.jpg"); await page.waitForTimeout(500); await page.getByRole("button", { name: "Look again" }).click(); await signFirst(page);
  await expect(screen(page)).toHaveText("Pass", { timeout: 40_000 }); await expect(tally(page)).toContainText("1 passed"); await checkPage(page);
  // The same box lies there. It isn't counted again.
  await page.waitForTimeout(4000); await expect(tally(page)).toContainText("1 passed");
  await put(page, null); await expect(screen(page)).toHaveText("Ready", { timeout: 15_000 });
  await put(page, "/practice/03.jpg"); await expect(screen(page)).toHaveText("Stop", { timeout: 40_000 }); await expect(page.getByText("L2719B").last()).toBeVisible(); await checkPage(page);
  await page.getByRole("button", { name: "Set the box aside" }).click(); await expect(screen(page)).toHaveText("Take the box away"); await put(page, null); await expect(screen(page)).toHaveText("Ready", { timeout: 15_000 });
  await put(page, "/practice/10.jpg"); await expect(page.locator(".say.look, .say.stop")).toBeVisible({ timeout: 40_000 }); await page.getByRole("button", { name: "Let it through" }).click(); await checkPage(page); await page.getByLabel("Who lets it through").selectOption({ label: "Ines" }); await page.getByLabel("PIN", { exact: true }).fill("9999"); await page.getByLabel("Reason").fill("Read by eye, it is right"); await page.getByRole("button", { name: "Let it through" }).click(); await expect(page.locator(".station-error")).toContainText("PIN");
  await page.getByLabel("PIN", { exact: true }).fill("2222"); await page.getByRole("button", { name: "Let it through" }).click(); await expect(tally(page)).toContainText("1 let through by a person"); await expect(tally(page)).toContainText("1 passed");
  // The connection drops. Checking goes on, and the line is sent later.
  await put(page, null); await expect(screen(page)).toHaveText("Ready", { timeout: 15_000 }); await page.waitForTimeout(500); await put(page, "/practice/02.jpg"); await page.waitForTimeout(100); await page.unroute("**/*").catch(() => {}); await page.route("**/api/**", (r) => r.abort()); await expect(screen(page)).toHaveText("Pass", { timeout: 40_000 }); await expect(page.locator(".net")).toContainText("No connection"); await expect(tally(page)).toContainText("2 passed");
  await page.unroute("**/api/**"); await expect(page.locator(".net")).toHaveText("All saved", { timeout: 25_000 }); await page.getByRole("button", { name: "End the run" }).click(); await expect(page.getByRole("heading", { name: "The run is over" })).toBeVisible();
  await page.getByRole("link", { name: "See the job and its report" }).click(); await expect(page.locator(".counts .lead dd")).toHaveText("2"); await expect(page.getByText("Read by eye, it is right")).toBeVisible(); await checkPage(page);
  const pdf = page.waitForEvent("download"); await page.getByRole("link", { name: "Download the PDF" }).click(); expect((await pdf).suggestedFilename()).toMatch(/\.pdf$/); const sheet = page.waitForEvent("download"); await page.getByRole("link", { name: "Spreadsheet with every box" }).click(); expect((await sheet).suggestedFilename()).toMatch(/\.xlsx$/);
  await page.getByRole("button", { name: "Make a link" }).click(); const url = await page.locator("code").first().innerText(), client = await (await browser.newContext()).newPage(); await quietLink(client.request, url); const res = await client.goto(url); expect(res!.headers()["x-robots-tag"]).toContain("noindex"); await expect(client.getByRole("heading", { name: "Trail mix" })).toBeVisible(); await checkPage(client);
  await page.getByRole("button", { name: "Switch off" }).click(); await expect(page.getByRole("button", { name: "Make a link" })).toBeVisible(); expect((await client.goto(url))!.status()).toBe(404); await client.context().close();
  await page.goto("/app/log?show=held"); await expect(page.locator("tbody tr")).toHaveCount(2); await checkPage(page);
  // The plant chooses its time zone. Its log and its client's page both go by it, whatever clock the client has.
  await page.goto("/app/settings"); const zone = page.getByRole("combobox", { name: "Time zone" }); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)); await zone.selectOption("Pacific/Honolulu"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.", { exact: true })).toBeVisible(); await page.goto("/app/log"); await expect(page.getByText("Times are in Hawaii time.")).toBeVisible();
  await page.goto(job); await page.getByRole("button", { name: "Make a link" }).click(); const far = await (await browser.newContext({ timezoneId: "Asia/Tokyo" })).newPage(); await far.goto(await page.locator("code").first().innerText()); await expect(far.getByText("Times are in Hawaii time.")).toBeVisible(); await far.context().close(); await page.goto("/app/log");
  // Pictures stay on the tablet, because nobody chose to save them.
  await expect(page.getByRole("link", { name: "Picture" })).toHaveCount(0);
  expect(outside).toEqual([]); expect(sent).toEqual([]); expect(errors.filter((e) => !/ERR_FAILED|status of 40[034]/.test(e))).toEqual([]);
});

test("the sample: every practice box gets the stored answer", async ({ page }) => {
  test.setTimeout(400_000); await page.goto("/"); await page.getByRole("button", { name: "Try it with practice boxes" }).first().click(); await page.waitForURL("**/table"); await checkPage(page);
  await page.getByLabel("Who packs").selectOption({ label: "Dana" }); await page.getByLabel(/No people are in view/).check(); await page.getByRole("button", { name: "Use practice boxes" }).click(); await page.getByRole("button", { name: "Look at this box" }).click({ timeout: 60_000 }); await expect(page.getByText("Sample PINs")).toBeVisible({ timeout: 40_000 }); await signFirst(page);
  const title = { pass: "Pass", stop: "Stop", look: "Can't read it" };
  for (const [i, a] of answers.entries()) { await expect(page.getByText(`Practice box ${i + 1} of 14`)).toBeVisible(); await expect(screen(page), a.what).toHaveText(title[a.verdict as "pass"], { timeout: 40_000 }); if (i === 2) { await page.reload(); await page.getByRole("button", { name: "Go on with this run" }).click(); await expect(screen(page)).toHaveText("Stop", { timeout: 60_000 }); } await page.getByRole("button", { name: a.verdict === "pass" ? "Next box" : "Set the box aside" }).click(); }
  await expect(page.getByRole("heading", { name: "The run is over" })).toBeVisible({ timeout: 20_000 });
  for (const path of ["/app", "/app/jobs", "/app/log", "/app/people", "/app/settings", "/app/history"]) { await page.goto(path); await checkPage(page); }
});

test("artwork as a PDF, forgotten password, export and delete", async ({ page }) => {
  test.setTimeout(120_000); const email = await signUp(page), pdf = await PDFDocument.create(), p = pdf.addPage([600, 400]); p.drawImage(await pdf.embedPng(readFileSync(art)), { x: 0, y: 0, width: 600, height: 400 });
  await page.goto("/app/jobs/new"); await page.getByLabel("PDF, PNG or JPEG of the label").setInputFiles({ name: "label.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf.save()) }); await page.getByRole("button", { name: "Use the whole page" }).click(); await page.getByLabel("Number from the client's order").fill("061414100038"); await expect(page.getByText("The artwork has the same UPC-A.")).toBeVisible({ timeout: 40_000 });
  await page.goto("/app"); await openMenu(page); await page.getByRole("button", { name: "Sign out" }).click(); await page.waitForURL("**/"); await page.goto("/forgot"); await page.getByLabel("Email").fill(email); await page.getByRole("button", { name: "Send me a link" }).click(); await expect(page.getByText("a link is on its way")).toBeVisible(); await page.goto(linkIn(lastMail(email))); await page.getByLabel("New password").fill("a brand new password"); await page.getByRole("button", { name: "Save new password" }).click(); await page.waitForURL("**/sign-in?reset=1"); await signIn(page, email, "a brand new password");
  await page.goto("/app/settings"); const zip = page.waitForEvent("download"); await page.getByRole("link", { name: "Download everything" }).click(); expect((await zip).suggestedFilename()).toMatch(/\.zip$/); await page.getByRole("button", { name: "Delete workspace" }).click(); await page.getByRole("button", { name: "Yes, delete workspace" }).click(); await page.waitForURL("**/welcome");
});

test("the home page shows the checker's own answers", async ({ page }) => {
  await page.goto("/"); await expect(page.getByRole("button", { name: "Try it with practice boxes" }).first()).toBeInViewport(); await page.getByRole("radio", { name: "Right label, wrong barcode" }).check({ force: true }); await expect(page.locator(".answer strong")).toHaveText("Stop"); await page.getByRole("radio", { name: "Light on the label" }).check({ force: true }); await expect(page.locator(".answer strong")).not.toHaveText("Pass"); await checkPage(page);
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.locator("header").getByRole("link", { name: "Pricing" });
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden();
  expect((await page.getByRole("banner").boundingBox())!.height).toBeLessThan(80);
  await button.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused();
  await button.click(); await link.click();
  await page.waitForURL("**/pricing"); await page.goto("/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Message").fill("Hello there");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your message is saved")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  for (const path of ["/", "/how-it-works", "/method", "/pricing", "/help", "/privacy", "/terms", "/contact", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(path); await checkPage(page); }
  await signUp(page);
  for (const path of ["/app", "/table", "/app/jobs", "/app/jobs/new", "/app/people", "/app/log", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});
