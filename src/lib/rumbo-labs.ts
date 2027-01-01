const SITES = {
  pixelvault: "https://pixelvault.dev",
  contentvitals: "https://contentvitals.ai",
  joblane: "https://joblane.ai",
  rumbolabs: "https://rumbolabs.net",
};

/** Link to another Rumbo Labs site. `placement` tells its analytics where the link was. */
export function rumboLabsUrl(site: keyof typeof SITES, placement: "footer" | "about" | "docs" | "editor"): string {
  return `${SITES[site]}/?utm_source=draftmark.app&utm_medium=referral&utm_campaign=rumbolabs&utm_content=${placement}`;
}
