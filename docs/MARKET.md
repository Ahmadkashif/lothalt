# Market

Looked up on 2026-12-31. "Search summary" means we saw it in search results and did not open the page. "Our estimate" means we reasoned it out and nobody has tested it.

## Who buys
The quality manager or plant manager of a contract packer. The plant packs by hand, changes job several times a day, and ships under the names of its clients. When a wrong label goes out, the client finds it.

**What we don't know.** How many hand-pack tables there are, how often a wrong label or code gets past them, and what one costs. We found no figure we trust. That is the first thing to ask.

## What they use now
| Product | Price seen | What it does |
|---|---|---|
| Looking, and a paper form | Free | A person checks the first box and pulls one now and then. **The real rival** |
| Consus Label Verification, an iOS app | None seen | Checks labels with a phone or tablet. **The nearest product.** We know it from search results only: we did not open its page or try it, so we can't say what it lacks |
| [thingtrax Label Verification Agent](https://thingtrax.com/label-agent/) | Not public | Video cameras that inspect every product |
| Cognex and Keyence | A smart camera under $1,000 sees only that a label is there. Reading lot and date codes with a link to the line costs many times that ([JM Automated](https://jmautomated.com)) | Fixed cameras for fast lines |
| Integrators such as JM Automated | Support from $750 a month for a site, plus $2,900 to start | Set up a camera line and look after it |
| Roboflow | From $39 a month | Tools to train a model, not a finished check |

All from search summaries.

## Where we are better, and where we are not
**Better, as far as we can see:** a new job needs the artwork, one number and two codes, not photos of good and bad boxes. A first box with the wrong lot is refused whoever signs. "Can't read it" is never a pass. Boxes that a person let through are counted apart in the client's report. The test results are public.

**Not better:** a fixed camera with its own lamp sees more evenly than a tablet, and works on a moving line. We have no link to a scale, a printer or a line stop. **No real packing line has tried Lothalt.** Reading a label with a tablet is not a secret.

**Real threat:** the Consus app, or a label printer maker that adds the same check for free.

## Price
![Our estimate of income by price](demand.svg)

The chart takes 1,000 plants that start a trial with one table, and guesses how many still pay after a year.

| A month for one table | Still paying | Income a month | Why we think so |
|---|---|---|---|
| $99 | 6.0% | $5,940 | Few leave because of money |
| $149 | 5.2% | $7,748 | Still a small bill for a plant |
| **$199** | **4.4%** | **$8,756** | **About a quarter of the cheapest support plan we saw for a camera line** |
| $299 | 2.7% | $8,073 | Many need a second signature to buy |
| $499 | 1.2% | $5,988 | Close to a fixed camera over two years |

All shares are our estimate. We test **$199 a month for one table**, $640 for four and $1,680 for twelve.

**What one customer costs us.** Boxes are checked on the plant's own tablet, so we pay for no reading service. A line in the log is under a kilobyte. Artwork is a few hundred kilobytes. The card fee, about $6 on $199, and support by email are the main costs (our estimate).

## The first 100 customers
1. **Contract packers near one city**, ten at a time, by phone and a visit. This product is easier to show than to describe: bring a tablet, a stand and one of their own boxes.
2. **Associations of contract packers** and their member lists.
3. **Brands that were let down once.** A brand can ask its packer for the report. One brand can bring several plants.
4. **People who audit packing plants**, who see paper forms every week.

First message, for the owner to send by hand:

> Hello [name], I saw that [plant] packs for several brands. One question about your hand-pack tables.
>
> When the job changes, how do you make sure that the first box, and the four hundredth, has the right label and today's lot code? I built a check for that. A tablet looks down at the table, and says pass, stop, or can't read it, for each box. You set a job up from the client's artwork, and a second person approves it. At the end your client gets a report.
>
> No plant has used it yet, and the site shows how it did on made-up boxes. You can try 14 practice boxes without an account: [address]. May I come by with a tablet and try it on one of your boxes? How do you do it now?

## What the owner must supply
- A trademark search and a domain for the name. One web search on 2026-12-31 found no company called Lothalt. That is not a trademark search.
- A look at the Consus app, by a person, before the first sales call.
- One plant that lets us film 200 real boxes on a table, good and wrong. This is the most important step before anybody relies on it.
- A tablet, a stand and an even lamp, to write down which ones work.
- A server with HTTPS, Stripe keys and three prices, an email account for sending (SMTP), and a support address.
- A lawyer to read the privacy page and terms. The log names packers, which in some places needs a talk with the workers first.
