/** Collects warnings, each once, in the order first met. */
export class Warnings {
  private readonly seen = new Set<string>();
  private readonly listed = new Map<string, Set<string>>();

  add(message: string): void {
    this.seen.add(message);
  }

  /** Adds `item` to a list warning: one sentence, `lead` then every item named. */
  list(lead: string, item: string): void {
    if (!this.listed.has(lead)) {
      this.listed.set(lead, new Set());
      this.seen.add(lead);
    }
    this.listed.get(lead)!.add(item);
  }

  all(): string[] {
    return [...this.seen].map((m) => (this.listed.has(m) ? `${m}: ${[...this.listed.get(m)!].join(', ')}.` : m));
  }
}
