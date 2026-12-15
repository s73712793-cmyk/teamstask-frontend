import { addDays, setHours, setMinutes } from "date-fns";

import { toDateKey } from "./selectors";
import type {
  AccessRole,
  Activity,
  ActivityType,
  ChatMessage,
  Member,
  MemberPresence,
  Project,
  Task,
  WorkspaceState,
} from "./types";

export const EMPTY_STATE: WorkspaceState = {
  version: 1,
  currentUserId: "",
  activitySeq: 0,
  members: [],
  tasks: [],
  projects: [],
  activities: [],
  comments: [],
  messages: [],
  notifications: {
    taskAssigned: true,
    dueReminders: true,
    projectUpdates: true,
    weeklyDigest: false,
  },
  workspace: { name: "", description: "" },
  notificationsReadAt: "",
};

type MemberSeed = Omit<Member, "access" | "presence">;

const ACCESS: Partial<Record<string, AccessRole>> = { "m-maya": "owner", "m-daniel": "admin" };
const PRESENCE: Partial<Record<string, MemberPresence>> = { "m-hannah": "away" };

type MessageSeed = [channelId: string, authorId: string, text: string, hoursAgo: number];

const MESSAGES: MessageSeed[] = [
  ["general", "m-daniel", "Morning all. Stand-up notes are in the Mobile App Launch project.", 27],
  ["general", "m-priya", "Onboarding screens are ready for review whenever you have ten minutes.", 25],
  ["general", "m-maya", "Great work this week. Let's close out the overdue items before Friday.", 5],
  ["project:p-website", "m-lucas", "Responsive navigation is merged. Next up is the pricing page.", 26],
  ["project:p-website", "m-priya", "I'll send the pricing page mock-ups this afternoon.", 22],
];

const MEMBERS: MemberSeed[] = [
  {
    id: "m-maya",
    name: "Maya Chen",
    role: "Product Lead",
    email: "maya.chen@teamsync.app",
    avatarColor: 0,
  },
  {
    id: "m-daniel",
    name: "Daniel Okafor",
    role: "Engineering Manager",
    email: "daniel.okafor@teamsync.app",
    avatarColor: 1,
  },
  {
    id: "m-priya",
    name: "Priya Nair",
    role: "Product Designer",
    email: "priya.nair@teamsync.app",
    avatarColor: 2,
  },
  {
    id: "m-lucas",
    name: "Lucas Fernández",
    role: "Frontend Engineer",
    email: "lucas.fernandez@teamsync.app",
    avatarColor: 3,
  },
  {
    id: "m-hannah",
    name: "Hannah Schmidt",
    role: "QA Engineer",
    email: "hannah.schmidt@teamsync.app",
    avatarColor: 4,
  },
  {
    id: "m-omar",
    name: "Omar Haddad",
    role: "Marketing Lead",
    email: "omar.haddad@teamsync.app",
    avatarColor: 5,
  },
];

type TaskSeed = [
  title: string,
  description: string,
  status: Task["status"],
  priority: Task["priority"],
  assigneeId: string,
  projectId: string,
  dueInDays: number,
  /** Days ago the task was completed; null while it is open. */
  completedDaysAgo: number | null,
];

const TASKS: TaskSeed[] = [
  [
    "Finalize homepage hero layout",
    "Lock the headline, imagery and call to action for the new homepage.",
    "in_progress",
    "high",
    "m-priya",
    "p-website",
    1,
    null,
  ],
  [
    "Write pricing page copy",
    "Three plans, one comparison table and the FAQ.",
    "todo",
    "medium",
    "m-omar",
    "p-website",
    4,
    null,
  ],
  [
    "Build responsive navigation",
    "Desktop menu plus the slide-over menu for phones.",
    "completed",
    "high",
    "m-lucas",
    "p-website",
    -2,
    1,
  ],
  [
    "Audit accessibility of forms",
    "Check labels, focus order and error messages against WCAG AA.",
    "todo",
    "medium",
    "m-hannah",
    "p-website",
    -1,
    null,
  ],
  [
    "Migrate blog posts to the new CMS",
    "Move 48 posts and keep their existing links working.",
    "completed",
    "low",
    "m-lucas",
    "p-website",
    -5,
    4,
  ],
  [
    "Design onboarding screens",
    "Welcome, permissions and first-project screens for iOS and Android.",
    "completed",
    "high",
    "m-priya",
    "p-mobile",
    -3,
    2,
  ],
  [
    "Implement push notifications",
    "Task assigned and due-soon alerts with deep links.",
    "in_progress",
    "high",
    "m-daniel",
    "p-mobile",
    3,
    null,
  ],
  [
    "Run beta test with 20 customers",
    "Recruit testers, share builds and collect feedback in one sheet.",
    "todo",
    "medium",
    "m-hannah",
    "p-mobile",
    9,
    null,
  ],
  [
    "Fix crash on offline sync",
    "The app closes when a task is edited without a connection.",
    "in_progress",
    "high",
    "m-lucas",
    "p-mobile",
    -2,
    null,
  ],
  [
    "Prepare app store screenshots",
    "Six screenshots per platform with captions.",
    "todo",
    "low",
    "m-priya",
    "p-mobile",
    12,
    null,
  ],
  [
    "Plan launch email sequence",
    "Announcement, feature tour and a last-chance reminder.",
    "in_progress",
    "medium",
    "m-omar",
    "p-campaign",
    2,
    null,
  ],
  [
    "Book webinar speakers",
    "Confirm two customers and one product speaker.",
    "completed",
    "medium",
    "m-omar",
    "p-campaign",
    -1,
    0,
  ],
  [
    "Create social media calendar",
    "Four weeks of posts across LinkedIn and X.",
    "completed",
    "low",
    "m-maya",
    "p-campaign",
    -4,
    3,
  ],
  [
    "Review campaign budget",
    "Compare planned spend with the latest quotes.",
    "todo",
    "high",
    "m-maya",
    "p-campaign",
    0,
    null,
  ],
  [
    "Interview five new customers",
    "Find out where the first week feels confusing.",
    "completed",
    "medium",
    "m-maya",
    "p-onboarding",
    -6,
    5,
  ],
  [
    "Draft the in-app checklist",
    "Five steps that take a new team to its first finished task.",
    "in_progress",
    "medium",
    "m-maya",
    "p-onboarding",
    6,
    null,
  ],
  [
    "Record welcome video",
    "A two-minute tour of the workspace.",
    "todo",
    "low",
    "m-daniel",
    "p-onboarding",
    14,
    null,
  ],
  [
    "Set up help centre articles",
    "Getting started, inviting teammates and managing projects.",
    "completed",
    "medium",
    "m-hannah",
    "p-onboarding",
    -1,
    0,
  ],
];

type ProjectSeed = [
  id: string,
  name: string,
  description: string,
  ownerId: string,
  memberIds: string[],
  deadlineInDays: number,
];

const PROJECTS: ProjectSeed[] = [
  [
    "p-website",
    "Website Redesign",
    "A faster, clearer marketing site with new pricing and a refreshed brand.",
    "m-priya",
    ["m-priya", "m-lucas", "m-hannah", "m-omar"],
    18,
  ],
  [
    "p-mobile",
    "Mobile App Launch",
    "First public release of the iOS and Android apps.",
    "m-daniel",
    ["m-daniel", "m-lucas", "m-priya", "m-hannah"],
    34,
  ],
  [
    "p-campaign",
    "Spring Launch Campaign",
    "Emails, a webinar and social posts to announce the new release.",
    "m-omar",
    ["m-omar", "m-maya"],
    12,
  ],
  [
    "p-onboarding",
    "Customer Onboarding Revamp",
    "Help new teams reach their first finished task in under ten minutes.",
    "m-maya",
    ["m-maya", "m-daniel", "m-hannah"],
    45,
  ],
];

type ActivitySeed = [type: ActivityType, actorId: string, text: string, hoursAgo: number];

const ACTIVITIES: ActivitySeed[] = [
  ["task_completed", "m-omar", "completed “Book webinar speakers”", 2],
  ["task_completed", "m-hannah", "completed “Set up help centre articles”", 4],
  ["task_assigned", "m-maya", "assigned “Review campaign budget” to Maya Chen", 6],
  ["project_updated", "m-daniel", "updated the project “Mobile App Launch”", 20],
  ["task_completed", "m-lucas", "completed “Build responsive navigation”", 26],
  ["task_created", "m-daniel", "created “Fix crash on offline sync”", 30],
  ["task_assigned", "m-daniel", "assigned “Fix crash on offline sync” to Lucas Fernández", 30],
  ["task_completed", "m-priya", "completed “Design onboarding screens”", 50],
  ["member_added", "m-maya", "added Omar Haddad to the team", 74],
  ["project_created", "m-maya", "created the project “Customer Onboarding Revamp”", 98],
  ["task_completed", "m-maya", "completed “Create social media calendar”", 75],
  ["task_created", "m-priya", "created “Prepare app store screenshots”", 120],
];

/** Sample data dated around `now`, so the dashboard looks alive on first open. */
export function createSeedState(now: Date): WorkspaceState {
  const at = (daysAgo: number, hour: number) =>
    setMinutes(setHours(addDays(now, -daysAgo), hour), 15).toISOString();

  const tasks: Task[] = TASKS.map(
    (
      [title, description, status, priority, assigneeId, projectId, dueInDays, completedDaysAgo],
      index,
    ) => ({
      id: `t-${index + 1}`,
      title,
      description,
      status,
      priority,
      assigneeId,
      projectId,
      dueDate: toDateKey(addDays(now, dueInDays)),
      createdAt: at(10 + (index % 5), 9),
      // "Today" completions sit an hour back so they never land in the future.
      completedAt:
        completedDaysAgo === null
          ? null
          : completedDaysAgo === 0
            ? new Date(now.getTime() - 60 * 60 * 1000).toISOString()
            : at(completedDaysAgo, 15),
    }),
  );

  const projects: Project[] = PROJECTS.map(
    ([id, name, description, ownerId, memberIds, deadlineInDays]) => ({
      id,
      name,
      description,
      ownerId,
      memberIds,
      deadline: toDateKey(addDays(now, deadlineInDays)),
      createdAt: at(30, 10),
    }),
  );

  const activities: Activity[] = ACTIVITIES.toSorted((a, b) => a[3] - b[3]).map(
    ([type, actorId, text, hoursAgo], index) => ({
      id: `seed-activity-${index + 1}`,
      type,
      actorId,
      actorName: MEMBERS.find((member) => member.id === actorId)?.name ?? "Someone",
      text,
      createdAt: new Date(now.getTime() - hoursAgo * 60 * 60 * 1000).toISOString(),
      taskId: null,
    }),
  );

  const members: Member[] = MEMBERS.map((member) => ({
    ...member,
    access: ACCESS[member.id] ?? "member",
    presence: PRESENCE[member.id] ?? "active",
  }));

  const messages: ChatMessage[] = MESSAGES.filter(
    ([channelId]) =>
      channelId === "general" || projects.some((project) => `project:${project.id}` === channelId),
  )
    .toSorted((a, b) => b[3] - a[3])
    .map(([channelId, authorId, text, hoursAgo], index) => ({
      id: `seed-message-${index + 1}`,
      channelId,
      authorId,
      authorName: members.find((member) => member.id === authorId)?.name ?? "Someone",
      text,
      createdAt: new Date(now.getTime() - hoursAgo * 60 * 60 * 1000).toISOString(),
    }));

  return {
    ...EMPTY_STATE,
    currentUserId: "m-maya",
    members,
    tasks,
    projects,
    activities,
    messages,
    workspace: {
      name: "Northwind Studio",
      description: "Product, design and marketing working from one shared plan.",
    },
    // Leaves the three newest sample updates unread.
    notificationsReadAt: new Date(now.getTime() - 8 * 60 * 60 * 1000).toISOString(),
  };
}
