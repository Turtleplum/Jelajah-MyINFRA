# Jelajah MyINFRA: central leaderboard setup (Google Form + Google Sheet)

The game sends each finished score to a **Google Form**. The responses land in a **Google Sheet**, and a "Papan" tab in that Sheet works out the top 10. The game reads it back as a published CSV.

You need about 15 minutes and a Google account that will own the data, ideally a shared team account and not someone's personal one.

---

## 1. Create the Google Form

1. Go to <https://forms.google.com>, create a blank form and name it **Jelajah MyINFRA – Markah**.
2. Add **5 questions, all "Short answer", in exactly this order**:

   | # | Question title | Example answer |
   |---|----------------|----------------|
   | 1 | Nama    | Siti |
   | 2 | Markah  | 1950 |
   | 3 | Betul   | 8 |
   | 4 | Peranti | telefon / laptop |
   | 5 | Acara   | Roadshow MyINFRA 2026 |
   | 6 | Emel    | siti@contoh.com (optional, never shown on the leaderboard) |
   | 7 | Pernah dengar MyINFRA | Ya / Tidak |
   | 8 | Dari mana | Rakan sekerja (optional) |
   | 9 | Jabatan | JKR Daerah Seremban (optional) |

   Leave them all **not required**. Add **Emel** as a normal question. Do **not** switch on "Collect email addresses" in Settings, because that forces visitors to sign in to Google.
3. Open **Settings → Responses** and set:
   - **Collect email addresses:** *Do not collect*
   - **Limit to 1 response:** **OFF**
   - If you use Google Workspace, set **Restrict to users in [your organisation]** to **OFF**. If it stays on, phone scores are silently lost.
4. Under **Settings → Presentation**, you can change the confirmation message. Players never see the form itself.

## 2. Get the form's link with field IDs

1. In the form editor, open the **⋮ menu → Get pre-filled link**.
2. Type these exact placeholder answers: Nama `NAMA`, Markah `111`, Betul `2`, Peranti `PERANTI`, Acara `ACARA`.
3. Click **Get link → Copy link**. It looks like
   `https://docs.google.com/forms/d/e/1FAIpQL…/viewform?usp=pp_url&entry.123…=NAMA&entry.456…=111&…`
4. **Send this link to Claude**, or fill it in yourself in step 6.

## 3. Link the responses to a Google Sheet

1. In the form, open the **Responses** tab and click **Link to Sheets → Create a new spreadsheet**.
2. Open the spreadsheet. The responses tab is called **Form Responses 1** (in Malay: **Respons Borang 1**). Its columns are:
   `A Timestamp · B Nama · C Markah · D Betul · E Peranti · F Acara · G Emel`

   The Papan formula below only reads columns A–F, so emails never reach the published leaderboard.

## 4. Add the "Papan" (leaderboard) tab

1. Add a new tab with **+** at the bottom and rename it to **Papan**.
2. Type these into the cells:

   | Cell | Content |
   |------|---------|
   | **G1** | `Acara` |
   | **G2** | `Roadshow MyINFRA 2026` ← the current event's name |
   | **E1** | `Jumlah` |
   | **E2** | `=COUNTIF('Form Responses 1'!F:F, G2)` |
   | **A1** | the formula below |

   ```
   =QUERY('Form Responses 1'!A:F, "select B, C, D, A where B is not null and D <= 10 and C >= D*100 and C <= D*300 and F = '"&G2&"' order by C desc, A asc limit 10", 1)
   ```

   | **I1** | `Nama` |
   | **I2** | `=IFERROR(UNIQUE(FILTER(LOWER(TRIM('Form Responses 1'!B2:B)), 'Form Responses 1'!F2:F=G2, 'Form Responses 1'!B2:B<>"")), "")` |

   Column I lists every name that has played the current event. The game uses it so **each name can only play once**, across all phones and the booth laptop. It's published with the Papan tab, so these names (not emails) are publicly readable, the same way the leaderboard names are.

   If the responses tab has a different name, for example `Respons Borang 1`, change it in all the formulas.

   The `C >= D*100 and C <= D*300` part **hides impossible scores** automatically. Each correct answer is worth 100–300 points.

## 5. Publish only the "Papan" tab as CSV

1. In the Sheet, open **File → Share → Publish to web**.
2. In the first dropdown, choose **Papan**, not "Entire document". In the second, choose **Comma-separated values (.csv)**.
3. Under **Published content & settings**, make sure **Automatically republish when changes are made** is ticked.
4. Click **Publish** and copy the link. It ends with `output=csv`.
5. **Send this link to Claude**, or fill it in yourself in step 6.

> Only the top 10 names and scores become public this way. The full responses tab stays private.

## 6. Connect the game (Claude can do this)

Near the top of the script in `index.html`, fill in the `GOOGLE` block:

```js
const GOOGLE = {
  formUrl: "https://docs.google.com/forms/d/e/1FAIpQL…/formResponse",  // the step 2 link, with "viewform?…" replaced by "formResponse"
  fields: { name: "entry.123…", score: "entry.456…", correct: "entry.789…", device: "entry.…", event: "entry.…" },
  boardCsv: "https://docs.google.com/spreadsheets/d/e/2PACX…/pub?gid=…&single=true&output=csv",
  event: "Roadshow MyINFRA 2026"
};
```

Each `entry.…` number comes from the step 2 link: the one before `=NAMA` is `name`, the one before `=111` is `score`, and so on.

## 7. Put the game online

Copy **`index.html` and the `assets` folder**, keeping the same structure, to any web host that serves static files over **HTTPS**:
- **KKR server:** any folder, e.g. `https://…kkr.gov.my/jelajah-myinfra/`. No PHP or database is needed.
- **Free alternatives:** GitHub Pages or Netlify (drag and drop the folder).

When you open that address on the booth laptop, the start screen shows a **QR code** that points to the same page. Visitors scan it and play on their own phones.

**Test before the event:**
1. Play one round on a phone. The row should appear in **Form Responses 1** within seconds.
2. Within about 5 minutes, the score appears on the leaderboard on other devices. Google republishes the CSV on its own schedule. A player's own score shows on their own screen straight away.

## Day-to-day management (all in Google Sheets)

| Task | What to do |
|------|------------|
| Remove a rude or fake name | Delete that row in **Form Responses 1**. It disappears from the board within about 5 minutes. |
| New roadshow, new board | Change **Papan!G2** to the new event name. Old scores stay in the Sheet. Also update `event` in `index.html` so the brief moment before the Sheet loads uses the right name. |
| Export results | **File → Download → Microsoft Excel / CSV**. |
| See everyone, not just the top 10 | Look at **Form Responses 1**, or filter by the *Acara* column. |

## Good to know

- **Always open the game from its web address**, even on the booth laptop, not by double-clicking `index.html`. Browsers block a local file from reading the Google Sheet. Scores opened that way still reach the form, but the screen only shows a leaderboard for that device and no QR code.
- **No internet at the venue?** The game keeps working. It shows a leaderboard for that device and **queues** the scores, which are sent automatically the next time it's online.
- **Cheating:** the form address is visible in the page's code, so a determined person could submit a fake score. The formula hides impossible scores, and you can delete the rest.
- **Privacy:** the name box tells players their name will be shown on the leaderboard and suggests a nickname. Only name, score, number of correct answers, device type and event are stored.

---

## Pertarungan MyINFRA (battle.html): RPG leaderboard

`battle.html` sends to the same Google Form, with the event recorded as **"<event> · RPG"**, so RPG scores never mix with quiz scores. To show a shared RPG top 10:

1. In the Sheet, add a new tab named **Papan RPG**.
2. Type these into the cells:

   | Cell | Content |
   |------|---------|
   | **G1** | `Acara` |
   | **G2** | `=Papan!G2&" · RPG"` ← follows the quiz event name automatically |
   | **E1** | `Jumlah` |
   | **E2** | `=COUNTIF('Form Responses 1'!F:F, G2)` |
   | **A1** | the formula below |

   ```
   =QUERY('Form Responses 1'!A:F, "select B, C, D, A where B is not null and C >= D*100 and C <= D*300 and F = '"&G2&"' order by C desc, A asc limit 10", 1)
   ```
   Use your responses tab's real name in both formulas, as in the Papan tab.

3. **File → Share → Publish to web**, choose **Papan RPG** and **Comma-separated values (.csv)**, then Publish and copy the link.
4. Paste that link into `boardCsv` in the `GOOGLE` block of `battle.html` (or send it to Claude).
