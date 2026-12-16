import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { PrefLeaf } from '@weasel-js/prefs';
import { useKitSetting } from '@weasel-js/react';
import { startThresholdDrag, type ThresholdDragHandle } from '@weasel-js/routing';
import { isPrimaryPress } from '@weasel-js/gestures';
import { DragGhost, type LeafRenderer } from '@weasel-js/ui';
import { GHOST_WIDTH, NodeGhost } from '../PrefSchemaEditor/NodeGhost';
import s from './KindEditor.module.css';

/**
 * The sample as a schema editor drags it: its ghost at rest, and picked up to follow the pointer as it does over a
 * live preview.
 */
export function GhostSurface({ leaf, renderers }: { leaf: PrefLeaf; renderers?: Record<string, LeafRenderer> }) {
  const stage = useRef<HTMLDivElement | null>(null);
  const [at, setAt] = useState<{ left: number; top: number; width: number } | null>(null);
  const drag = useRef<ThresholdDragHandle | null>(null);
  const dragPx = useKitSetting('gestures.dragPx');
  useEffect(() => () => { drag.current?.cancel(); }, []);
  const onPointerDown = (e: ReactPointerEvent) => {
    if (!stage.current || drag.current || !isPrimaryPress(e)) return;
    const end = () => { drag.current = null; setAt(null); };
    // Offset from the pointer, as the preview's ghost is, so what is under it stays visible.
    const follow = (ev: PointerEvent) => setAt({ left: ev.clientX + 10, top: ev.clientY + 10, width: GHOST_WIDTH.node });
    drag.current = startThresholdDrag(e, { origin: stage.current, threshold: dragPx, onStart: follow, onMove: follow, onEnd: end, onClick: end, onCancel: end });
  };
  return (
    <div ref={stage} className={s.ghostStage}>
      <div className={s.ghostHandle} onPointerDown={onPointerDown} data-dragging={at ? '' : undefined}>
        <NodeGhost node={leaf} renderers={renderers} />
      </div>
      {at && stage.current && <DragGhost at={at} from={stage.current}><NodeGhost node={leaf} renderers={renderers} /></DragGhost>}
    </div>
  );
}
