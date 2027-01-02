/** The browser makes its offer early, often before this page is open, so a small script in the page's head keeps it. */
export const KEEP_OFFER = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.installOffer=e;dispatchEvent(new Event("installoffer"))})`;
