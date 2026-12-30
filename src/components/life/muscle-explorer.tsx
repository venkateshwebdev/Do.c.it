import { RADIUS } from './radius';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import type { Exercise } from '@/data/types';
import { muscleTarget, targetsMuscle } from '@/data/muscles';
import { anatomyCamera, standardCamera, type AnatomyView } from '@/lib/anatomy-camera';
import { MuscleMap } from './muscle-map';
import { MuscleSelector } from './muscle-selector';
import { Button, Label, Sheet, T, useTheme } from './ui';
import { Icon } from './icon';
const regions = [
  ['Chest', 'pec-major'],
  ['Shoulders', 'lateral-deltoid'],
  ['Back', 'latissimus-dorsi'],
  ['Arms', 'biceps-brachii'],
  ['Core', 'rectus-abdominis'],
  ['Legs', 'rectus-femoris'],
];
export function MuscleExplorer({
  selected,
  exercises,
  onSelect,
  onExplore,
  onCreate,
}: {
  selected: string;
  exercises: Exercise[];
  onSelect: (id: string) => void;
  onExplore: (id: string) => void;
  onCreate: (id: string) => void;
}) {
  const { C, S } = useTheme();
  const [camera, setCamera] = useState(() => standardCamera('front'));
  const [choosing, setChoosing] = useState(false);
  const [credits, setCredits] = useState(false);
  const target = muscleTarget(selected)!;
  const count = exercises.filter((e) => targetsMuscle(e, selected)).length;
  const select = (id: string) => {
    onSelect(id);
    setCamera(anatomyCamera(id));
  };
  return (
    <View style={{ gap: 16 }}>
      <View style={[S.between, { gap: 12 }]}>
        <View style={{ gap: 4, flex: 1 }}>
          <Label>Train with intention</Label>
          <T size={22} weight="700">
            Muscle atlas
          </T>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Anatomy model credits"
          onPress={() => setCredits(true)}
          style={{ minWidth: 44, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' }}
        >
          <T size={11} color={C.muted}>
            3D / 32
          </T>
        </Pressable>
      </View>
      <View style={{ backgroundColor: C.bg, borderRadius: RADIUS.control, overflow: 'hidden' }}>
        <View style={[S.row, { paddingHorizontal: 16, borderBottomWidth: 1, borderColor: C.line }]}>
          {(['front', 'side', 'back'] as AnatomyView[]).map((view) => (
            <Pressable
              key={view}
              accessibilityRole="tab"
              accessibilityLabel={`${view[0].toUpperCase() + view.slice(1)} view`}
              accessibilityState={{ selected: camera.view === view }}
              onPress={() => setCamera(standardCamera(view))}
              style={{
                flex: 1,
                minHeight: 48,
                alignItems: 'center',
                justifyContent: 'center',
                borderBottomWidth: 2,
                borderColor: camera.view === view ? C.red : 'transparent',
              }}
            >
              <T size={12} weight="600" color={camera.view === view ? C.ink : C.muted}>
                {view[0].toUpperCase() + view.slice(1)}
              </T>
            </Pressable>
          ))}
        </View>
        <MuscleMap selected={selected} camera={camera} onSelect={select} height={390} />
        <View pointerEvents="none" style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
          <T size={11} color={C.muted}>
            {selected === 'erector-spinae'
              ? 'Cutaway · Surface back muscles hidden'
              : 'Tap a muscle · The view follows your selection'}
          </T>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 8 }}
        >
          {regions.map(([name, id]) => (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={`Focus ${name.toLowerCase()}`}
              onPress={() => select(id)}
              style={{
                minHeight: 48,
                paddingHorizontal: 12,
                justifyContent: 'center',
                borderTopWidth: 1,
                borderColor: C.line,
              }}
            >
              <T size={12} weight="600" color={selected === id ? C.red : C.ink}>
                {name}
              </T>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose a muscle"
        onPress={() => setChoosing(true)}
        style={[
          S.between,
          { minHeight: 64, gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderColor: C.line },
        ]}
      >
        <View style={{ flex: 1, gap: 5 }} accessibilityLiveRegion="polite">
          <T size={19} weight="700">
            {target.gymName}
          </T>
          <T size={12} color={C.muted}>
            {target.gymName === target.name ? target.location : `(${target.name})`} · {count}{' '}
            {count === 1 ? 'exercise' : 'exercises'}
          </T>
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Icon name="sliders" size={18} color={C.red} />
          <T size={10} color={C.muted}>
            Change
          </T>
        </View>
      </Pressable>
      <View style={{ gap: 8 }}>
        <Button
          icon="arrow-right"
          label={`Explore ${count} exercises`}
          onPress={() => onExplore(selected)}
        >
          Explore {count} exercises
        </Button>
        <Button
          small
          variant="ghost"
          icon="plus"
          label="Create an exercise for this muscle"
          onPress={() => onCreate(selected)}
        >
          Create an exercise for this muscle
        </Button>
      </View>
      <Sheet
        visible={choosing}
        onClose={() => setChoosing(false)}
        title="Choose a muscle"
        subtitle="32 specific targets. The body turns to show your selection."
      >
        <MuscleSelector
          selected={[selected]}
          onSelect={(id) => {
            select(id);
            setChoosing(false);
          }}
        />
      </Sheet>
      <Sheet
        visible={credits}
        onClose={() => setCredits(false)}
        title="Anatomy model"
        subtitle="Real anatomical geometry, adapted for training."
      >
        <T size={14}>
          Écorché, licensed CC BY-SA 4.0. Based on BodyParts3D, © The Database Center for Life
          Science (CC BY 4.0), and Z-Anatomy by Gauthier Kervyn (CC BY-SA 4.0).
        </T>
        <T size={13} color={C.muted}>
          Docit reduces mesh detail for mobile, applies a monochrome material, and maps 32 training
          targets. The modified mesh remains CC BY-SA 4.0. Some deeper structures are covered by
          surface muscles; the selector always gives access to every training target.
        </T>
        <Button
          variant="secondary"
          onPress={() => Linking.openURL('https://github.com/Charleeh/ecorche')}
        >
          Model source & attribution
        </Button>
        <Button
          variant="ghost"
          onPress={() => Linking.openURL('https://creativecommons.org/licenses/by-sa/4.0/')}
        >
          Read the mesh licence
        </Button>
      </Sheet>
    </View>
  );
}
