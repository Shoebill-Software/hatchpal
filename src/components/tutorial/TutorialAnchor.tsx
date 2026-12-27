import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';

import type { TutorialTargetId } from '@/constants/tutorial';

import { sameTutorialRect, type TutorialRect } from './spotlightGeometry';

export type TutorialAnchorMap = Partial<Record<TutorialTargetId, TutorialRect>>;

type MeasureHost = {
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void;
};

type TutorialAnchorApi = {
  registerAnchor: (id: TutorialTargetId, rect: TutorialRect) => void;
  clearAnchor: (id: TutorialTargetId) => void;
  registerMeasurer: (id: TutorialTargetId, measure: () => void) => void;
  unregisterMeasurer: (id: TutorialTargetId, measure: () => void) => void;
  remeasureAnchors: () => void;
};

const AnchorApiContext = createContext<TutorialAnchorApi | null>(null);
const AnchorMapContext = createContext<TutorialAnchorMap>({});

export function TutorialAnchorProvider({ children }: { children: ReactNode }) {
  const [anchors, setAnchors] = useState<TutorialAnchorMap>({});
  const measurers = useRef(new Map<TutorialTargetId, () => void>());

  const registerAnchor = useCallback((id: TutorialTargetId, rect: TutorialRect) => {
    setAnchors((current) => {
      const previous = current[id];
      if (previous && sameTutorialRect(previous, rect)) {
        return current;
      }
      return { ...current, [id]: rect };
    });
  }, [setAnchors]);

  const clearAnchor = useCallback((id: TutorialTargetId) => {
    setAnchors((current) => {
      if (current[id] == null) {
        return current;
      }
      const next = { ...current };
      delete next[id];
      return next;
    });
  }, [setAnchors]);

  const registerMeasurer = useCallback((id: TutorialTargetId, measure: () => void) => {
    measurers.current.set(id, measure);
  }, []);

  const unregisterMeasurer = useCallback((id: TutorialTargetId, measure: () => void) => {
    if (measurers.current.get(id) !== measure) {
      return;
    }
    measurers.current.delete(id);
    setAnchors((current) => {
      if (current[id] == null) {
        return current;
      }
      const next = { ...current };
      delete next[id];
      return next;
    });
  }, []);

  const remeasureAnchors = useCallback(() => {
    measurers.current.forEach((measure) => {
      measure();
    });
  }, []);

  const api = useMemo<TutorialAnchorApi>(
    () => ({
      registerAnchor,
      clearAnchor,
      registerMeasurer,
      unregisterMeasurer,
      remeasureAnchors,
    }),
    [clearAnchor, registerAnchor, registerMeasurer, remeasureAnchors, unregisterMeasurer]
  );

  return (
    <AnchorApiContext.Provider value={api}>
      <AnchorMapContext.Provider value={anchors}>{children}</AnchorMapContext.Provider>
    </AnchorApiContext.Provider>
  );
}

export function useTutorialAnchors(): TutorialAnchorMap {
  return useContext(AnchorMapContext);
}

export function useTutorialRemeasure(): () => void {
  const api = useContext(AnchorApiContext);
  return useCallback(() => {
    api?.remeasureAnchors();
  }, [api]);
}

export function useTutorialAnchor(targetId: TutorialTargetId | null): {
  ref: RefObject<ComponentRef<typeof View> | null>;
  onLayout: () => void;
} {
  const api = useContext(AnchorApiContext);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const targetRef = useRef(targetId);
  const apiRef = useRef(api);
  useLayoutEffect(() => {
    targetRef.current = targetId;
    apiRef.current = api;
    return () => { targetRef.current = null; };
  }, [api, targetId]);

  const publish = useCallback(() => {
    const id = targetRef.current;
    const currentApi = apiRef.current;
    const host = asMeasureHost(ref.current);
    if (!id || !currentApi || !host) {
      return;
    }
    host.measureInWindow((pageX, pageY, width, height) => {
      if (targetRef.current !== id) {
        return;
      }
      if (width < 1 || height < 1 || !Number.isFinite(pageX) || !Number.isFinite(pageY)) {
        return;
      }
      currentApi.registerAnchor(id, { x: pageX, y: pageY, width, height, pageX, pageY });
    });
  }, []);

  useEffect(() => {
    if (!targetId || !api) {
      return;
    }
    api.registerMeasurer(targetId, publish);
    const frame = requestAnimationFrame(publish);
    return () => {
      cancelAnimationFrame(frame);
      api.unregisterMeasurer(targetId, publish);
    };
  }, [api, publish, targetId]);

  const { width, height } = useWindowDimensions();
  useEffect(() => {
    if (!targetId) {
      return;
    }
    const frame = requestAnimationFrame(publish);
    return () => cancelAnimationFrame(frame);
  }, [height, publish, targetId, width]);

  return { ref, onLayout: publish };
}

export function TutorialAnchor({
  targetId,
  children,
  style,
}: {
  targetId: TutorialTargetId;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { ref, onLayout } = useTutorialAnchor(targetId);
  return (
    <View ref={ref} collapsable={false} onLayout={onLayout} style={style}>
      {children}
    </View>
  );
}

function asMeasureHost(node: ComponentRef<typeof View> | null): MeasureHost | null {
  if (node == null || typeof node !== 'object' || !('measureInWindow' in node)) {
    return null;
  }
  const candidate = node as { measureInWindow?: MeasureHost['measureInWindow'] };
  if (typeof candidate.measureInWindow !== 'function') {
    return null;
  }
  return { measureInWindow: candidate.measureInWindow.bind(candidate) };
}
