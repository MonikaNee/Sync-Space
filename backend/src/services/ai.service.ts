import { GoogleGenAI } from "@google/genai";
import { config } from "../config/app.config";
import UserModel from "../models/user.model";
import MemberModel from "../models/member.model";
import ProjectModel from "../models/project.model";
import TaskModel from "../models/task.model";

const ai = new GoogleGenAI({
  apiKey: config.GEMINI_API_KEY,
});

const MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
];

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Gemini timeout after ${ms}ms`)),
      ms
    );
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });

const generateWithFallback = async (contents: string) => {
  let lastError: unknown;

  for (const model of MODEL_CANDIDATES) {
    try {
      console.log("Trying Gemini model:", model);
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents,
        }),
        12000
      );
      console.log("Gemini succeeded with:", model);
      return response.text;
    } catch (err: any) {
      lastError = err;
      console.warn(`Gemini model ${model} failed:`, err?.status || err?.message);
    }
  }

  throw lastError;
};

export const chatWithAI = async (message: string, userId: string) => {
  const user = await UserModel.findById(userId).lean();

  if (!user) {
    throw new Error("User not found");
  }

  const memberships = await MemberModel.find({ userId })
    .populate("workspaceId", "name description inviteCode")
    .lean();

  const workspaces = memberships
    .map((member: any) => member.workspaceId)
    .filter(Boolean);

  const workspaceIds = workspaces.map((ws: any) => ws._id);

  const [projects, tasks] = await Promise.all([
    ProjectModel.find({ workspace: { $in: workspaceIds } })
      .select("name emoji description workspace")
      .lean(),
    TaskModel.find({ workspace: { $in: workspaceIds } })
      .populate("project", "name emoji")
      .populate("assignedTo", "name email")
      .lean(),
  ]);

  const workspaceContext = workspaces.map((ws: any) => {
    const wsId = ws._id.toString();

    const wsProjects = projects
      .filter((project: any) => project.workspace?.toString() === wsId)
      .map((project: any) => ({
        id: project._id.toString(),
        name: project.name,
        emoji: project.emoji || "",
        description: project.description || "",
      }));

    const wsTasks = tasks
      .filter((task: any) => task.workspace?.toString() === wsId)
      .map((task: any) => ({
        id: task._id.toString(),
        title: task.title,
        description: task.description || "",
        project: task.project
          ? {
              name: (task.project as any).name,
              emoji: (task.project as any).emoji,
            }
          : null,
        status: task.status,
        priority: task.priority,
        assignedTo: task.assignedTo
          ? {
              name: (task.assignedTo as any).name,
              email: (task.assignedTo as any).email,
            }
          : null,
        dueDate: task.dueDate,
        taskCode: task.taskCode,
        attachments:
          task.attachments?.map((attachment: any) => ({
            name: attachment.name,
            type: attachment.type,
            size: attachment.size,
            url: attachment.url,
          })) || [],
      }));

    return {
      id: wsId,
      name: ws.name,
      description: ws.description || "",
      isCurrentWorkspace: user.currentWorkspace?.toString() === wsId,
      projects: wsProjects,
      tasks: wsTasks,
    };
  });

  const prompt = `
You are SyncSpace AI, an AI assistant inside a project
and task management application.

You help users understand all of their workspaces, projects, and tasks.

IMPORTANT RULES:
1. Only use the workspace data provided below.
2. Never invent workspaces, tasks, projects, users, priorities, or deadlines.
3. Distinguish clearly between workspaces, projects, and tasks.
4. If the information is not available, say so.
5. Keep answers concise and easy to understand.
6. Use bullet points when listing multiple items.
7. Format dates in a human-friendly way.
8. Answer the user's question using the workspace data.

USER WORKSPACES DATA (TOTAL: ${workspaceContext.length}):
${JSON.stringify(workspaceContext, null, 2)}

USER QUESTION:
${message}
`;

  return generateWithFallback(prompt);
};
