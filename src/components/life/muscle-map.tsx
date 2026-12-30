import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { createAnatomyRenderer, type AnatomyRenderer } from '@/lib/anatomy-renderer';
import type { AnatomyCamera } from '@/lib/anatomy-camera';
import { muscleLabel } from '@/data/muscles';
import { T, useTheme } from './ui';

function Unavailable() {
  const { C } = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 28, gap: 8 }}>
      <T color={C.ink} size={17} weight="600">
        3D view unavailable
      </T>
      <T color={C.muted} size={13}>
        Use the muscle selector below to explore exercises and create your own.
      </T>
    </View>
  );
}
class AnatomyBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Unavailable /> : this.props.children;
  }
}
export function MuscleMap(props: {
  selected: string;
  camera: AnatomyCamera;
  onSelect: (id: string) => void;
  height: number;
}) {
  return (
    <AnatomyBoundary>
      <Model {...props} />
    </AnatomyBoundary>
  );
}
function Model({
  selected,
  camera,
  onSelect,
  height,
}: {
  selected: string;
  camera: AnatomyCamera;
  onSelect: (id: string) => void;
  height: number;
}) {
  const { C, isDark } = useTheme();
  const appearance = useMemo(
    () => ({ background: C.bg, accent: C.red, dark: isDark }),
    [C.bg, C.red, isDark],
  );
  const renderer = useRef<AnatomyRenderer | null>(null);
  const mounted = useRef(true);
  const latest = useRef({ camera, selected, onSelect, appearance });
  useEffect(() => {
    latest.current = { camera, selected, onSelect, appearance };
  }, [camera, selected, onSelect, appearance]);
  const reduced = useRef(false);
  const touch = useRef<{ x: number; y: number; time: number } | null>(null);
  const layout = useRef({ width: 1, height });
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => {
    mounted.current = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      reduced.current = value;
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      reduced.current = value;
      if (value) renderer.current?.update(latest.current.camera, latest.current.selected, true);
    });
    return () => {
      mounted.current = false;
      subscription.remove();
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);
  useEffect(() => {
    renderer.current?.update(camera, selected, reduced.current);
  }, [camera, selected]);
  useEffect(() => {
    renderer.current?.setAppearance(appearance);
  }, [appearance]);
  const create = async (gl: ExpoWebGLRenderingContext) => {
    try {
      const instance = await createAnatomyRenderer(
        gl,
        latest.current.camera,
        latest.current.selected,
        latest.current.appearance,
      );
      if (!mounted.current) {
        instance.dispose();
        return;
      }
      renderer.current?.dispose();
      renderer.current = instance;
      instance.setAppearance(latest.current.appearance);
      setStatus('ready');
    } catch (error) {
      console.warn('Anatomy renderer unavailable', error);
      if (mounted.current) setStatus('failed');
    }
  };
  return (
    <View
      testID="anatomy-viewer"
      accessibilityLabel={`3D anatomy, ${camera.view} view, ${muscleLabel(selected) || 'muscle'} selected`}
      style={{ height, width: '100%', backgroundColor: C.bg, overflow: 'hidden' }}
      onLayout={(event) => {
        layout.current = event.nativeEvent.layout;
        requestAnimationFrame(() => renderer.current?.redraw());
      }}
    >
      {status !== 'failed' && (
        <GLView
          style={{ flex: 1 }}
          onContextCreate={create}
          msaaSamples={0}
          onTouchStart={(event) => {
            const e = event.nativeEvent;
            touch.current = { x: e.pageX, y: e.pageY, time: Date.now() };
          }}
          onTouchEnd={(event) => {
            const e = event.nativeEvent,
              start = touch.current;
            touch.current = null;
            if (
              !start ||
              Date.now() - start.time > 650 ||
              Math.hypot(e.pageX - start.x, e.pageY - start.y) > 10
            )
              return;
            const id = renderer.current?.pick(
              e.locationX / layout.current.width,
              e.locationY / layout.current.height,
            );
            if (id) latest.current.onSelect(id);
          }}
          // RN Web maps mouse clicks separately from touch; keyboard access is in the selector.
          {...(Platform.OS === 'web'
            ? {
                onClick: (event: GestureResponderEvent) => {
                  const e = event.nativeEvent as unknown as MouseEvent;
                  const id = renderer.current?.pick(
                    e.offsetX / layout.current.width,
                    e.offsetY / layout.current.height,
                  );
                  if (id) latest.current.onSelect(id);
                },
              }
            : {})}
        />
      )}
      {status === 'loading' && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          <ActivityIndicator color={C.red} />
          <T size={12} color={C.muted}>
            Loading anatomy
          </T>
        </View>
      )}
      {status === 'failed' && <Unavailable />}
    </View>
  );
}
