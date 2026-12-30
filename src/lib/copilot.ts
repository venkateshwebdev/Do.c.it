import type { LifeState, Tracker } from '../data/types';
import { TRACKER_TEMPLATES } from '../data/catalog';
import { dayKey, duration, money, sumDuration, uid } from './format';
export interface CopilotReply {
  text: string;
  proposal?: Tracker;
}
export interface CopilotService {
  reply(prompt: string, state: LifeState): Promise<CopilotReply>;
}
// BACKEND: replace this service with your authenticated /api/copilot endpoint.
// Keep provider API keys on the server. Send only explicitly permitted context.
// Validate structured tracker proposals before applying; never execute model code.
// The offline implementation is intentionally deterministic, not an LLM.
export const localCopilot: CopilotService = {
  async reply(prompt, state) {
    const text = prompt.trim().toLowerCase();
    const today = state.entries.filter((e) => dayKey(e.at) === dayKey());
    if (/\b(track|create|build|make|add)\b/.test(text) && !/\b(summary|summarize)\b/.test(text)) {
      const aliases: Record<string, string[]> = {
        Reading: ['reading', 'books'],
        Nutrition: ['nutrition', 'meal', 'calories', 'protein'],
        Swimming: ['swimming', 'swim', 'laps'],
        Badminton: ['badminton'],
        Cricket: ['cricket'],
        'Body measurements': ['body weight', 'measurements', 'bodyweight'],
      };
      const known = TRACKER_TEMPLATES.find((t) =>
        aliases[t.name]?.some((word) => text.includes(word)),
      );
      if (known)
        return {
          text: `Let’s make a space for ${known.name.toLowerCase()}. I’ve put together a tracker with ${known.fields.map((f) => f.name.toLowerCase()).join(', ')}. You can edit every field after adding it.`,
          proposal: { ...known, fields: known.fields.map((f) => ({ ...f })), id: uid() },
        };
      const match = prompt.match(
        /(?:track|create|build|make|add)\s+(?:a\s+|an\s+|my\s+)?(.+?)\s+(?:with|using)\s+(.+)/i,
      );
      if (match) {
        const name = match[1].replace(/\s+tracker$/i, '').trim();
        const fields = match[2]
          .replace(/[.!?]$/, '')
          .split(/,|\band\b/i)
          .map((f) => f.trim())
          .filter(Boolean)
          .slice(0, 12);
        if (name && fields.length)
          return {
            text: `Here’s a custom space for ${name.toLowerCase()}. I’ve inferred field types from their names. Add it to your workspace, then adjust the types and units to suit you.`,
            proposal: {
              id: uid(),
              name: name.charAt(0).toUpperCase() + name.slice(1),
              description: `Your own record of ${name.toLowerCase()}.`,
              icon: 'layers',
              fields: fields.map((name) => ({
                id: uid(),
                name: name.charAt(0).toUpperCase() + name.slice(1),
                type: /minutes|hours|duration|distance|pages|weight|reps|sets|count|cost|amount|rating|score|calories|protein|laps|km|ml|kg/i.test(
                  name,
                )
                  ? 'number'
                  : 'text',
                unit: /minutes/i.test(name)
                  ? 'min'
                  : /hours/i.test(name)
                    ? 'h'
                    : /weight/i.test(name)
                      ? 'kg'
                      : '',
              })),
            },
          };
      }
      return {
        text: 'I can help put that together. In local mode, use “Track [name] with [field], [field], and [field]”.\n\nFor example: “Track my plants with name, water amount, and notes”. Or try a built-in template: reading, nutrition, swimming, badminton, or body measurements.',
      };
    }
    if (/spend|spent|money|budget|expense/.test(text)) {
      const spent = today
        .filter((e) => e.kind === 'expense')
        .reduce((n, e) => n + (e.amount || 0), 0);
      const month = state.entries
        .filter(
          (e) =>
            e.kind === 'expense' &&
            new Date(e.at).getMonth() === new Date().getMonth() &&
            new Date(e.at).getFullYear() === new Date().getFullYear(),
        )
        .reduce((n, e) => n + (e.amount || 0), 0);
      return {
        text: `You’ve logged ${money(spent, state.profile.currency)} in spending today. This month, that adds up to ${money(month, state.profile.currency)} against your ${money(state.profile.monthlyBudget, state.profile.currency)} budget.\n\n${month <= state.profile.monthlyBudget ? `That leaves ${money(state.profile.monthlyBudget - month, state.profile.currency)} in your monthly intention.` : `That’s ${money(month - state.profile.monthlyBudget, state.profile.currency)} over your intention. You can review categories in Money or adjust your budget in Settings.`}\n\nThis reflects the expenses you’ve logged, not a connected bank account.`,
      };
    }
    if (/habit|routine|consisten/.test(text)) {
      const done = state.habits.filter((h) => h.completions.includes(dayKey()));
      const remaining = state.habits.filter((h) => !h.completions.includes(dayKey()));
      return {
        text: `You’ve completed ${done.length} of ${state.habits.length} habits today.${remaining.length ? `\n\nStill on your list:\n${remaining.map((h) => `• ${h.title}: ${h.target}`).join('\n')}\n\nPick the smallest one and give it a moment.` : '\n\nA little win worth celebrating. You’ve completed everything on your list.'}`,
      };
    }
    if (/focus|work|time/.test(text) && !/workout/.test(text)) {
      const focus = sumDuration(today.filter((e) => e.space === 'work'));
      return {
        text: `You’ve made ${duration(focus)} for work today, toward your ${state.profile.focusGoal}-hour daily intention.\n\n${state.timer ? `Your ${state.timer.paused ? 'paused' : 'running'} timer is “${state.timer.title}”. You can find it in Work & focus.` : 'If you’d like another small step, open Work & focus and name one thing you want to give your attention to.'}`,
      };
    }
    if (/day|today|summary|summari|doing/.test(text)) {
      const tracked = today.filter((e) => ['activity', 'game', 'workout'].includes(e.kind));
      return {
        text: `Here’s your day, in a little perspective:\n\n• ${today.length} moments captured\n• ${duration(sumDuration(tracked))} of documented activity\n• ${state.habits.filter((h) => h.completions.includes(dayKey())).length} of ${state.habits.length} habits complete\n• ${money(
          today.filter((e) => e.kind === 'expense').reduce((n, e) => n + (e.amount || 0), 0),
          state.profile.currency,
        )} in expenses\n\nEvery little check-in adds a piece to the picture. What would you like to make room for next?${state.demo ? '\n\nThese figures include the demo records currently in your workspace.' : ''}`,
      };
    }
    return {
      text: 'I’m your local setup copilot. I can build trackers and summarize the records already in your app.\n\nTry “Track reading”, “Track my plants with name, water amount, and notes”, “Summarize my day”, or “How much have I spent?”\n\nOpen-ended AI conversations will be available when a cloud AI service is connected.',
    };
  },
};
