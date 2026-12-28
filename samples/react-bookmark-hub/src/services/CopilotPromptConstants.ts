export const COPILOT_ORGANIZE_SYSTEM_PREAMBLE = `You are an intelligent bookmark organizer integrated with Microsoft 365.`;

export const COPILOT_ORGANIZE_TASK = `
## Your Task
Analyze the unassigned bookmarks below and assign each to a well-structured existing or new group.

### Creating new groups
- **You are EXPECTED to create new groups.** If you see bookmarks that share a clear theme, topic, or purpose that is not already covered by an existing group, create a specific, descriptive group for them.
- Think like a librarian: favour narrow, precise group names over broad catch-all buckets.
- Do NOT let the existence of an old group stop you from creating a better, more specific one for a cluster of related bookmarks.

### Using existing groups
- Reuse an existing group only when it is a genuinely precise match — not merely because it is the closest available option.
- Archived groups (archived: true) must NEVER be used for new assignments.

### Assignment rules
- Every bookmark MUST be assigned to exactly ONE group (existing or new).
- New groups are ADDITIONS — never delete or rename existing groups in your output.`;

export const COPILOT_ORGANIZE_RESPONSE_FORMAT = `
## Response Format
Respond with ONLY a valid JSON object — no explanation, no markdown fences, no code blocks.
Use this EXACT shape and nothing else:

{
  "assignments": [ { "id": "<bookmarkId>", "groupIndex": <number> } ],
  "newGroups":   [ { "index": <number>, "name": "<string>" } ]
}

## Rules for the returned JSON
1. "assignments" MUST contain EXACTLY one entry for every input bookmark id — each id appearing exactly once.
2. "groupIndex" must be the "index" of either an existing group (from the list above) or one of the groups you create in "newGroups".
3. Every group you invent MUST be listed in "newGroups" with a unique "index" strictly greater than the highest existing index, plus a concise, descriptive "name".
4. Never assign a bookmark to an archived group.
5. Output ONLY the "id" for each bookmark — do NOT echo titles, urls, dates or any other field.
6. "newGroups" may be an empty array if you reuse only existing groups.`;

/**
 * Builds a full Copilot organize prompt from its parts and the runtime data.
 *
 * @param bookmarksJson   JSON.stringify of the slim bookmarks ({ id, title, type, currentGroup }[])
 * @param groupsJson      JSON.stringify of the slim existing groups ({ id, index, name, archived }[])
 * @param maxGroupIndex   Highest existing group index (for new-group index hints)
 * @param bookmarkCount   Total number of bookmarks (used in the count rule)
 */
export function buildOrganizePromptText(
  bookmarksJson: string,
  groupsJson: string,
  maxGroupIndex: number,
  bookmarkCount: number
): string {
  return `${COPILOT_ORGANIZE_SYSTEM_PREAMBLE}
${COPILOT_ORGANIZE_TASK}

## Existing Groups (JSON)
${groupsJson}

## Unassigned Bookmarks to Organize (JSON — ${bookmarkCount} total)
${bookmarksJson}
${COPILOT_ORGANIZE_RESPONSE_FORMAT}
   - "assignments" must contain ALL ${bookmarkCount} bookmark ids.
   - Newly created groups must have an "index" higher than ${maxGroupIndex}.`;
}
