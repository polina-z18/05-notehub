import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { NewNote, Note } from "../src/types/note";

function sample(id: string, title: string): Note {
  return {
    id,
    title,
    content: "Test content",
    tag: "Todo",
    createdAt: "2025-01-01",
    updatedAt: "2025-01-01",
  };
}

async function setup(page: Page, initial: Note[]) {
  let notes = initial;
  const searches: string[] = [];
  let shouldFail = false;
  await page.route(/\/api\/notes(?:\/[^/?]+)?(?:\?|$)/, async (route) => {
    const req = route.request();
    const params = new URL(req.url()).searchParams;
    if (shouldFail) {
      shouldFail = false;
      await route.fulfill({ status: 503, json: { message: "Unavailable" } });
    } else if (req.method() === "POST") {
      const input = req.postDataJSON() as NewNote;
      const note = { ...sample("created", input.title), ...input };
      notes = [note, ...notes];
      await route.fulfill({ status: 201, json: note });
    } else if (req.method() === "DELETE") {
      const noteId = decodeURIComponent(
        new URL(req.url()).pathname.split("/").at(-1) ?? "",
      );
      const target = notes.find(({ id }) => id === noteId);
      if (!target) {
        await route.fulfill({
          status: 404,
          json: { message: "Note not found" },
        });
        return;
      }
      notes = notes.filter((note) => note !== target);
      await route.fulfill({ json: target });
    } else {
      const search = params.get("search") ?? "";
      searches.push(search);
      const pageNumber = Number(params.get("page") ?? 1);
      const perPage = Number(params.get("perPage") ?? 12);
      const filtered = notes.filter(({ title }) =>
        title.toLowerCase().includes(search.toLowerCase()),
      );
      await route.fulfill({
        json: {
          notes: filtered.slice(
            (pageNumber - 1) * perPage,
            pageNumber * perPage,
          ),
          totalPages: Math.ceil(filtered.length / perPage),
        },
      });
    }
  });
  return {
    searches,
    failNext: () => {
      shouldFail = true;
    },
  };
}

test("initial list, page navigation, debounced search, and empty search", async ({
  page,
}) => {
  const consoleIssues: string[] = [];
  page.on("pageerror", (error) => consoleIssues.push(error.message));
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type()))
      consoleIssues.push(message.text());
  });
  const { searches } = await setup(
    page,
    Array.from({ length: 14 }, (_, i) =>
      sample(String(i), i === 13 ? "Meeting brief" : "Example note " + (i + 1)),
    ),
  );
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Example note 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ has: page.getByRole("heading") }),
  ).toHaveCount(12);
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(
    page.getByRole("heading", { name: "Example note 13" }),
  ).toBeVisible();
  const search = page.getByRole("textbox", { name: "Search notes" });
  await search.fill("Me");
  await search.fill("Meet");
  await search.fill("Meeting");
  await expect(
    page.getByRole("heading", { name: "Meeting brief" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Pagination" }),
  ).toHaveCount(0);
  expect(searches.filter(Boolean)).toEqual(["Meeting"]);
  await search.fill("nothing matches");
  await expect(page.getByText("No matching notes.")).toBeVisible();
  await expect(page.locator("main ul")).toHaveCount(0);
  expect(consoleIssues).toEqual([]);
});

test("modal, Yup bounds, creation and deletion", async ({ page }) => {
  await setup(page, [sample("existing", "Existing note")]);
  await page.goto("/");
  const open = page.getByRole("button", { name: "Create note +" });
  let dialog = page.getByRole("dialog", { name: "Create note" });
  await open.click();
  await expect(dialog).toBeVisible();
  await expect(page.locator("body > [role=dialog]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
  await open.click();
  await dialog.click({ position: { x: 4, y: 4 } });
  await expect(dialog).toHaveCount(0);
  await open.click();
  dialog = page.getByRole("dialog", { name: "Create note" });
  await dialog
    .getByRole("button", { name: "Create note", exact: true })
    .click();
  await expect(dialog.getByText("Enter a title.")).toBeVisible();
  await dialog.getByLabel("Title").fill("xx");
  await dialog.getByLabel("Content").fill("x".repeat(501));
  await dialog
    .getByRole("button", { name: "Create note", exact: true })
    .click();
  await expect(dialog.getByText("Use at least 3 characters.")).toBeVisible();
  await expect(
    dialog.getByText("Use no more than 500 characters."),
  ).toBeVisible();
  await dialog.getByLabel("Title").fill("x".repeat(51));
  await dialog
    .getByRole("button", { name: "Create note", exact: true })
    .click();
  await expect(
    dialog.getByText("Use no more than 50 characters."),
  ).toBeVisible();
  await dialog.getByLabel("Title").fill("  New browser note  ");
  await dialog.getByLabel("Content").fill("Created in the browser.");
  await dialog.getByLabel("Tag").selectOption("Work");
  await dialog
    .getByRole("button", { name: "Create note", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "New browser note" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Delete New browser note" }).click();
  await expect(
    page.getByRole("heading", { name: "New browser note" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Existing note" }),
  ).toBeVisible();
});

test("falls back to the last valid page after deleting its only note", async ({
  page,
}) => {
  await setup(
    page,
    Array.from({ length: 13 }, (_, i) => sample(String(i), "Note " + (i + 1))),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByRole("heading", { name: "Note 13" })).toBeVisible();
  await page.getByRole("button", { name: "Delete Note 13" }).click();
  await expect(
    page.getByRole("heading", { name: "Note 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Pagination" }),
  ).toHaveCount(0);
});

test("loading failure can be retried", async ({ page }) => {
  const mock = await setup(page, [sample("1", "Recovered note")]);
  mock.failNext();
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("Could not load notes.");
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(
    page.getByRole("heading", { name: "Recovered note" }),
  ).toBeVisible();
});
