import { RADIUS } from '@/components/life/radius';
import React, { useState } from 'react';
import { View, TextInput, useWindowDimensions } from 'react-native';
import { useLife } from '@/data/store';
import { localCopilot } from '@/lib/copilot';
import { uid } from '@/lib/format';
import { Badge, Button, Card, PageTitle, T, useTheme } from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
import { useGo } from '@/components/life/shell';
export default function Assistant() {
  const { C, S } = useTheme();
  const go = useGo();
  const { state, update, notify } = useLife();
  const { width } = useWindowDimensions();
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async (value = prompt) => {
    const input = value.trim();
    if (!input || busy) return;
    setPrompt('');
    setBusy(true);
    update((s) => ({ ...s, messages: [...s.messages, { id: uid(), role: 'user', text: input }] }));
    try {
      const reply = await localCopilot.reply(input, state);
      update((s) => ({
        ...s,
        messages: [...s.messages, { id: uid(), role: 'assistant', ...reply }],
      }));
    } catch {
      notify('Something interrupted your request. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={S.stack}>
      <PageTitle
        eyebrow="A LITTLE HELP, ON YOUR TERMS"
        title="Copilot"
        subtitle="Create a tracker or ask about your logs."
        action={<Badge red>Offline copilot</Badge>}
      />
      <View style={{ flexDirection: width > 1200 ? 'row' : 'column', gap: 22 }}>
        <Card
          style={{ flex: width > 1200 ? 1.8 : undefined, gap: 24, padding: width < 600 ? 18 : 28 }}
        >
          {state.messages.slice(-30).map((m) => (
            <View
              key={m.id}
              style={{
                flexDirection: 'row',
                gap: 12,
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '100%',
              }}
            >
              {m.role === 'assistant' && (
                <View
                  style={{
                    width: 30,
                    height: 30,
                    backgroundColor: C.redSoft,
                    borderRadius: RADIUS.icon,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name="sparkles" color={C.red} size={17} />
                </View>
              )}
              <View
                style={{ flexShrink: 1, maxWidth: m.role === 'user' ? '90%' : '100%', gap: 12 }}
              >
                <View
                  style={{
                    backgroundColor: m.role === 'user' ? C.black : C.bg,
                    padding: 17,
                    borderRadius: RADIUS.card,
                  }}
                >
                  <T
                    size={13}
                    color={m.role === 'user' ? C.white : C.ink}
                    style={{ lineHeight: 23 }}
                  >
                    {m.text}
                  </T>
                </View>
                {m.proposal && (
                  <View
                    style={{
                      borderWidth: 1,
                      borderColor: C.line,
                      backgroundColor: C.redSoft,
                      borderRadius: RADIUS.control,
                      padding: 20,
                      gap: 15,
                    }}
                  >
                    <View style={S.between}>
                      <Icon name={m.proposal.icon} color={C.red} />
                      <Badge red>TRACKER PROPOSAL</Badge>
                    </View>
                    <T size={22} weight="600">
                      {m.proposal.name}
                    </T>
                    <T size={12} color={C.muted}>
                      {m.proposal.description}
                    </T>
                    {m.proposal.fields.map((f) => (
                      <View key={f.id} style={S.between}>
                        <T size={12}>{f.name}</T>
                        <T size={10} color={C.muted}>
                          {f.type}
                          {f.unit ? ` · ${f.unit}` : ''}
                        </T>
                      </View>
                    ))}
                    <Button
                      variant={m.applied ? 'secondary' : 'primary'}
                      icon={m.applied ? 'arrow-up-right' : 'plus'}
                      onPress={() => {
                        const t = m.proposal!;
                        if (m.applied) return go(`/tracker/${t.id}`);
                        update((s) => ({
                          ...s,
                          trackers: s.trackers.some((item) => item.id === t.id)
                            ? s.trackers
                            : [...s.trackers, t],
                          messages: s.messages.map((msg) =>
                            msg.id === m.id ? { ...msg, applied: true } : msg,
                          ),
                        }));
                        notify('Your tracker is ready. Make it yours.');
                      }}
                    >
                      {m.applied ? 'Open your tracker' : 'Add to my workspace'}
                    </Button>
                  </View>
                )}
              </View>
            </View>
          ))}
          {state.messages.length > 0 && <View style={{ height: 1, backgroundColor: C.line }} />}
          <View style={{ gap: 12 }}>
            <View
              style={{
                backgroundColor: C.bg,
                borderRadius: RADIUS.card,
                borderWidth: 1,
                borderColor: C.line,
                padding: 12,
                gap: 10,
              }}
            >
              <TextInput
                accessibilityLabel="Message your copilot"
                placeholder="I’d like to track…"
                placeholderTextColor={C.subtle}
                multiline
                value={prompt}
                onChangeText={setPrompt}
                style={{
                  minHeight: 62,
                  maxHeight: 180,
                  color: C.ink,
                  fontSize: 14,
                  padding: 4,
                  textAlignVertical: 'top',
                }}
              />
              <View style={S.between}>
                <View style={[S.row, { gap: 5 }]}>
                  <Icon name="lock" size={11} />
                  <T size={9} color={C.subtle}>
                    Stays on your device
                  </T>
                </View>
                <Button
                  small
                  disabled={busy || !prompt.trim()}
                  icon="arrow-up-right"
                  onPress={() => send()}
                >
                  {busy ? 'Working…' : 'Send'}
                </Button>
              </View>
            </View>
            <T size={10} color={C.subtle} style={{ textAlign: 'center' }}>
              Local templates and simple commands. Review each tracker before adding it.
            </T>
          </View>
        </Card>
        <View style={{ flex: width > 1200 ? 1 : undefined, gap: 18 }}>
          <Card style={{ gap: 16 }}>
            <Icon name="sparkles" color={C.red} size={20} />
            <T size={18} weight="600">
              Start with a little idea.
            </T>
            <T size={12} color={C.muted}>
              A few things your local copilot can help with.
            </T>
            {[
              'Track my reading',
              'Build a nutrition tracker',
              'Track swimming',
              'Summarize my day',
              'How much have I spent?',
              'How are my habits going?',
            ].map((p) => (
              <Button
                key={p}
                variant="secondary"
                small
                onPress={() => send(p)}
                icon="arrow-up-right"
                style={{ justifyContent: 'flex-start' }}
              >
                {p}
              </Button>
            ))}
          </Card>
        </View>
      </View>
    </View>
  );
}
