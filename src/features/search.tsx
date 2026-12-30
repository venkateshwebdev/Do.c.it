import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useLife } from '@/data/store';
import { commandCatalog, searchCommands, type Command } from '@/data/commands';
import { useCommands } from '@/components/life/commands';
import { Field, IconButton, PageTitle, T, useTheme } from '@/components/life/ui';
import { SectionTabs } from '@/components/life/section-tabs';
import { Icon } from '@/components/life/icon';

export default function Search() {
  const { C, S } = useTheme();
  const { state } = useLife();
  const { executeCommand } = useCommands();
  const { fontScale } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('All');
  const [active, setActive] = useState(0);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const list = useRef<FlatList<Command>>(null);
  const catalog = useMemo(() => commandCatalog(state), [state]);
  const results = useMemo(() => searchCommands(catalog, query, group), [catalog, query, group]);
  const selected = Math.min(active, Math.max(0, results.length - 1));
  const rowHeight = Math.max(76, Math.ceil(56 * fontScale + 24));
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'web') return;
      const focus = () => input.current?.focus();
      focus();
      window.addEventListener('docit:search-focus', focus);
      return () => window.removeEventListener('docit:search-focus', focus);
    }, []),
  );
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'web') return;
      const keys = (event: KeyboardEvent) => {
        // Do not intercept typing or buttons in quick-log sheets opened from a result.
        if (
          !input.current?.isFocused() ||
          event.isComposing ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey
        )
          return;
        if (event.key === 'Escape') {
          event.preventDefault();
          input.current?.blur();
        } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && results.length) {
          event.preventDefault();
          const next =
            (selected + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
          setActive(next);
          list.current?.scrollToIndex({ index: next, viewPosition: 0.5, animated: false });
        } else if (event.key === 'Enter' && results[selected]) {
          event.preventDefault();
          event.stopPropagation();
          executeCommand(results[selected]);
        }
      };
      window.addEventListener('keydown', keys, true);
      return () => {
        window.removeEventListener('keydown', keys, true);
      };
    }, [executeCommand, results, selected]),
  );
  const resetSelection = () => {
    setActive(0);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, minHeight: 0, gap: 16 }}
    >
      <PageTitle title="Search" subtitle="Every page, action, and saved record." />
      <View style={[S.row, { gap: 8, flexWrap: 'nowrap' }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Field
            ref={input}
            accessibilityLabel="Search the whole app"
            placeholder="Search pages, actions, records…"
            value={query}
            onChangeText={(value) => {
              setQuery(value);
              resetSelection();
            }}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            onSubmitEditing={
              Platform.OS === 'web'
                ? undefined
                : () => results[selected] && executeCommand(results[selected])
            }
          />
        </View>
        <IconButton
          name="close"
          label="Clear search"
          onPress={() => {
            setQuery('');
            resetSelection();
            input.current?.focus();
          }}
        />
      </View>
      <SectionTabs
        options={['All', 'Pages', 'Actions', 'Records']}
        value={group}
        onChange={(value) => {
          setGroup(value);
          resetSelection();
        }}
      />
      <T size={12} color={C.muted}>
        {results.length} {results.length === 1 ? 'result' : 'results'}
        {query.trim() ? ` for “${query.trim()}”` : ' across your app'}
      </T>
      <FlatList
        ref={list}
        data={results}
        extraData={selected}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        getItemLayout={(_, index) => ({ length: rowHeight, offset: rowHeight * index, index })}
        initialNumToRender={12}
        style={{ flex: 1, minHeight: 0 }}
        ListEmptyComponent={
          <View style={{ paddingVertical: 28, gap: 8 }}>
            <T weight="600">No matches</T>
            <T size={13} color={C.muted}>
              Try another word or choose All to search every category.
            </T>
          </View>
        }
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.title}, ${item.group}, ${item.subtitle}`}
            accessibilityState={{ selected: index === selected }}
            onPress={() => executeCommand(item)}
            style={({ pressed }) => ({
              height: rowHeight,
              paddingHorizontal: 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              borderBottomWidth: 1,
              borderBottomColor: C.line,
              backgroundColor: pressed || index === selected ? C.redSoft : 'transparent',
            })}
          >
            <Icon name={item.icon} size={22} color={index === selected ? C.red : C.muted} />
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <T size={15} weight="600" lines={1}>
                {item.title}
              </T>
              <T size={12} color={C.muted} lines={1}>
                {item.group} · {item.subtitle}
              </T>
            </View>
            <Icon name="arrow-up-right" size={16} color={C.muted} />
          </Pressable>
        )}
      />
      {Platform.OS === 'web' && (
        <T size={11} color={C.muted}>
          ⌘ / Ctrl K to search · ↑ ↓ to choose · Enter to open
        </T>
      )}
    </KeyboardAvoidingView>
  );
}
