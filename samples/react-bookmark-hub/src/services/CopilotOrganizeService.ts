import { IAppData } from "./models/IAppData";
import { IBookmark } from "./models/IBookmark";
import { IBookmarkGroup } from "./models/IBookmarkGroup";
import { CopilotChatService } from "./CopilotChatService";
import { CopilotConversation } from "./ICopilotChatService";
import { buildOrganizePromptText } from "./CopilotPromptConstants";

function buildOrganizePrompt(rawBookmarks: IBookmark[], appData: IAppData): string {
  const existingGroups = appData.groups ?? [];
  const existingBookmarks = appData.bookmarks ?? [];

  const slimBookmarks = rawBookmarks.map(b => {
    const savedEntry = existingBookmarks.find(eb => eb.id === b.id);
    const currentGroup = savedEntry?.groups?.[0]?.name ?? "unassigned";
    return { id: b.id, title: b.title, type: b.type, currentGroup };
  });

  const slimGroups = existingGroups.map(g => ({
    id: g.id,
    index: g.index,
    name: g.name,
    archived: g.archived,
  }));

  const bookmarksJson = JSON.stringify(slimBookmarks);
  const groupsJson    = JSON.stringify(slimGroups);
  const maxGroupIndex = existingGroups.length > 0
    ? existingGroups.reduce((max, g) => (g.index > max ? g.index : max), 0)
    : 0;

  return buildOrganizePromptText(
    bookmarksJson,
    groupsJson,
    maxGroupIndex,
    rawBookmarks.length
  );
}

function extractTextFromResponse(response: CopilotConversation): string {
  if (!response) return "";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = response as any;

  const candidates: string[] = [
    r?.message?.text,
    r?.messages?.[r.messages.length - 1]?.text,
    r?.messages?.[r.messages.length - 1]?.body?.content,
    r?.reply?.message?.text,
    r?.text,
    r?.content,
    r?.body?.content,
  ];

  for (const c of candidates) {
    if (typeof c === "string" && c.trim().length > 0) return c.trim();
  }

  return JSON.stringify(response);
}

function extractJsonFromText(text: string): string {
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) return fenceMatch[1].trim();

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return text.substring(firstBrace, lastBrace + 1);
  }

  return text.trim();
}

interface ICopilotAssignment {
  id: string;
  groupIndex: number;
}

interface ICopilotNewGroup {
  index: number;
  name: string;
}

interface ICopilotOrganizeResponse {
  assignments: ICopilotAssignment[];
  newGroups: ICopilotNewGroup[];
}

function kebabCase(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "group";
}

function validateOrganizeResponse(
  parsed: unknown,
  rawBookmarks: IBookmark[],
  existingGroups: IBookmarkGroup[]
): { valid: boolean; errors: string[]; response?: ICopilotOrganizeResponse } {
  const errors: string[] = [];

  if (!parsed || typeof parsed !== "object") {
    return { valid: false, errors: ["Response is not a JSON object"] };
  }

  const obj = parsed as Record<string, unknown>;

  if (!Array.isArray(obj.assignments)) {
    return { valid: false, errors: ["Missing or invalid 'assignments' array"] };
  }

  const newGroupsRaw = Array.isArray(obj.newGroups) ? (obj.newGroups as unknown[]) : [];
  const newGroups: ICopilotNewGroup[] = [];
  const existingIndices = new Set(existingGroups.map(g => g.index));
  const seenNewIndices = new Set<number>();

  newGroupsRaw.forEach((g, i) => {
    if (!g || typeof g !== "object") { errors.push(`newGroups[${i}] is not an object`); return; }
    const ng = g as Record<string, unknown>;
    if (typeof ng.index !== "number" || typeof ng.name !== "string" || ng.name.trim().length === 0) {
      errors.push(`newGroups[${i}] must have numeric 'index' and non-empty 'name'`);
      return;
    }
    if (existingIndices.has(ng.index) || seenNewIndices.has(ng.index)) {
      errors.push(`newGroups[${i}] has duplicate index ${ng.index}`);
      return;
    }
    seenNewIndices.add(ng.index);
    newGroups.push({ index: ng.index, name: ng.name.trim() });
  });

  const validIndices = new Set<number>();
  existingIndices.forEach(i => validIndices.add(i));
  seenNewIndices.forEach(i => validIndices.add(i));
  const assignmentsRaw = obj.assignments as unknown[];
  const assignments: ICopilotAssignment[] = [];
  const assignedIds = new Set<string>();
  const bookmarkIds = new Set(rawBookmarks.map(b => b.id));

  assignmentsRaw.forEach((a, i) => {
    if (!a || typeof a !== "object") { errors.push(`assignments[${i}] is not an object`); return; }
    const as = a as Record<string, unknown>;
    if (typeof as.id !== "string" || typeof as.groupIndex !== "number") {
      errors.push(`assignments[${i}] must have string 'id' and numeric 'groupIndex'`);
      return;
    }
    if (!bookmarkIds.has(as.id)) {
      errors.push(`assignments[${i}] references unknown bookmark id '${as.id}'`);
      return;
    }
    if (assignedIds.has(as.id)) {
      errors.push(`assignments[${i}] is a duplicate for id '${as.id}'`);
      return;
    }
    if (!validIndices.has(as.groupIndex)) {
      errors.push(`assignments[${i}] references unknown groupIndex ${as.groupIndex}`);
      return;
    }
    assignedIds.add(as.id);
    assignments.push({ id: as.id, groupIndex: as.groupIndex });
  });

  rawBookmarks.forEach(b => {
    if (!assignedIds.has(b.id)) errors.push(`Missing assignment for bookmark '${b.id}'`);
  });

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, errors: [], response: { assignments, newGroups } };
}

function reconstructAppData(
  response: ICopilotOrganizeResponse,
  rawBookmarks: IBookmark[],
  appData: IAppData
): IAppData {
  const existingGroups = appData.groups ?? [];
  const usedIds = new Set(existingGroups.map(g => g.id));

  const newGroupObjects: IBookmarkGroup[] = response.newGroups.map(ng => {
    let id = `new-${kebabCase(ng.name)}`;
    while (usedIds.has(id)) id = `${id}-${ng.index}`;
    usedIds.add(id);
    return { id, index: ng.index, name: ng.name, archived: false, collapsed: false };
  });

  const allGroups = [...existingGroups, ...newGroupObjects];
  const groupByIndex = new Map<number, IBookmarkGroup>();
  allGroups.forEach(g => groupByIndex.set(g.index, g));

  const assignmentById = new Map<string, ICopilotAssignment>();
  response.assignments.forEach(a => assignmentById.set(a.id, a));

  const organizedBookmarks: IBookmark[] = rawBookmarks.map(b => {
    const assignment = assignmentById.get(b.id);
    const group = assignment ? groupByIndex.get(assignment.groupIndex) : undefined;
    return group ? { ...b, groups: [group] } : { ...b };
  });

  return {
    bookmarks: organizedBookmarks,
    groups: allGroups,
    labels: appData.labels ?? [],
  };
}

export interface ICopilotOrganizeResult {
  success: boolean;
  organizedAppData?: IAppData;
  rawResponse?: CopilotConversation;
  extractedText?: string;
  validationErrors?: string[];
  error?: string;
}

/**
 * Merges a validated Copilot-returned IAppData into the existing appData.
 * - New groups (ids not already in existingAppData) are added with suggestion=true.
 * - All bookmarks from Copilot are written with suggestion=true.
 * - Existing labels are preserved unchanged.
 */
export function mergeCopilotSuggestions(existingAppData: IAppData, copilotAppData: IAppData): IAppData {
  const existingGroupIds = new Set(existingAppData.groups.map(g => g.id));

  const mergedGroups: IBookmarkGroup[] = [
    ...existingAppData.groups,
    ...copilotAppData.groups
      .filter(cg => !existingGroupIds.has(cg.id))
      .map(cg => ({ ...cg, suggestion: true })),
  ];

  const groupById: Record<string, IBookmarkGroup> = {};
  mergedGroups.forEach(g => { groupById[g.id] = g; });

  const copilotBookmarkById: Record<string, IBookmark> = {};
  copilotAppData.bookmarks.forEach(b => { copilotBookmarkById[b.id] = b; });

  const existingBookmarkIds = new Set(existingAppData.bookmarks.map(b => b.id));

  const mergedBookmarks: IBookmark[] = existingAppData.bookmarks.map(eb => {
    const copilotVersion = copilotBookmarkById[eb.id];
    if (copilotVersion) {
      const existingGroupId = (eb.groups ?? [])[0]?.id;
      const copilotGroupId  = (copilotVersion.groups ?? [])[0]?.id;
      const groupChanged    = existingGroupId !== copilotGroupId;
      return {
        ...copilotVersion,
        labels: eb.labels,           // always keep user-assigned labels
        suggestion: groupChanged,
        groups: (copilotVersion.groups ?? []).map(bg => groupById[bg.id] ?? bg),
      };
    }
    return { ...eb, suggestion: false };
  });

  copilotAppData.bookmarks
    .filter(cb => !existingBookmarkIds.has(cb.id))
    .forEach(cb => {
      mergedBookmarks.push({
        ...cb,
        suggestion: true,
        groups: (cb.groups ?? []).map(bg => groupById[bg.id] ?? bg),
      });
    });

  return {
    bookmarks: mergedBookmarks,
    groups: mergedGroups,
    labels: existingAppData.labels ?? copilotAppData.labels ?? [],
  };
}

export async function organizeBookmarksWithCopilot(
  rawBookmarks: IBookmark[],
  appData: IAppData,
  onProgress?: (status: string) => void
): Promise<ICopilotOrganizeResult> {
  const report = (status: string): void => { if (onProgress) onProgress(status); };

  const prompt = buildOrganizePrompt(rawBookmarks, appData);
  console.info(`[CopilotOrganize] Organizing ${rawBookmarks.length} bookmarks — prompt size: ${prompt.length} chars`);

  let rawResponse: CopilotConversation | undefined;

  console.time("[CopilotOrganize] total");
  try {
    report("Contacting Copilot…");
    console.time("[CopilotOrganize] createConversation");
    const conversation = await CopilotChatService.CreateCopilotConversation();
    console.timeEnd("[CopilotOrganize] createConversation");

    report(`Analyzing ${rawBookmarks.length} bookmark${rawBookmarks.length === 1 ? "" : "s"}…`);
    console.time("[CopilotOrganize] chat");
    rawResponse = await CopilotChatService.SendChatMessage(conversation.id, prompt);
    console.timeEnd("[CopilotOrganize] chat");
  } catch (error) {
    console.timeEnd("[CopilotOrganize] total");
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("[CopilotOrganize] Error calling Copilot API:", error);
    return { success: false, error: msg, rawResponse };
  }

  report("Applying suggestions…");
  const extractedText = extractTextFromResponse(rawResponse);
  const jsonString = extractJsonFromText(extractedText);

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch (parseError) {
    console.timeEnd("[CopilotOrganize] total");
    const msg = `Failed to parse JSON from Copilot response: ${parseError instanceof Error ? parseError.message : String(parseError)}`;
    console.error("[CopilotOrganize]", msg);
    console.error("[CopilotOrganize] Raw JSON string that failed to parse:", jsonString);
    return { success: false, error: msg, rawResponse, extractedText };
  }

  const validation = validateOrganizeResponse(parsed, rawBookmarks, appData.groups ?? []);

  if (!validation.valid || !validation.response) {
    console.timeEnd("[CopilotOrganize] total");
    console.error(
      "%c[CopilotOrganize] Validation failed:",
      "color: #d13438; font-weight: bold;",
      validation.errors
    );
    console.error("[CopilotOrganize] Parsed (invalid) object:", parsed);
    return {
      success: false,
      validationErrors: validation.errors,
      rawResponse,
      extractedText,
    };
  }

  const organizedAppData = reconstructAppData(validation.response, rawBookmarks, appData);
  console.timeEnd("[CopilotOrganize] total");

  return {
    success: true,
    organizedAppData,
    rawResponse,
    extractedText,
  };
}
