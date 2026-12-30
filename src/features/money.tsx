import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { useLife } from '@/data/store';
import type { Entry, LifeState } from '@/data/types';
import { moneyAmount, moneyMonth, monthlyBudgetError } from '@/data/money';
import { calendarDate, offsetDay } from '@/data/calendar';
import { dayKey, time } from '@/lib/format';
import {
  Button,
  Card,
  Field,
  IconButton,
  PageTitle,
  SectionTitle,
  Sheet,
  T,
  useTheme,
} from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
import { LogError } from '@/components/life/log-fields';
import { RADIUS } from '@/components/life/radius';
import { useGo, useQuickLog } from '@/components/life/shell';

type Filter = 'All' | 'Expenses' | 'Income';
type MoneySummary = ReturnType<typeof moneyMonth>;
const categoryIcon = (category?: string) =>
  ({
    'Food & drink': 'coffee',
    Groceries: 'leaf',
    Transport: 'arrow-up-right',
    Shopping: 'wallet',
    Subscriptions: 'layers',
    Health: 'heart',
    Salary: 'briefcase',
    Freelance: 'briefcase',
    Gift: 'heart',
  })[category || ''] || 'wallet';
const dateLabel = (date: string, today: string) =>
  date === today
    ? 'Today'
    : date === offsetDay(today, -1)
      ? 'Yesterday'
      : calendarDate(date).toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        });

export default function Money() {
  const { C, S } = useTheme();
  const { state, today } = useLife();
  const { width, fontScale } = useWindowDimensions();
  const log = useQuickLog();
  const [monthOffset, setMonthOffset] = useState(0);
  const [filter, setFilter] = useState<Filter>('All');
  const [filterOpen, setFilterOpen] = useState(false);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [limit, setLimit] = useState(20);
  const openBudget = useCallback(() => setBudgetOpen(true), []);
  const summary = useMemo(
    () => moneyMonth(state.entries, today, monthOffset),
    [state.entries, today, monthOffset],
  );
  const currency = state.profile.currency;
  const budget = state.profile.monthlyBudget;
  const remaining = Math.round((budget - summary.spent) * 100) / 100;
  const month = summary.start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const narrow = width / fontScale < 350;
  const stackAmounts =
    width / fontScale < 310 ||
    Math.max(
      moneyAmount(summary.income, currency).length,
      moneyAmount(summary.spent, currency).length,
    ) > 11;
  const transactions = summary.transactions.filter(
    (entry) => filter === 'All' || entry.kind === (filter === 'Income' ? 'income' : 'expense'),
  );
  const visible = transactions.slice(0, limit);
  const changeMonth = (delta: number) => {
    setMonthOffset((value) => value + delta);
    setLimit(20);
  };
  return (
    <View style={S.stack}>
      <PageTitle
        title="Money"
        subtitle="Your money, in view."
        headerSecondaryAction={{ icon: 'wallet', label: 'Monthly budget', onPress: openBudget }}
      />
      <Card style={{ padding: 20, gap: 22 }}>
        <View
          style={[
            S.between,
            {
              flexWrap: 'nowrap',
              flexDirection: width / fontScale < 400 ? 'column' : 'row',
              alignItems: width / fontScale < 400 ? 'flex-start' : 'center',
              gap: 8,
            },
          ]}
        >
          <View style={{ flex: width / fontScale < 400 ? undefined : 1, minWidth: 0, gap: 2 }}>
            <T size={15} weight="600">
              {month}
            </T>
          </View>
          <View
            style={[
              S.row,
              { flexShrink: 0, gap: 0, backgroundColor: C.bg, borderRadius: RADIUS.control },
            ]}
          >
            <IconButton
              name="chevron-left"
              label="Previous money month"
              onPress={() => changeMonth(-1)}
            />
            <IconButton
              name="calendar"
              label="Return to this month"
              color={monthOffset === 0 ? C.muted : C.red}
              onPress={() => {
                setMonthOffset(0);
                setLimit(20);
              }}
            />
            <IconButton
              name="chevron-right"
              label="Next money month"
              onPress={() => changeMonth(1)}
            />
          </View>
        </View>
        <View style={{ gap: 4 }}>
          <T size={10} weight="600" color={C.muted} style={{ letterSpacing: 1.6 }}>
            NET CASH FLOW
          </T>
          <T
            size={moneyAmount(summary.net, currency).length > 13 ? 28 : narrow ? 38 : 44}
            weight="700"
            color={summary.net < 0 ? C.red : C.ink}
            style={{ letterSpacing: -1.4, fontVariant: ['tabular-nums'] }}
          >
            {moneyAmount(summary.net, currency)}
          </T>
          <T size={12} color={C.muted}>
            Income minus expenses · {currency}
          </T>
        </View>
        <View
          style={{
            flexDirection: stackAmounts ? 'column' : 'row',
            borderTopWidth: 1,
            borderColor: C.line,
          }}
        >
          {(
            [
              { kind: 'income', label: 'Income', amount: summary.income, icon: 'arrow-down' },
              { kind: 'expense', label: 'Expenses', amount: summary.spent, icon: 'arrow-up-right' },
            ] as const
          ).map((item, index) => (
            <Pressable
              key={item.kind}
              accessibilityRole="button"
              accessibilityLabel={`Log ${item.kind}`}
              accessibilityHint={`${moneyAmount(item.amount, currency)} logged in ${month}. Add a transaction for today.`}
              onPress={() => {
                // New quick logs default to today, even when browsing an older month.
                setMonthOffset(0);
                setFilter('All');
                setLimit(20);
                log(item.kind);
              }}
              style={({ pressed }) => ({
                flex: stackAmounts ? undefined : 1,
                minWidth: 0,
                gap: 8,
                paddingTop: 16,
                paddingLeft: !stackAmounts && index === 1 ? 16 : 0,
                paddingRight: !stackAmounts && index === 0 ? 16 : 0,
                borderLeftWidth: !stackAmounts && index === 1 ? 1 : 0,
                borderColor: C.line,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <View style={[S.row, { gap: 6 }]}>
                <Icon
                  name={item.icon}
                  size={16}
                  color={item.kind === 'expense' ? C.red : C.muted}
                />
                <T size={12} color={C.muted} style={{ flex: 1 }}>
                  {item.label}
                </T>
                <Icon name="plus" size={14} color={C.muted} />
              </View>
              <T size={20} weight="600" style={{ fontVariant: ['tabular-nums'] }}>
                {moneyAmount(item.amount, currency)}
              </T>
            </Pressable>
          ))}
        </View>
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={budget > 0 ? 'Edit monthly budget' : 'Set monthly budget'}
        accessibilityHint={
          budget > 0
            ? `${moneyAmount(summary.spent, currency)} spent out of ${moneyAmount(budget, currency)}. ${remaining < 0 ? `${moneyAmount(-remaining, currency)} over budget.` : `${moneyAmount(remaining, currency)} remaining.`}`
            : 'Choose the spending limit used for each month.'
        }
        onPress={openBudget}
        style={({ pressed }) => [S.card, { gap: 13, opacity: pressed ? 0.7 : 1 }]}
      >
        <View style={[S.row, { gap: 12 }]}>
          <View style={{ flex: 1, gap: 3 }}>
            <T size={13} weight="600">
              {budget > 0 ? 'Monthly limit' : 'Give your spending a limit'}
            </T>
            <T size={12} color={C.muted}>
              {budget > 0
                ? `${moneyAmount(summary.spent, currency)} of ${moneyAmount(budget, currency)}`
                : 'Set a budget. Keep the bigger picture.'}
            </T>
          </View>
          <Icon name={budget > 0 ? 'edit' : 'plus'} size={18} color={C.muted} />
        </View>
        {budget > 0 && (
          <>
            <View
              accessible
              accessibilityLabel={`${Math.round((summary.spent / budget) * 100)} percent of monthly budget spent`}
              style={{ flexDirection: 'row', gap: 4, height: 6 }}
            >
              {Array.from({ length: 24 }, (_, index) => (
                <View
                  key={index}
                  style={{ flex: 1, backgroundColor: C.line, borderRadius: 1, overflow: 'hidden' }}
                >
                  <View
                    style={{
                      height: '100%',
                      width: `${Math.min(1, Math.max(0, (summary.spent / budget) * 24 - index)) * 100}%`,
                      backgroundColor: C.red,
                    }}
                  />
                </View>
              ))}
            </View>
            <T size={12} weight="600" color={remaining <= 0 ? C.red : C.ink}>
              {remaining < 0
                ? `${moneyAmount(-remaining, currency)} over budget`
                : remaining === 0
                  ? 'Monthly limit reached'
                  : `${moneyAmount(remaining, currency)} left to spend`}
            </T>
          </>
        )}
      </Pressable>

      <View style={{ gap: 8 }}>
        <View style={S.between}>
          <T size={18} weight="700" style={{ flex: 1 }}>
            Activity
          </T>
          <View style={[S.row, { gap: 2 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Filter transactions: ${filter}`}
              onPress={() => setFilterOpen(true)}
              style={({ pressed }) => [
                S.row,
                { gap: 5, minHeight: 44, paddingHorizontal: 8, opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <T size={12} weight="600" color={C.muted}>
                {filter}
              </T>
              <Icon name="chevron-down" size={14} color={C.muted} />
            </Pressable>
            <IconButton
              name="chart"
              label="View spending breakdown"
              onPress={() => setBreakdownOpen(true)}
            />
          </View>
        </View>
        {visible.length ? (
          <Card style={{ paddingHorizontal: 16, paddingVertical: 4 }}>
            {visible.map((entry, index) => (
              <React.Fragment key={entry.id}>
                {(index === 0 || dayKey(visible[index - 1].at) !== dayKey(entry.at)) && (
                  <T
                    size={11}
                    weight="600"
                    color={C.muted}
                    style={{ paddingTop: 16, paddingBottom: 2 }}
                  >
                    {dateLabel(dayKey(entry.at), today)}
                  </T>
                )}
                <TransactionRow
                  entry={entry}
                  currency={currency}
                  compact={narrow}
                  last={
                    index === visible.length - 1 ||
                    dayKey(visible[index + 1].at) !== dayKey(entry.at)
                  }
                />
              </React.Fragment>
            ))}
            {transactions.length > limit && (
              <Button variant="ghost" onPress={() => setLimit((value) => value + 20)}>
                {`Show more · ${transactions.length - limit} left`}
              </Button>
            )}
          </Card>
        ) : (
          <View style={{ paddingVertical: 26, paddingHorizontal: 6, gap: 12 }}>
            <View style={[S.row, { gap: 10 }]}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  backgroundColor: C.redSoft,
                  borderRadius: RADIUS.icon,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="wallet" size={17} color={C.red} />
              </View>
              <T size={16} weight="600" style={{ flex: 1 }}>
                {filter === 'All' ? 'A clear start.' : `No ${filter.toLowerCase()} here yet.`}
              </T>
            </View>
            <T size={13} color={C.muted}>
              {filter === 'All'
                ? 'Log what comes in and what goes out. Your month takes shape here.'
                : `No ${filter.toLowerCase()} logged in ${month}. Choose All to see your other transactions.`}
            </T>
          </View>
        )}
      </View>

      <Sheet visible={filterOpen} title="Show transactions" onClose={() => setFilterOpen(false)}>
        {(['All', 'Expenses', 'Income'] as const).map((item) => (
          <Pressable
            key={item}
            accessibilityRole="radio"
            accessibilityLabel={item}
            accessibilityState={{ checked: filter === item }}
            onPress={() => {
              setFilter(item);
              setLimit(20);
              setFilterOpen(false);
            }}
            style={[S.between, { minHeight: 52, borderBottomWidth: 1, borderColor: C.line }]}
          >
            <T weight="600">{item}</T>
            {filter === item && <Icon name="check" size={18} color={C.red} />}
          </Pressable>
        ))}
      </Sheet>
      <Sheet
        visible={breakdownOpen}
        title="Spending breakdown"
        subtitle={month}
        onClose={() => setBreakdownOpen(false)}
      >
        <SpendingBreakdown summary={summary} currency={currency} />
      </Sheet>
      {budgetOpen && <BudgetEditor onClose={() => setBudgetOpen(false)} />}
    </View>
  );
}

function TransactionRow({
  entry,
  currency,
  compact,
  last,
}: {
  entry: Entry;
  currency: LifeState['profile']['currency'];
  compact: boolean;
  last: boolean;
}) {
  const { C, S } = useTheme();
  const go = useGo();
  const income = entry.kind === 'income';
  const amount = `${income ? '+' : '−'}${moneyAmount(entry.amount || 0, currency)}`;
  const below = compact || amount.length > 13;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open transaction: ${entry.title}`}
      accessibilityHint={`${income ? 'Income' : 'Expense'}, ${moneyAmount(entry.amount || 0, currency)}, ${entry.category || 'Other'}. Opens transaction details.`}
      onPress={() => go(`/timeline?entry=${encodeURIComponent(entry.id)}`)}
      style={({ pressed }) => [
        S.row,
        {
          gap: 11,
          paddingVertical: 15,
          borderBottomWidth: last ? 0 : 1,
          borderColor: C.line,
          opacity: pressed ? 0.6 : 1,
        },
      ]}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: RADIUS.icon,
          backgroundColor: income ? C.bg : C.redSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={categoryIcon(entry.category)} size={17} color={income ? C.ink : C.red} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <T size={14} weight="600" lines={2}>
          {entry.title}
        </T>
        <T size={11} color={C.muted} lines={2}>
          {entry.category || (income ? 'Income' : 'Other')} · {time(entry.at)}
        </T>
        {below && (
          <T
            size={15}
            weight="600"
            color={income ? C.ink : C.red}
            style={{ paddingTop: 3, fontVariant: ['tabular-nums'] }}
          >
            {amount}
          </T>
        )}
      </View>
      {!below && (
        <T
          size={14}
          weight="600"
          color={income ? C.ink : C.red}
          style={{ maxWidth: '48%', fontVariant: ['tabular-nums'] }}
        >
          {amount}
        </T>
      )}
    </Pressable>
  );
}

function SpendingBreakdown({
  summary,
  currency,
}: {
  summary: MoneySummary;
  currency: LifeState['profile']['currency'];
}) {
  const { C, S } = useTheme();
  const peak = summary.days.reduce(
    (highest, day) => (day.amount > highest.amount ? day : highest),
    summary.days[0],
  );
  return summary.spent > 0 ? (
    <>
      <View style={{ gap: 3 }}>
        <T size={12} color={C.muted}>
          Total expenses
        </T>
        <T size={32} weight="700" style={{ fontVariant: ['tabular-nums'] }}>
          {moneyAmount(summary.spent, currency)}
        </T>
      </View>
      <View style={{ gap: 10 }}>
        <T size={13} weight="600">
          Daily rhythm
        </T>
        <View
          accessible
          accessibilityLabel={`Daily spending. Highest day: ${calendarDate(peak.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${moneyAmount(peak.amount, currency)}.`}
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 3,
            height: 90,
            borderBottomWidth: 1,
            borderColor: C.line,
          }}
        >
          {summary.days.map((day) => (
            <View
              key={day.date}
              style={{
                flex: 1,
                height: day.amount ? Math.max(3, (day.amount / peak.amount) * 88) : 0,
                backgroundColor: C.red,
                opacity: day.date === peak.date ? 1 : 0.45,
              }}
            />
          ))}
        </View>
        <View style={S.between}>
          <T size={10} color={C.muted}>
            1 {summary.start.toLocaleDateString('en-US', { month: 'short' })}
          </T>
          <T size={10} color={C.muted}>
            {summary.days.length}
          </T>
        </View>
        <T size={12} color={C.muted}>
          Biggest day:{' '}
          {calendarDate(peak.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}{' '}
          · {moneyAmount(peak.amount, currency)}
        </T>
      </View>
      <SectionTitle title="Where it went" />
      {summary.categories.map((category) => (
        <View key={category.name} style={{ gap: 10 }}>
          <View style={[S.row, { gap: 10, flexWrap: 'wrap' }]}>
            <Icon name={categoryIcon(category.name)} size={17} color={C.muted} />
            <T size={13} style={{ flex: 1, minWidth: 80 }}>
              {category.name}
            </T>
            <T size={13} weight="600">
              {moneyAmount(category.amount, currency)}
            </T>
            <T size={11} color={C.muted}>
              {Math.round((category.amount / summary.spent) * 100)}%
            </T>
          </View>
          <View style={{ height: 3, backgroundColor: C.line }}>
            <View
              style={{
                height: 3,
                width: `${(category.amount / summary.spent) * 100}%`,
                backgroundColor: C.red,
              }}
            />
          </View>
        </View>
      ))}
    </>
  ) : (
    <View style={{ gap: 8, paddingVertical: 14 }}>
      <T size={17} weight="600">
        Nothing spent. Nothing to chart.
      </T>
      <T color={C.muted}>
        Your daily spending and category breakdown appear here once you log an expense in this
        month.
      </T>
    </View>
  );
}

function BudgetEditor({ onClose }: { onClose: () => void }) {
  const { C } = useTheme();
  const { state, update, notify } = useLife();
  const [value, setValue] = useState(
    state.profile.monthlyBudget ? String(state.profile.monthlyBudget) : '',
  );
  const [error, setError] = useState('');
  const save = () => {
    const issue = monthlyBudgetError(value);
    if (issue) return setError(issue);
    update((current) => ({
      ...current,
      profile: { ...current.profile, monthlyBudget: Number(value) },
    }));
    notify(Number(value) === 0 ? 'Monthly limit removed' : 'Monthly limit saved');
    onClose();
  };
  return (
    <Sheet
      visible
      title="Monthly budget"
      subtitle="A limit that fits your life."
      onClose={onClose}
      footer={
        <View style={{ gap: 12 }}>
          <LogError message={error} />
          <Button onPress={save}>Save budget</Button>
        </View>
      }
    >
      <Field
        label={`Monthly limit (${state.profile.currency})`}
        value={value}
        onChangeText={(text) => {
          setValue(text);
          setError('');
        }}
        keyboardType="decimal-pad"
        placeholder="0"
        maxLength={16}
      />
      <T size={13} color={C.muted}>
        Applies to every month. Enter 0 to turn the limit off. Your transactions stay as they are.
      </T>
    </Sheet>
  );
}
