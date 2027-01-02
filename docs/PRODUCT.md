# Lothalt

## The buyer
The quality manager or plant manager of a contract packer: a plant that packs other companies' goods by hand and changes job several times a day. The users are the line lead who sets a job up and the packer at the table.

## The promise
Every box that leaves the table carries this job's label and this job's codes, or it was stopped and somebody's name is on the decision.

## The problem
On a hand-pack table the label, the lot code and the date are checked by eye, or by pulling a box now and then and writing on a form. A wrong roll of labels, or a coder still set to yesterday, can run until the next look. Camera systems made for fast lines are set up again for each product, which doesn't suit a table that changes job daily.

## The journey
1. The line lead makes a job: client, product, the approved artwork, the barcode number, the lot code and the date as they must be printed, and the client's date rule in words.
2. They mark on the artwork where the lot code and the date go.
3. A second person compares the job with the client's order and approves it. The person who made the job can't approve it.
4. The packer clears the table, so the checker knows the bare view. The first box is read by a reader that isn't told what the job says. If it differs from the job it is refused, whoever would sign. If it agrees, two people sign with their PIN, and it becomes the pattern for the printed characters of this lot.
5. The packer puts each box under the tablet. The screen says pass, stop, or can't read it, with words, a shape and a colour, large enough to see from arm's length.
6. The bare table has to be in view before the next box counts.
7. On a stop, the packer sets the box aside, looks again, or fetches somebody who may let it through with a PIN and a reason.
8. A new lot or date means a new version, a new approval and a new first box.
9. The quality manager opens the log, and sends the client a report as a PDF, a spreadsheet or a link.

## What must be true
| # | Criterion |
|---|---|
| 1 | A box passes only when the barcode, the label, the lot code and the date were each read and each match the job. A check that fails to run is never a pass |
| 2 | On made-up jobs the checker was not tuned on, we publish how many wrong boxes passed, first and by type of fault, then good boxes held for each 100, by picture condition, next to checking the barcode only |
| 3 | One wrong character, a wrong date, a wrong barcode on the right label, an old label version, a missing label, a missing code and a wrong product are each tested apart |
| 4 | Blur, light on the print, a hidden code or a code too small gives "can't read it", with what to do about it |
| 5 | A job can't run until a second person has approved it. Any change to the job takes the approval away |
| 6 | The first box is read without the answer. If it differs from the job, two signatures can't start the run |
| 7 | One box isn't counted twice, and an old picture never passes a new box |
| 8 | Every stop, "can't read it" and override is in the log with the time, the job version, the reason and a name, and can't be edited. Boxes a person let through are counted apart, everywhere |
| 9 | The date rule comes from the job. The tablet's date is never used |
| 10 | Pictures of boxes stay on the tablet unless the workspace turned saving on. A browser test watches every request |
| 11 | The screen asks for a view without people and warns when something keeps moving in it |
| 12 | The client report carries the same counts as the log. The text inside the PDF is tested |
| 13 | Members run jobs, owners see all, and workspaces never see each other |
| 14 | Everything can be exported and deleted. Plan limits hold, and nobody can pay until keys are set |
| 15 | The letter O doesn't pass for a zero, or the letter I for a one, where their shapes differ in print: on the first box two people are asked to look at them, and after that each has to have the same shape. A box whose reading isn't certain in every letter and digit that is checked is held |
| 16 | The whole journey works on a tablet, at 360 px and on a laptop, with no accessibility faults |
| 17 | Lines with figures on the label, such as the net weight, are read on every box. Another figure is a stop. The first box screen lists the lines that are read |

## The picture the checker is made for
One view shows the barcode, the label and all printed codes. The label fills at least half the width of the picture. Tilt up to 20 degrees, turned up to 15 degrees. Printed characters at least 20 points high in a 1600 by 1200 picture. Dark print on a light ground, A to Z, 0 to 9 and - / . : in up to 32 characters. The code may sit up to a third of a character's height from its place. A changed label is found when at least one character of 20 points changed.

## What is out
- Allergens, contents, weight and seals. A pass is about the label and its codes, and never says that a product is safe.
- Stopping a conveyor. The stop is a full screen and a sound.
- Grading how well a barcode is printed.
- More than one side of a box in this version.
- Handwriting, light print on a dark ground, and letters other than A to Z in the printed codes.
