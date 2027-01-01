import { quiet } from "@/client/quiet";
// The framework puts this page inside every other one, private links too. So it holds no name, no logo and no word about what we do.
export const metadata = quiet("Page not found");
export default function NotFound() { return <main id="main" className="narrow alone"><h1>This page doesn&apos;t exist</h1><p>The link may be old or switched off. If somebody sent it to you, ask them for a new one.</p><p><a className="button" href="/">Go to the home page</a></p></main>; }
