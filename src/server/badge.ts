import "server-only";

/**
 * The markdown snippet that puts a pet's live badge on someone else's page.
 * Alt text carries the name, minus anything markdown would trip over. The
 * pet page owns this: it computes the snippet server-side and passes the
 * plain string down, so no page graph ever imports the card renderer.
 */
export function badgeMarkdown(appUrl: string, pet: { name: string; address: string }): string {
  const alt = pet.name.replace(/[\[\]]/g, "").trim() || "a pet on Pawket";
  return `![${alt} on Pawket](${appUrl}/api/pet/${pet.address}/badge)`;
}
