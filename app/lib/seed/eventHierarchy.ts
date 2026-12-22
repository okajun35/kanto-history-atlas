import type { EventSeed } from "./schema";

export function eventAndDescendantSlugs(events: readonly EventSeed[], rootSlug: string): Set<string> {
  if (!events.some((event) => event.slug === rootSlug)) return new Set();
  const childrenByParent = new Map<string, string[]>();
  for (const event of events) {
    if (event.parent_event_slug === null) continue;
    const children = childrenByParent.get(event.parent_event_slug) ?? [];
    children.push(event.slug);
    childrenByParent.set(event.parent_event_slug, children);
  }

  const result = new Set<string>();
  const stack = [rootSlug];
  while (stack.length > 0) {
    const slug = stack.pop();
    if (slug === undefined || result.has(slug)) continue;
    result.add(slug);
    for (const childSlug of childrenByParent.get(slug) ?? []) stack.push(childSlug);
  }
  return result;
}
