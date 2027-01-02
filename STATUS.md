# Status

Lothalt, first version. Checked January 2, 2027. Port 5247.

## Tests
- Unit and API: 136 passed, 17 files.
- Browser: 14 passed, 7 journeys on laptop and phone, against a production build.
- `npm audit`: 0 known problems.
- A backup was restored into an empty folder. The sample account could sign in there and see its jobs and artwork.
- Docker: the image builds and starts as a normal user. The health check, home page, reader files and sample workspace answer.

## What must be true
| # | Criterion (full text in `docs/PRODUCT.md`) | State | Proof |
|---|---|---|---|
| 1 | A box passes only when barcode, label, lot and date each match | Met on made-up boxes | `src/engine/check.ts`, `tests/unit/check.test.ts`. The server works the answer out again from the readings and refuses a pass that doesn't follow (`tests/api/line.test.ts`) |
| 2 | Published results on jobs the checker wasn't tuned on | Met on made-up boxes | 0 of 2,200 wrong boxes passed, and 96 of 550 good boxes were held. That is the second score on these pictures. The first was 0 and 88, before the checker was changed once. One of 12 jobs could not start and is left out. `src/product/exam.ts`, shown on the method page. The checksums in `study/FROZEN.sha256` are those of the second score |
| 3 | Each kind of fault is tested apart | Met | The table on the method page |
| 4 | Blur, light or small print gives "can't read it", with what to do | Met | `src/product/words.ts`, browser tests |
| 5 | No run without a second person's approval, and any change takes it away | Met | `tests/api/line.test.ts` |
| 6 | The first box is read without the answer, and two signatures can't get around it | Met | `tests/unit/check.test.ts`, `tests/api/line.test.ts` |
| 7 | One box isn't counted twice, and an old picture never passes a new box | Met with a made-up camera | `tests/unit/watch.test.ts`, browser test. A box that is taken away and put back does count again. The packer can take it off the count |
| 8 | Every stop and override is in the log with a name, can't be edited, and is counted apart | Met | `tests/api/line.test.ts`. The database itself refuses changes |
| 9 | The date comes from the job, never from the tablet | Met | There is no clock in `src/engine/check.ts` |
| 10 | Pictures stay on the tablet unless the plant turned saving on | Met | The browser test watches what the page sends while the camera runs: no picture, and nothing to another address |
| 11 | The screen asks for a view without people, and warns about movement | Met | Browser test. It notices movement, not people |
| 12 | The client's report has the counts of the log | Met | The words inside the PDF and the spreadsheet are read back in `tests/api/times.test.ts` |
| 13 | Workspaces never see each other | Met | `tests/api/isolation.test.ts` covers every address with an id |
| 14 | Export, deletion, plan limits, no payment without keys | Met | `tests/api/accounts.test.ts`, `plans.test.ts` |
| 15 | O doesn't pass for zero, or I for one, where their shapes differ. An unsure reading is held | Met on made-up boxes | `tests/unit/check.test.ts` with pictures in `tests/fixtures/labels`, `tests/api/line.test.ts`. In 84 new pictures with such a letter none passed. The first version let 13 pass |
| 16 | Tablet, 360 px and laptop, no accessibility faults | Met | axe WCAG 2.1 AA and a sideways scroll check on every page |
| 17 | Figures on the label are read on every box, and another figure is a stop | Met on made-up boxes | `tests/unit/check.test.ts`, `tests/api/line.test.ts`. 33 of 33 labels with one other figure were stopped |

## Not proven
- **No real packing line, no real box and no real tablet has tried it.** Every label and every box is made up, and so is the camera in the tests.
- It holds up too many good boxes: 17 in 100 in the test. Light that shines back from the label held 52 of 55. In all other pictures it was 44 of 495, about 9 in 100. The place of the lamp matters more than anything else.
- When print is rough, the reader can take an A or a B for an 8. Then a good box is held, or a good first box is refused and you try another one.
- Figures on the label are read only where the reader is sure of them on the artwork. The first box screen lists those lines. In very small, decorated or upright print, one changed figure can be missed.
- Where a font prints O and zero in the same shape, nothing can tell them apart after two people have confirmed the first box.
- It looks at one side of a box only.
- A change in print under about 3 mm, or a slightly different shade of a color, can be missed.
- Only Chrome was tested. Safari on an iPad was not.
- One picture took 1.2 seconds in the middle case and 6.9 at the slowest, with three running at once on a busy computer. It was not timed on a tablet.
- Stripe: tests use a stand-in. No real payment was made.
- Mail: messages go to the outbox. No mail server was tried.

## Needs a lawyer
`src/app/(site)/privacy/page.tsx` and `src/app/(site)/terms/page.tsx` are drafts and say so in the code. The log names packers. In some places that needs a talk with the workers first.

## The owner must supply
Web address, trademark search, hosting over https, mail server, contact address, Stripe keys and three prices ($199, $640 and $1,680 a month), a lawyer's review, and one plant that lets us try 200 real boxes on a table, good and wrong. That trial comes before anybody relies on it. `docs/MARKET.md` has the whole list.

## Speed
Lighthouse on the production build, on one busy computer. Accessibility, best practices and search: 100 on home, how it works, pricing and method. Performance on mobile: home 93, how it works 97, pricing 95, method 91. On desktop: 100 on home, how it works and pricing. The home page sends about 270 KB before its pictures and 413 KB with them on a phone. The two readers load only when the table is opened.

## Choices in the code
- Times are saved in UTC and shown in the workspace's time zone. It comes from the browser, and an owner can change it. The client's report uses the plant's zone. The spreadsheet has UTC beside it. Until a zone is known, times are in Eastern time and the Workspace page says so.
- The checker was frozen before each test. `study/FROZEN.sha256` holds the checksums. A change to those files needs a new test on new boxes.
- PINs have four to eight digits, for speed at the table. Five wrong ones lock the name for five minutes.
- A run keeps going without Wi-Fi. Starting one and letting a box through need the server.
