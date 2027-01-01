"use client";
export default function ErrorPage({ reset }: { reset: () => void }) { return <main id="main" className="narrow alone"><h1>Something went wrong</h1><p>Your saved work is safe.</p><p><button type="button" className="main" onClick={reset}>Try again</button></p></main>; }
