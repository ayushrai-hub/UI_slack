/**
 * Deterministic tool simulation — feeds the Task Envelope trajectory
 * and retrieved corpora slices that model outputs pretend to use.
 */

/**
 * @param {import('../data/mockEnterprise.json')} ctx
 * @param {string} channelId
 */
function slackChannel(ctx, channelId) {
  return ctx.slack.channels.find((c) => c.id === channelId);
}

/**
 * @param {import('../data/mockEnterprise.json')} ctx
 * @param {string} threadId
 */
function emailThread(ctx, threadId) {
  return ctx.gmail.threads.find((t) => t.thread_id === threadId);
}

/**
 * @param {import('../data/mockEnterprise.json')} ctx
 * @param {string} fileId
 */
function driveDoc(ctx, fileId) {
  return ctx.drive.documents.find((d) => d.file_id === fileId);
}

/**
 * @param {import('../data/mockEnterprise.json')} ctx
 * @param {string} fileId
 */
function codeFile(ctx, fileId) {
  return ctx.code.files.find((f) => f.file_id === fileId);
}

/**
 * @param {import('../data/mockEnterprise.json')} ctx
 * @param {number} prNumber
 */
function pullRequest(ctx, prNumber) {
  return ctx.code.pull_requests.find((p) => p.number === prNumber);
}

/**
 * @param {import('../data/mockEnterprise.json')} dataContext
 * @param {{ tool: string, args: Record<string, string>, pickChannel?: string, pickDoc?: string, pickFile?: string, pickPr?: number }} step
 */
export function materializeToolStep(dataContext, step) {
  const { tool, args } = step;

  switch (tool) {
    case "search_slack": {
      const channelId = step.pickChannel;
      const channel = channelId ? slackChannel(dataContext, channelId) : null;
      const result = {
        ok: true,
        query: args.query,
        matches: channel
          ? [
              {
                channel: channel.name,
                channel_id: channel.id,
                hits: channel.messages.length,
                preview: channel.messages.slice(0, 3),
              },
            ]
          : [],
      };
      const retrieved = channel
        ? { source: "slack", channel: channel.name, messages: channel.messages }
        : { source: "slack", note: "no deterministic match" };
      return { tool: "search_slack", args, result, retrieved };
    }
    case "open_email": {
      const thread = emailThread(dataContext, args.thread_id);
      const result = {
        ok: !!thread,
        thread_id: args.thread_id,
        thread: thread ?? null,
      };
      const retrieved = thread
        ? { source: "gmail", thread_id: thread.thread_id, thread }
        : { source: "gmail", error: "thread_not_found" };
      return { tool: "open_email", args, result, retrieved };
    }
    case "search_drive": {
      const doc = step.pickDoc ? driveDoc(dataContext, step.pickDoc) : null;
      const result = {
        ok: !!doc,
        query: args.query,
        top_documents: doc ? [doc] : [],
      };
      const retrieved = doc
        ? { source: "drive", document: doc }
        : { source: "drive", note: "no deterministic match" };
      return { tool: "search_drive", args, result, retrieved };
    }
    case "open_file": {
      const file = step.pickFile ? codeFile(dataContext, step.pickFile) : null;
      const result = {
        ok: !!file,
        file_id: args.file_id,
        file: file ?? null,
      };
      const retrieved = file
        ? { source: "code", path: file.path, content: file.content }
        : { source: "code", error: "file_not_found" };
      return { tool: "open_file", args, result, retrieved };
    }
    case "query_codebase": {
      let retrieved;
      let result;
      if (step.pickPr != null) {
        const pr = pullRequest(dataContext, step.pickPr);
        result = {
          ok: !!pr,
          term: args.term,
          pull_requests: pr ? [pr] : [],
        };
        retrieved = pr
          ? { source: "github", pull_request: pr }
          : { source: "github", note: "no PR match" };
      } else if (step.pickFile) {
        const file = codeFile(dataContext, step.pickFile);
        result = {
          ok: !!file,
          term: args.term,
          files: file ? [file] : [],
        };
        retrieved = file
          ? { source: "code", path: file.path, content: file.content }
          : { source: "code", note: "no file match" };
      } else {
        result = { ok: false, term: args.term, note: "no deterministic target" };
        retrieved = { source: "code", note: "no deterministic target" };
      }
      return { tool: "query_codebase", args, result, retrieved };
    }
    default:
      return {
        tool,
        args,
        result: { ok: false, error: "unknown_tool" },
        retrieved: { source: "unknown", tool },
      };
  }
}
