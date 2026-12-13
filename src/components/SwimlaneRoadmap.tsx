import * as React from 'react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  ComputedStepNode,
  Phase,
  SwimlaneLane,
  SwimlaneMilestone,
  SwimlaneOwnerRole,
} from '../types/dataContract';
import {
  CRITICAL_PATH_STEP_ID_SET,
  META,
  PHASES,
  SWIMLANE_CONFIG,
  formatIsoDateShort,
  subtractCalendarDaysUtc,
} from '../data/roadmapGraph';
import {
  getMiniStepCode,
  getMiniStepCopy,
  getParentStepCopy,
} from '../data/uxCopy';

export interface SwimlaneRoadmapProps {
  steps: ComputedStepNode[];
  activeStepId: string;
  waitingStepIds?: readonly string[];
  onSelectUnlockedStep: (stepId: string) => void;
  onOpenLockedStep: (stepId: string) => void;
}

// ============================================================================
// 1. Thin-Stroke SF-Style Geometric SVG Icons (Zero External Dependencies)
// ============================================================================

function OwnerRoleIcon({
  role,
  className = 'w-3.5 h-3.5 shrink-0',
}: {
  role: SwimlaneOwnerRole;
  className?: string;
}): React.JSX.Element {
  switch (role) {
    case 'Homebuyer':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20c0-3.87 3.13-7 7-7s7 3.13 7 7" />
        </svg>
      );
    case 'Housing Counselor':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M22 10 12 5 2 10l10 5 10-5Z" />
          <path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5" />
          <path d="M22 10v6" />
        </svg>
      );
    case 'Lender':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M3 21h18" />
          <path d="M4 10h16" />
          <path d="M12 3 3 10h18L12 3Z" />
          <path d="M6 10v8" />
          <path d="M10 10v8" />
          <path d="M14 10v8" />
          <path d="M18 10v8" />
        </svg>
      );
    case 'Howard County DHCD':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <rect x="4" y="3" width="12" height="18" rx="1.75" />
          <path d="M16 9h3a1 1 0 0 1 1 1v11h-4" />
          <path d="M8 7h4" />
          <path d="M8 11h4" />
          <path d="M8 15h4" />
          <path d="M10 21v-3" />
        </svg>
      );
    case 'Maryland MMP / State':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'Realtor & Title':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <circle cx="8" cy="15" r="4.5" />
          <path d="m11.3 11.7 9.2-9.2" />
          <path d="m17 6 3 3" />
          <path d="m19.5 3.5 2 2" />
        </svg>
      );
  }
}

function CheckIcon({
  className = 'w-3.5 h-3.5 shrink-0',
}: {
  className?: string;
}): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="m4.5 10.5 3.6 3.6 7.4-8.2" />
    </svg>
  );
}

function LockIcon({
  className = 'w-3.5 h-3.5 shrink-0',
}: {
  className?: string;
}): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="4.5" y="9" width="11" height="7.75" rx="2.25" />
      <path d="M6.85 9V6.5a3.15 3.15 0 0 1 6.3 0V9" />
    </svg>
  );
}

function ParallelIcon({
  className = 'w-3 h-3 shrink-0',
}: {
  className?: string;
}): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5.25 13V3.25" />
      <path d="m3 5.5 2.25-2.25L7.5 5.5" />
      <path d="M10.75 13V3.25" />
      <path d="M8.5 5.5 10.75 3.25 13 5.5" />
    </svg>
  );
}

function FlagGateIcon({
  className = 'w-3.5 h-3.5 shrink-0',
}: {
  className?: string;
}): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4.5 17.25V3.5" />
      <path d="M4.5 4h10.25l-2.1 3.5 2.1 3.5H4.5" />
    </svg>
  );
}

function CalendarIcon({
  className = 'w-3.5 h-3.5 shrink-0',
}: {
  className?: string;
}): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.75" y="3.75" width="14.5" height="13.5" rx="2.5" />
      <path d="M6.5 2.25v3" />
      <path d="M13.5 2.25v3" />
      <path d="M2.75 7.75h14.5" />
    </svg>
  );
}

// ============================================================================
// 2. Smooth Curved Cubic-Bezier SVG Dependency Engine
// ============================================================================

interface NodeBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  phaseOrder: number;
  laneIndex: number;
}

interface DependencyEdgeSpec {
  id: string;
  fromId: string;
  toId: string;
  isSatisfied: boolean;
  isCritical: boolean;
}

interface RenderedDependencyEdge extends DependencyEdgeSpec {
  pathD: string;
  arrowD: string;
}

function buildArrowheadChevron(
  tipX: number,
  tipY: number,
  direction: 'right' | 'left' | 'down'
): string {
  if (direction === 'down') {
    return `M ${(tipX - 3.4).toFixed(1)} ${(tipY - 5.4).toFixed(1)} L ${tipX.toFixed(1)} ${tipY.toFixed(1)} L ${(tipX + 3.4).toFixed(1)} ${(tipY - 5.4).toFixed(1)}`;
  }
  if (direction === 'left') {
    return `M ${(tipX + 5.4).toFixed(1)} ${(tipY - 3.4).toFixed(1)} L ${tipX.toFixed(1)} ${tipY.toFixed(1)} L ${(tipX + 5.4).toFixed(1)} ${(tipY + 3.4).toFixed(1)}`;
  }
  return `M ${(tipX - 5.4).toFixed(1)} ${(tipY - 3.4).toFixed(1)} L ${tipX.toFixed(1)} ${tipY.toFixed(1)} L ${(tipX - 5.4).toFixed(1)} ${(tipY + 3.4).toFixed(1)}`;
}

function isDirectlyStackedWithoutObstacle(
  srcId: string,
  dstId: string,
  src: NodeBox,
  dst: NodeBox,
  boxes: ReadonlyMap<string, NodeBox>
): boolean {
  if (src.phaseOrder !== dst.phaseOrder || src.laneIndex !== dst.laneIndex) {
    return false;
  }
  if (dst.top <= src.bottom - 2) {
    return false;
  }
  for (const [stepId, box] of boxes.entries()) {
    if (stepId === srcId || stepId === dstId) {
      continue;
    }
    if (box.phaseOrder !== src.phaseOrder) {
      continue;
    }
    if (box.bottom > src.bottom + 2 && box.top < dst.top - 2) {
      return false;
    }
  }
  return true;
}

function computeCurvedBezierEdges(
  edgeSpecs: readonly DependencyEdgeSpec[],
  boxes: ReadonlyMap<string, NodeBox>
): RenderedDependencyEdge[] {
  const directVerticalIds = new Set<string>();
  const sameColArcByPhase = new Map<number, DependencyEdgeSpec[]>();

  for (const edge of edgeSpecs) {
    const src = boxes.get(edge.fromId);
    const dst = boxes.get(edge.toId);
    if (!src || !dst) {
      continue;
    }
    if (
      isDirectlyStackedWithoutObstacle(edge.fromId, edge.toId, src, dst, boxes)
    ) {
      directVerticalIds.add(edge.id);
    } else if (src.phaseOrder === dst.phaseOrder) {
      const list = sameColArcByPhase.get(src.phaseOrder) ?? [];
      list.push(edge);
      sameColArcByPhase.set(src.phaseOrder, list);
    }
  }

  // Spread outgoing right-edge ports and incoming left/right ports smoothly
  const outgoingRightByNode = new Map<string, DependencyEdgeSpec[]>();
  const incomingLeftByNode = new Map<string, DependencyEdgeSpec[]>();
  const incomingRightByNode = new Map<string, DependencyEdgeSpec[]>();

  for (const edge of edgeSpecs) {
    if (directVerticalIds.has(edge.id)) {
      continue;
    }
    const src = boxes.get(edge.fromId);
    const dst = boxes.get(edge.toId);
    if (!src || !dst) {
      continue;
    }

    const outList = outgoingRightByNode.get(edge.fromId) ?? [];
    outList.push(edge);
    outgoingRightByNode.set(edge.fromId, outList);

    if (src.phaseOrder === dst.phaseOrder) {
      const inRight = incomingRightByNode.get(edge.toId) ?? [];
      inRight.push(edge);
      incomingRightByNode.set(edge.toId, inRight);
    } else {
      const inLeft = incomingLeftByNode.get(edge.toId) ?? [];
      inLeft.push(edge);
      incomingLeftByNode.set(edge.toId, inLeft);
    }
  }

  const outPortYOffset = new Map<string, number>();
  for (const [, list] of outgoingRightByNode.entries()) {
    list.sort(
      (a, b) =>
        (boxes.get(a.toId)?.centerY ?? 0) - (boxes.get(b.toId)?.centerY ?? 0)
    );
    const count = list.length;
    list.forEach((edge, idx) => {
      const spread = count <= 1 ? 0 : (idx - (count - 1) / 2) * 7.5;
      outPortYOffset.set(edge.id, Math.max(-18, Math.min(18, spread)));
    });
  }

  const inLeftPortYOffset = new Map<string, number>();
  for (const [, list] of incomingLeftByNode.entries()) {
    list.sort(
      (a, b) =>
        (boxes.get(a.fromId)?.centerY ?? 0) -
        (boxes.get(b.fromId)?.centerY ?? 0)
    );
    const count = list.length;
    list.forEach((edge, idx) => {
      const spread = count <= 1 ? 0 : (idx - (count - 1) / 2) * 8.5;
      inLeftPortYOffset.set(edge.id, Math.max(-18, Math.min(18, spread)));
    });
  }

  const inRightPortYOffset = new Map<string, number>();
  for (const [, list] of incomingRightByNode.entries()) {
    list.sort(
      (a, b) =>
        (boxes.get(a.fromId)?.centerY ?? 0) -
        (boxes.get(b.fromId)?.centerY ?? 0)
    );
    const count = list.length;
    list.forEach((edge, idx) => {
      const spread = count <= 1 ? 0 : (idx - (count - 1) / 2) * 8.5;
      inRightPortYOffset.set(edge.id, Math.max(-18, Math.min(18, spread)));
    });
  }

  const rendered: RenderedDependencyEdge[] = [];

  for (const edge of edgeSpecs) {
    const src = boxes.get(edge.fromId);
    const dst = boxes.get(edge.toId);
    if (!src || !dst) {
      continue;
    }

    // 1. Directly stacked adjacent cards in the same cell -> silky vertical Bezier link
    if (directVerticalIds.has(edge.id)) {
      const sx = src.centerX;
      const sy = src.bottom + 1.5;
      const tx = dst.centerX;
      const ty = dst.top - 2;
      const midY = (sy + ty) / 2;

      rendered.push({
        ...edge,
        pathD: `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${sx.toFixed(1)} ${midY.toFixed(1)}, ${tx.toFixed(1)} ${midY.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`,
        arrowD: buildArrowheadChevron(tx, ty, 'down'),
      });
      continue;
    }

    // 2. Same phase column (skipping a card or flowing across lanes) -> graceful outward C-Bezier arc
    if (src.phaseOrder === dst.phaseOrder) {
      const colList = sameColArcByPhase.get(src.phaseOrder) ?? [edge];
      const arcIdx = Math.max(0, colList.indexOf(edge));

      const sx = src.right + 1.5;
      const sy = src.centerY + (outPortYOffset.get(edge.id) ?? 0);
      const tx = dst.right + 2;
      const ty = dst.centerY + (inRightPortYOffset.get(edge.id) ?? 0);

      const outerX = Math.max(sx, tx) + 20 + arcIdx * 6;
      const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${outerX.toFixed(1)} ${sy.toFixed(1)}, ${outerX.toFixed(1)} ${ty.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`;

      rendered.push({
        ...edge,
        pathD,
        arrowD: buildArrowheadChevron(tx, ty, 'left'),
      });
      continue;
    }

    // 3. Cross-column forward dependency -> signature Apple S-curve cubic Bezier
    const sx = src.right + 1.5;
    const sy = src.centerY + (outPortYOffset.get(edge.id) ?? 0);
    const tx = dst.left - 2;
    const ty = dst.centerY + (inLeftPortYOffset.get(edge.id) ?? 0);

    const horizontalSpan = Math.max(32, tx - sx);
    const controlPull = Math.min(
      140,
      Math.max(42, horizontalSpan * 0.48)
    );
    const cx1 = sx + controlPull;
    const cx2 = tx - controlPull;

    const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${cx1.toFixed(1)} ${sy.toFixed(1)}, ${cx2.toFixed(1)} ${ty.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`;

    rendered.push({
      ...edge,
      pathD,
      arrowD: buildArrowheadChevron(tx, ty, 'right'),
    });
  }

  return rendered;
}

/**
 * Deterministic fallback coordinates used on initial SSR/JSDOM render when
 * `getBoundingClientRect()` reports `0x0` layout dimensions.
 */
function buildFallbackBoxes(
  lanes: readonly SwimlaneLane[],
  phases: readonly Phase[],
  cellNodesMap: ReadonlyMap<string, ComputedStepNode[]>
): Map<string, NodeBox> {
  const boxes = new Map<string, NodeBox>();
  const leftHeaderW = 220;
  const colW = 248;
  const cardH = 112;
  const cardGap = 18;
  const padLeft = 20;
  const padRight = 32;
  const padY = 18;

  let currentLaneTop = 92;
  lanes.forEach((lane, laneIdx) => {
    let maxCardsInLane = 1;
    phases.forEach((phase) => {
      const list = cellNodesMap.get(`${lane.lane_id}::${phase.phase_id}`) ?? [];
      if (list.length > maxCardsInLane) {
        maxCardsInLane = list.length;
      }
    });

    phases.forEach((phase, phaseIdx) => {
      const list = cellNodesMap.get(`${lane.lane_id}::${phase.phase_id}`) ?? [];
      const colLeft = leftHeaderW + phaseIdx * colW;
      list.forEach((node, cardIdx) => {
        const left = colLeft + padLeft;
        const width = colW - padLeft - padRight;
        const top = currentLaneTop + padY + cardIdx * (cardH + cardGap);
        const height = cardH;
        boxes.set(node.step_id, {
          left,
          right: left + width,
          top,
          bottom: top + height,
          width,
          height,
          centerX: left + width / 2,
          centerY: top + height / 2,
          phaseOrder: phase.order,
          laneIndex: laneIdx,
        });
      });
    });

    const laneHeight =
      padY * 2 +
      maxCardsInLane * cardH +
      Math.max(0, maxCardsInLane - 1) * cardGap;
    currentLaneTop += Math.max(132, laneHeight) + 12;
  });

  return boxes;
}

// ============================================================================
// 3. Calendar Formatting Helpers for Phase Windows & Landmark Dates
// ============================================================================

interface EnrichedPhaseColumn {
  phase: Phase;
  startShort: string;
  endShort: string;
  windowRangeLabel: string;
  countdownRangeLabel: string;
  milestone: SwimlaneMilestone | undefined;
}

function formatNodeDueLabel(node: ComputedStepNode): string {
  if (node.dueDateIso === '2027-01-29') {
    return 'Fri, Jan 29';
  }
  if (node.dueDateIso === '2027-01-31') {
    return 'Sun, Jan 31';
  }
  return node.dueDateShort;
}

// ============================================================================
// 4. Main SwimlaneRoadmap Component (Apple Minimalist Bento Edition)
// ============================================================================

export function SwimlaneRoadmap({
  steps,
  activeStepId,
  waitingStepIds = [],
  onSelectUnlockedStep,
  onOpenLockedStep,
}: SwimlaneRoadmapProps): React.JSX.Element {
  const [criticalOnly, setCriticalOnly] = useState<boolean>(false);
  const [hoveredStepId, setHoveredStepId] = useState<string | null>(null);

  const waitingSet = useMemo(
    () => new Set(waitingStepIds),
    [waitingStepIds]
  );

  const boardRef = useRef<HTMLDivElement | null>(null);
  const nodeElementsRef = useRef<Map<string, HTMLButtonElement>>(new Map());

  const lanes = SWIMLANE_CONFIG.lanes;
  const milestones = SWIMLANE_CONFIG.milestones;

  const stepById = useMemo(() => {
    const map = new Map<string, ComputedStepNode>();
    for (const node of steps) {
      map.set(node.step_id, node);
    }
    return map;
  }, [steps]);

  const laneIndexById = useMemo(() => {
    const map = new Map<string, number>();
    lanes.forEach((lane, idx) => map.set(lane.lane_id, idx));
    return map;
  }, [lanes]);

  const cellNodesMap = useMemo(() => {
    const map = new Map<string, ComputedStepNode[]>();
    for (const node of steps) {
      const key = `${node.lane_id}::${node.phase_id}`;
      const existing = map.get(key) ?? [];
      existing.push(node);
      map.set(key, existing);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.order_in_phase - b.order_in_phase);
    }
    return map;
  }, [steps]);

  const phaseColumns: readonly EnrichedPhaseColumn[] = useMemo(() => {
    const deadlineIso = META.target_enrollment_deadline;
    return PHASES.map((phase, idx) => {
      const startIso = subtractCalendarDaysUtc(
        deadlineIso,
        phase.target_start_days_before_deadline
      );
      const endIso = subtractCalendarDaysUtc(
        deadlineIso,
        phase.target_end_days_before_deadline
      );
      const startShort = formatIsoDateShort(startIso);
      const endShort = formatIsoDateShort(endIso);
      const countdownRangeLabel =
        phase.target_end_days_before_deadline === 0
          ? `T-${phase.target_start_days_before_deadline}d to Goal`
          : `T-${phase.target_start_days_before_deadline}d to T-${phase.target_end_days_before_deadline}d`;

      return {
        phase,
        startShort,
        endShort,
        windowRangeLabel: `${startShort} – ${endShort}`,
        countdownRangeLabel,
        milestone: milestones[idx],
      };
    });
  }, [milestones]);

  const milestoneStatuses = useMemo(() => {
    const map = new Map<
      string,
      {
        milestone: SwimlaneMilestone;
        dateShort: string;
        completedCount: number;
        totalCount: number;
        isDone: boolean;
      }
    >();

    for (const ms of milestones) {
      const applicableIds = ms.required_step_ids.filter((id) =>
        stepById.has(id)
      );
      const targetIds =
        applicableIds.length > 0 ? applicableIds : ms.required_step_ids;
      const completedCount = targetIds.filter(
        (id) => stepById.get(id)?.status === 'completed'
      ).length;
      const totalCount = targetIds.length;
      const isDone = totalCount > 0 && completedCount === totalCount;

      map.set(ms.milestone_id, {
        milestone: ms,
        dateShort: formatIsoDateShort(ms.target_date),
        completedCount,
        totalCount,
        isDone,
      });
    }

    return map;
  }, [milestones, stepById]);

  const laneProgressMap = useMemo(() => {
    const map = new Map<string, { completed: number; total: number }>();
    for (const lane of lanes) {
      const laneSteps = steps.filter((s) => s.lane_id === lane.lane_id);
      const completed = laneSteps.filter(
        (s) => s.status === 'completed'
      ).length;
      map.set(lane.lane_id, { completed, total: laneSteps.length });
    }
    return map;
  }, [lanes, steps]);

  const journeyStats = useMemo(() => {
    const total = steps.length;
    const completed = steps.filter((s) => s.status === 'completed').length;
    const criticalSteps = steps.filter((s) => s.isCriticalPath);
    const criticalCompleted = criticalSteps.filter(
      (s) => s.status === 'completed'
    ).length;
    return {
      total,
      completed,
      criticalTotal: criticalSteps.length,
      criticalCompleted,
    };
  }, [steps]);

  const hoveredLineage = useMemo(() => {
    if (!hoveredStepId) {
      return null;
    }
    const hoveredNode = stepById.get(hoveredStepId);
    if (!hoveredNode) {
      return null;
    }
    const incoming = new Set<string>(hoveredNode.depends_on);
    const outgoing = new Set<string>();
    for (const node of steps) {
      if (node.depends_on.includes(hoveredStepId)) {
        outgoing.add(node.step_id);
      }
    }
    return { incoming, outgoing };
  }, [hoveredStepId, stepById, steps]);

  const edgeSpecs: readonly DependencyEdgeSpec[] = useMemo(() => {
    const list: DependencyEdgeSpec[] = [];
    for (const node of steps) {
      for (const prereqId of node.depends_on) {
        const prereq = stepById.get(prereqId);
        if (!prereq) {
          continue;
        }
        const isSatisfied = prereq.status === 'completed';
        const isCritical =
          CRITICAL_PATH_STEP_ID_SET.has(prereqId) &&
          CRITICAL_PATH_STEP_ID_SET.has(node.step_id);
        list.push({
          id: `${prereqId}->${node.step_id}`,
          fromId: prereqId,
          toId: node.step_id,
          isSatisfied,
          isCritical,
        });
      }
    }
    return list;
  }, [stepById, steps]);

  const [boardLayout, setBoardLayout] = useState<{
    width: number;
    height: number;
    edges: RenderedDependencyEdge[];
  }>(() => {
    const fallbackBoxes = buildFallbackBoxes(lanes, PHASES, cellNodesMap);
    return {
      width: 1212,
      height: 920,
      edges: computeCurvedBezierEdges(edgeSpecs, fallbackBoxes),
    };
  });

  const measureBoardAndEdges = useCallback(() => {
    const boardEl = boardRef.current;
    if (!boardEl) {
      return;
    }
    const boardRect = boardEl.getBoundingClientRect();

    if (boardRect.width < 10 || boardRect.height < 10) {
      const fallbackBoxes = buildFallbackBoxes(lanes, PHASES, cellNodesMap);
      setBoardLayout({
        width: 1212,
        height: 920,
        edges: computeCurvedBezierEdges(edgeSpecs, fallbackBoxes),
      });
      return;
    }

    const measuredBoxes = new Map<string, NodeBox>();
    for (const node of steps) {
      const el = nodeElementsRef.current.get(node.step_id);
      if (!el) {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        continue;
      }
      const left = rect.left - boardRect.left;
      const top = rect.top - boardRect.top;
      measuredBoxes.set(node.step_id, {
        left,
        right: left + rect.width,
        top,
        bottom: top + rect.height,
        width: rect.width,
        height: rect.height,
        centerX: left + rect.width / 2,
        centerY: top + rect.height / 2,
        phaseOrder: node.phase.order,
        laneIndex: laneIndexById.get(node.lane_id) ?? 0,
      });
    }

    const boxesToUse =
      measuredBoxes.size > 0
        ? measuredBoxes
        : buildFallbackBoxes(lanes, PHASES, cellNodesMap);

    setBoardLayout({
      width: Math.ceil(boardRect.width),
      height: Math.ceil(boardRect.height),
      edges: computeCurvedBezierEdges(edgeSpecs, boxesToUse),
    });
  }, [cellNodesMap, edgeSpecs, laneIndexById, lanes, steps]);

  useLayoutEffect(() => {
    measureBoardAndEdges();
  }, [measureBoardAndEdges, criticalOnly, waitingStepIds]);

  useEffect(() => {
    const boardEl = boardRef.current;
    if (!boardEl) {
      return;
    }

    const handleResize = (): void => {
      measureBoardAndEdges();
    };

    window.addEventListener('resize', handleResize);

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        measureBoardAndEdges();
      });
      observer.observe(boardEl);
      for (const el of nodeElementsRef.current.values()) {
        observer.observe(el);
      }
      return () => {
        observer.disconnect();
        window.removeEventListener('resize', handleResize);
      };
    }

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [measureBoardAndEdges]);

  const setNodeElement = useCallback(
    (stepId: string, el: HTMLButtonElement | null) => {
      if (el) {
        nodeElementsRef.current.set(stepId, el);
      } else {
        nodeElementsRef.current.delete(stepId);
      }
    },
    []
  );

  const orderedRenderedEdges = useMemo(() => {
    return [...boardLayout.edges].sort((a, b) => {
      const aHot =
        hoveredStepId !== null &&
        (a.fromId === hoveredStepId || a.toId === hoveredStepId)
          ? 1
          : 0;
      const bHot =
        hoveredStepId !== null &&
        (b.fromId === hoveredStepId || b.toId === hoveredStepId)
          ? 1
          : 0;
      if (aHot !== bHot) {
        return aHot - bHot;
      }
      const aPri = a.isSatisfied ? 2 : a.isCritical ? 1 : 0;
      const bPri = b.isSatisfied ? 2 : b.isCritical ? 1 : 0;
      return aPri - bPri;
    });
  }, [boardLayout.edges, hoveredStepId]);

  const q1GateStatus = milestoneStatuses.get('ms-q1-january-enrollment-gate');
  const isQ1GateComplete = q1GateStatus?.isDone ?? false;

  return (
    <section
      aria-label="Interactive Swimlane Roadmap"
      className="w-full bg-[#FFFFFF] text-[#1D1D1F] hoco-view-fade"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8 sm:py-10 bg-[#FFFFFF] space-y-6">
        {/* ================================================================
            1. APPLE MINIMALIST HEADER, DEADLINE PILLS & iOS SEGMENTED FILTER
           ================================================================ */}
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#6E6E73]">
                Howard County First-Home Roadmap
              </p>
              <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.12] text-[#1D1D1F]">
                Countdown to January 31, 2027
              </h2>
              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-[13px] sm:text-sm text-[#6E6E73] tabular-nums">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F5F5F7] text-[#1D1D1F] border border-[rgba(0,0,0,0.05)] font-medium">
                  <CalendarIcon className="w-3.5 h-3.5 text-[#6E6E73]" />
                  <span>Fri, Jan 29 · 4:00 PM DHCD Cutoff</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border font-medium ${
                    isQ1GateComplete
                      ? 'bg-[rgba(165,214,167,0.28)] text-[#1B4332] border-[rgba(102,187,106,0.35)]'
                      : 'bg-[#F5F5F7] text-[#1D1D1F] border-[rgba(0,0,0,0.05)]'
                  }`}
                >
                  <FlagGateIcon className="w-3.5 h-3.5" />
                  <span>Sun, Jan 31, 2027 · Q1 Goal Gate</span>
                </span>
                <span className="text-[#6E6E73] font-normal pl-0.5">
                  {journeyStats.completed}/{journeyStats.total} steps done ·{' '}
                  {journeyStats.criticalCompleted}/{journeyStats.criticalTotal}{' '}
                  critical path
                </span>
              </div>
            </div>

            {/* Quiet Monochrome Status Legend + iOS Segmented Pill Toggle (`All` | `Critical`) */}
            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3.5">
              <div
                role="list"
                aria-label="Roadmap status legend"
                className="flex flex-wrap items-center gap-1.5"
              >
                <span
                  role="listitem"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[rgba(165,214,167,0.24)] text-[#1B4332] border border-[rgba(102,187,106,0.32)] text-xs font-medium"
                >
                  <CheckIcon className="w-3 h-3" />
                  Done
                </span>
                <span
                  role="listitem"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F5F7] text-[#1D1D1F] border border-[rgba(0,0,0,0.05)] text-xs font-medium"
                >
                  <span
                    className="w-2 h-2 rounded-full bg-[#66BB6A]"
                    aria-hidden="true"
                  />
                  Ready
                </span>
                <span
                  role="listitem"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F5F5F7] text-[#6E6E73] border border-[rgba(0,0,0,0.05)] text-xs font-medium"
                >
                  <ParallelIcon className="w-3 h-3" />
                  Parallel
                </span>
                <span
                  role="listitem"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F5F5F7] text-[#6E6E73] border border-[rgba(0,0,0,0.05)] text-xs font-medium"
                >
                  <LockIcon className="w-3 h-3" />
                  Locked
                </span>
                <span
                  role="listitem"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F5F5F7] text-[#1D1D1F] border border-[rgba(0,0,0,0.05)] text-xs font-medium"
                >
                  <FlagGateIcon className="w-3 h-3 text-[#6E6E73]" />
                  Critical
                </span>
              </div>

              {/* iOS-Style Segmented Sliding Pill Filter (`All` | `Critical`) */}
              <div
                role="group"
                aria-label="Critical path spotlight filter"
                className="relative grid grid-cols-2 min-w-[204px] p-1 rounded-full bg-[#F5F5F7] border border-[rgba(0,0,0,0.04)]"
              >
                <span
                  aria-hidden="true"
                  style={{
                    transform: criticalOnly
                      ? 'translateX(100%)'
                      : 'translateX(0%)',
                    transition: 'transform 360ms cubic-bezier(0.25, 1, 0.5, 1)',
                  }}
                  className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/2)] rounded-full bg-[#FFFFFF] shadow-[0_2px_8px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)]"
                />
                <button
                  type="button"
                  onClick={() => setCriticalOnly(false)}
                  aria-pressed={!criticalOnly}
                  data-testid="roadmap-filter-all"
                  style={{
                    minHeight: '44px',
                    transition: 'color 240ms cubic-bezier(0.25, 1, 0.5, 1)',
                  }}
                  className={`relative z-10 min-h-[44px] px-4 rounded-full text-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66BB6A] focus-visible:ring-offset-1 ${
                    !criticalOnly
                      ? 'text-[#1D1D1F] font-semibold'
                      : 'text-[#6E6E73] font-medium hover:text-[#1D1D1F]'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setCriticalOnly((prev) => !prev)}
                  aria-pressed={criticalOnly}
                  data-testid="roadmap-filter-critical"
                  style={{
                    minHeight: '44px',
                    transition: 'color 240ms cubic-bezier(0.25, 1, 0.5, 1)',
                  }}
                  className={`relative z-10 min-h-[44px] px-4 rounded-full text-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66BB6A] focus-visible:ring-offset-1 ${
                    criticalOnly
                      ? 'text-[#1D1D1F] font-semibold'
                      : 'text-[#6E6E73] font-medium hover:text-[#1D1D1F]'
                  }`}
                >
                  Critical
                </button>
              </div>
            </div>
          </div>

          {/* 4 Apple Soft-Gray (`#F5F5F7`) Bento Milestone Cards */}
          <div
            role="list"
            aria-label="Key enrollment milestones"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
          >
            {milestones.map((ms) => {
              const info = milestoneStatuses.get(ms.milestone_id);
              const isDone = info?.isDone ?? false;
              const isGate = Boolean(ms.is_quarterly_gate);
              const dateShort =
                info?.dateShort ?? formatIsoDateShort(ms.target_date);
              const completedCount = info?.completedCount ?? 0;
              const totalCount =
                info?.totalCount ?? ms.required_step_ids.length;

              return (
                <div
                  key={ms.milestone_id}
                  role="listitem"
                  data-milestone-id={ms.milestone_id}
                  className={`rounded-[24px] p-4 sm:p-5 bg-[#F5F5F7] border transition-colors ${
                    isDone
                      ? 'border-[rgba(102,187,106,0.38)]'
                      : 'border-[rgba(0,0,0,0.04)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tabular-nums border ${
                        isDone
                          ? 'bg-[rgba(165,214,167,0.28)] text-[#1B4332] border-[rgba(102,187,106,0.35)]'
                          : isGate
                            ? 'bg-[#FFFFFF] text-[#1D1D1F] border-[rgba(0,0,0,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                            : 'bg-[#FFFFFF] text-[#1D1D1F] border-[rgba(0,0,0,0.05)]'
                      }`}
                    >
                      {isDone ? (
                        <CheckIcon className="w-3 h-3" />
                      ) : isGate ? (
                        <FlagGateIcon className="w-3 h-3 text-[#1D1D1F]" />
                      ) : null}
                      {isGate ? `${dateShort} · Q1 Gate` : dateShort}
                    </span>
                    <span
                      className={`text-xs font-medium tabular-nums ${
                        isDone ? 'text-[#1B4332] font-semibold' : 'text-[#6E6E73]'
                      }`}
                    >
                      {completedCount}/{totalCount} Done
                    </span>
                  </div>
                  <p className="text-sm font-semibold tracking-[-0.01em] text-[#1D1D1F] leading-snug">
                    {ms.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* ================================================================
            2. APPLE BENTO SWIMLANE BOARD (`#FFFFFF` CANVAS + `#F5F5F7` LANES)
           ================================================================ */}
        <div className="w-full overflow-x-auto overscroll-x-contain bg-[#FFFFFF] pb-2">
          <div
            ref={boardRef}
            className="relative min-w-[1140px] w-full bg-[#FFFFFF] space-y-3"
          >
            {/* Smooth Curved Cubic-Bezier SVG Dependency Connectors */}
            <svg
              width={boardLayout.width}
              height={boardLayout.height}
              className="pointer-events-none absolute inset-0 z-10 overflow-visible"
              aria-hidden="true"
            >
              {orderedRenderedEdges.map((edge) => {
                const isHoveredLineage =
                  hoveredStepId !== null &&
                  (edge.fromId === hoveredStepId ||
                    edge.toId === hoveredStepId);

                const strokeColor = isHoveredLineage
                  ? '#1D1D1F'
                  : edge.isSatisfied
                    ? '#66BB6A'
                    : criticalOnly && edge.isCritical
                      ? 'rgba(29, 29, 31, 0.48)'
                      : edge.isCritical
                        ? 'rgba(29, 29, 31, 0.26)'
                        : 'rgba(29, 29, 31, 0.17)';

                const strokeWidth = isHoveredLineage
                  ? 2
                  : edge.isSatisfied
                    ? 1.75
                    : edge.isCritical
                      ? 1.6
                      : 1.45;

                const dashArray =
                  isHoveredLineage ||
                  edge.isSatisfied ||
                  (criticalOnly && edge.isCritical)
                    ? undefined
                    : '4 4';

                const dimmedByCriticalFilter =
                  criticalOnly && !edge.isCritical && !isHoveredLineage;

                const edgeOpacity = dimmedByCriticalFilter
                  ? 0.22
                  : hoveredStepId !== null && !isHoveredLineage
                    ? 0.34
                    : 1;

                return (
                  <g
                    key={edge.id}
                    style={{
                      opacity: edgeOpacity,
                      transition: 'opacity 260ms cubic-bezier(0.25, 1, 0.5, 1)',
                    }}
                  >
                    <path
                      d={edge.pathD}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeDasharray={dashArray}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{
                        transition:
                          'stroke 240ms cubic-bezier(0.25, 1, 0.5, 1), stroke-width 240ms cubic-bezier(0.25, 1, 0.5, 1)',
                      }}
                      data-edge-id={edge.id}
                      data-edge-status={
                        edge.isSatisfied
                          ? 'satisfied'
                          : edge.isCritical
                            ? 'critical'
                            : 'pending'
                      }
                    />
                    <path
                      d={edge.arrowD}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{
                        transition:
                          'stroke 240ms cubic-bezier(0.25, 1, 0.5, 1)',
                      }}
                    />
                  </g>
                );
              })}
            </svg>

            {/* ============================================================
                TOP TIMELINE AXIS & 4 CHRONOLOGICAL PHASE HEADERS
               ============================================================ */}
            <div className="grid grid-cols-[148px_repeat(4,minmax(248px,1fr))] md:grid-cols-[220px_repeat(4,minmax(230px,1fr))] rounded-[24px] bg-[#F5F5F7] border border-[rgba(0,0,0,0.04)]">
              <div className="sticky left-0 z-30 rounded-l-[24px] bg-[#F5F5F7] border-r border-[rgba(0,0,0,0.05)] p-4 flex flex-col justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#6E6E73]">
                  Track / Owner
                </span>
                <span className="text-xs font-normal text-[#6E6E73] mt-1">
                  6 parallel tracks
                </span>
              </div>

              {phaseColumns.map((col, colIdx) => {
                const msInfo = col.milestone
                  ? milestoneStatuses.get(col.milestone.milestone_id)
                  : undefined;
                const isGate = Boolean(col.milestone?.is_quarterly_gate);
                const isMsDone = msInfo?.isDone ?? false;
                const isLastCol = colIdx === phaseColumns.length - 1;

                const rightDividerClass = isLastCol
                  ? ''
                  : 'border-r border-[rgba(0,0,0,0.05)]';

                return (
                  <div
                    key={col.phase.phase_id}
                    className={`relative z-20 px-5 py-4 flex flex-col justify-between gap-2 ${rightDividerClass}`}
                  >
                    <span className="text-xs font-medium text-[#6E6E73] tabular-nums">
                      Step {col.phase.order} · {col.countdownRangeLabel}
                    </span>

                    <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                      <span className="text-[15px] sm:text-base font-semibold tracking-[-0.015em] text-[#1D1D1F]">
                        {getParentStepCopy(col.phase.phase_id).shortTitle}
                      </span>
                      <span className="text-xs sm:text-[13px] font-medium text-[#6E6E73] tabular-nums">
                        {col.windowRangeLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                      {isGate ? (
                        <span className="text-xs font-medium text-[#1D1D1F] tabular-nums">
                          Fri, Jan 29 Cutoff
                        </span>
                      ) : (
                        <span className="text-xs text-[#6E6E73] truncate">
                          {col.phase.title}
                        </span>
                      )}

                      {col.milestone && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium tabular-nums border ml-auto ${
                            isMsDone
                              ? 'bg-[rgba(165,214,167,0.28)] text-[#1B4332] border-[rgba(102,187,106,0.35)] font-semibold'
                              : 'bg-[#FFFFFF] text-[#1D1D1F] border-[rgba(0,0,0,0.05)]'
                          }`}
                        >
                          {isMsDone ? (
                            <CheckIcon className="w-3 h-3" />
                          ) : isGate ? (
                            <FlagGateIcon className="w-3 h-3 text-[#1D1D1F]" />
                          ) : null}
                          {isGate
                            ? 'Jan 31 Q1 Gate'
                            : `Gate · ${msInfo?.dateShort ?? col.endShort}`}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ============================================================
                6 ROUNDED `#F5F5F7` BENTO SWIMLANE TRACKS
               ============================================================ */}
            {lanes.map((lane) => {
              const progress = laneProgressMap.get(lane.lane_id) ?? {
                completed: 0,
                total: 0,
              };
              const isLaneComplete =
                progress.total > 0 && progress.completed === progress.total;

              return (
                <div
                  key={lane.lane_id}
                  data-lane-id={lane.lane_id}
                  className="grid grid-cols-[148px_repeat(4,minmax(248px,1fr))] md:grid-cols-[220px_repeat(4,minmax(230px,1fr))] rounded-[26px] bg-[#F5F5F7] border border-[rgba(0,0,0,0.04)]"
                >
                  {/* Sticky Left Bento Lane Header */}
                  <div className="sticky left-0 z-30 rounded-l-[26px] bg-[#F5F5F7] border-r border-[rgba(0,0,0,0.05)] p-3.5 sm:p-5 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <h3 className="text-[13px] sm:text-[15px] font-semibold tracking-[-0.012em] text-[#1D1D1F] leading-snug">
                        {lane.label}
                      </h3>

                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFFFFF] text-[#6E6E73] border border-[rgba(0,0,0,0.05)] text-xs font-medium max-w-full">
                        <OwnerRoleIcon
                          role={lane.owner_role}
                          className="w-3.5 h-3.5 shrink-0 text-[#1D1D1F]"
                        />
                        <span className="truncate">{lane.owner_role}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span
                        className={`inline-flex items-center gap-1 text-xs tabular-nums ${
                          isLaneComplete
                            ? 'text-[#1B4332] font-semibold'
                            : 'text-[#6E6E73] font-medium'
                        }`}
                      >
                        {isLaneComplete && <CheckIcon className="w-3.5 h-3.5" />}
                        {progress.completed}/{progress.total} Done
                      </span>
                    </div>
                  </div>

                  {/* 4 Phase Cells Housing Elevated `#FFFFFF` Step Node Cards */}
                  {phaseColumns.map((col, colIdx) => {
                    const cellKey = `${lane.lane_id}::${col.phase.phase_id}`;
                    const cellNodes = cellNodesMap.get(cellKey) ?? [];
                    const isLastCol = colIdx === phaseColumns.length - 1;

                    const rightGuideClass = isLastCol
                      ? ''
                      : 'border-r border-dashed border-[rgba(0,0,0,0.06)]';

                    return (
                      <div
                        key={cellKey}
                        className={`relative pl-5 pr-8 py-[18px] flex flex-col justify-center gap-[18px] min-h-[132px] ${rightGuideClass}`}
                      >
                        {cellNodes.map((node) => {
                          const isCompleted = node.status === 'completed';
                          const isUnlocked = node.status === 'unlocked';
                          const isLocked = node.status === 'locked';
                          const isActive = node.step_id === activeStepId;

                          const isHovered = hoveredStepId === node.step_id;
                          const isDirectNeighbor =
                            hoveredLineage !== null &&
                            (hoveredLineage.incoming.has(node.step_id) ||
                              hoveredLineage.outgoing.has(node.step_id));

                          const isQuietedByCriticalFilter =
                            criticalOnly &&
                            !node.isCriticalPath &&
                            !isHovered &&
                            !isDirectNeighbor;

                          const dueLabel = formatNodeDueLabel(node);
                          const actionWord = isCompleted
                            ? 'Done'
                            : isLocked
                              ? 'Unlock'
                              : node.one_word_action;

                          const isWaitingPartner =
                            !isCompleted && waitingSet.has(node.step_id);

                          const ariaLabel = isLocked
                            ? `Locked step: ${node.title}.${isWaitingPartner ? ' Waiting on External Partner.' : ''} Target ${node.dueDateFull}. ${node.unmetPrerequisites.length} prerequisite${node.unmetPrerequisites.length === 1 ? '' : 's'} needed. Activate to view unlock prerequisites.`
                            : `${isCompleted ? 'Completed' : 'Ready'} step: ${node.title}.${isWaitingPartner ? ' Waiting on External Partner.' : ''} Target ${node.dueDateFull}. Action: ${actionWord}.`;

                          let cardSurfaceClasses = '';
                          if (isCompleted) {
                            cardSurfaceClasses =
                              'bg-[#FFFFFF] border border-[rgba(102,187,106,0.34)] shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_22px_rgba(0,0,0,0.06)] hover:border-[rgba(102,187,106,0.52)]';
                          } else if (isUnlocked) {
                            cardSurfaceClasses =
                              'bg-[#FFFFFF] border border-[rgba(0,0,0,0.06)] shadow-[0_2px_10px_rgba(0,0,0,0.04)] hover:shadow-[0_10px_26px_rgba(0,0,0,0.07)] hover:border-[rgba(0,0,0,0.12)] hover:-translate-y-[1px]';
                          } else {
                            cardSurfaceClasses =
                              'bg-[#FFFFFF]/90 border border-dashed border-[rgba(0,0,0,0.12)] shadow-[0_1px_4px_rgba(0,0,0,0.02)] hover:bg-[#FFFFFF] hover:border-solid hover:border-[rgba(0,0,0,0.2)] hover:shadow-[0_6px_18px_rgba(0,0,0,0.05)]';
                          }

                          const ringClasses = isActive
                            ? 'ring-2 ring-[#66BB6A] ring-offset-2 ring-offset-[#F5F5F7]'
                            : criticalOnly && node.isCriticalPath
                              ? 'ring-1 ring-[rgba(29,29,31,0.18)] shadow-[0_6px_20px_rgba(0,0,0,0.06)]'
                              : isDirectNeighbor
                                ? 'ring-1 ring-[rgba(29,29,31,0.22)]'
                                : '';

                          const filterDimClasses = isQuietedByCriticalFilter
                            ? 'opacity-50 hover:opacity-100'
                            : 'opacity-100';

                          return (
                            <button
                              key={node.step_id}
                              ref={(el) => setNodeElement(node.step_id, el)}
                              type="button"
                              data-step-id={node.step_id}
                              data-step-status={node.status}
                              data-critical-path={
                                node.isCriticalPath ? 'true' : 'false'
                              }
                              aria-label={ariaLabel}
                              aria-haspopup={isLocked ? 'dialog' : undefined}
                              aria-current={isActive ? 'step' : undefined}
                              onClick={() => {
                                if (isLocked) {
                                  onOpenLockedStep(node.step_id);
                                } else {
                                  onSelectUnlockedStep(node.step_id);
                                }
                              }}
                              onMouseEnter={() =>
                                setHoveredStepId(node.step_id)
                              }
                              onMouseLeave={() =>
                                setHoveredStepId((prev) =>
                                  prev === node.step_id ? null : prev
                                )
                              }
                              onFocus={() => setHoveredStepId(node.step_id)}
                              onBlur={() =>
                                setHoveredStepId((prev) =>
                                  prev === node.step_id ? null : prev
                                )
                              }
                              style={{
                                transition:
                                  'transform 220ms cubic-bezier(0.25, 1, 0.5, 1), box-shadow 240ms cubic-bezier(0.25, 1, 0.5, 1), border-color 220ms cubic-bezier(0.25, 1, 0.5, 1), opacity 260ms cubic-bezier(0.25, 1, 0.5, 1), background-color 220ms cubic-bezier(0.25, 1, 0.5, 1)',
                              }}
                              className={`group relative z-20 w-full min-h-[108px] rounded-[20px] p-4 text-left cursor-pointer flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66BB6A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F5F7] ${cardSurfaceClasses} ${ringClasses} ${filterDimClasses}`}
                            >
                              {/* Row 1: Status Indicator + Calm Date Pill + Critical / Parallel Pill */}
                              <div className="flex items-center justify-between gap-1.5">
                                <div className="inline-flex items-center gap-1.5 min-w-0">
                                  {isCompleted ? (
                                    <span
                                      className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[rgba(165,214,167,0.3)] text-[#1B4332] border border-[rgba(102,187,106,0.4)] shrink-0"
                                      aria-hidden="true"
                                    >
                                      <CheckIcon className="w-3 h-3" />
                                    </span>
                                  ) : isUnlocked ? (
                                    <span
                                      className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[rgba(165,214,167,0.24)] border border-[rgba(102,187,106,0.42)] shrink-0"
                                      aria-hidden="true"
                                    >
                                      <span className="w-2 h-2 rounded-full bg-[#66BB6A]" />
                                    </span>
                                  ) : (
                                    <span
                                      className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#F5F5F7] text-[#6E6E73] border border-[rgba(0,0,0,0.06)] shrink-0"
                                      aria-hidden="true"
                                    >
                                      <LockIcon className="w-3 h-3" />
                                    </span>
                                  )}

                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#F5F5F7] border border-[rgba(0,0,0,0.04)] text-xs font-medium text-[#1D1D1F] tabular-nums truncate">
                                    {dueLabel} ·{' '}
                                    {node.timeline.estimated_duration_days}d
                                  </span>
                                </div>

                                {node.isCriticalPath ? (
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium shrink-0 border ${
                                      criticalOnly
                                        ? 'bg-[#1D1D1F] text-[#FFFFFF] border-[#1D1D1F]'
                                        : 'bg-[#F5F5F7] text-[#1D1D1F] border-[rgba(0,0,0,0.06)]'
                                    }`}
                                  >
                                    Critical
                                  </span>
                                ) : node.is_parallelizable ? (
                                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#F5F5F7] text-[#6E6E73] border border-[rgba(0,0,0,0.04)] text-xs font-medium shrink-0">
                                    <ParallelIcon className="w-3 h-3" />
                                    Parallel
                                  </span>
                                ) : null}
                              </div>

                              {/* Row 2: Scannable Apple Graphite Step Code & Concise Title */}
                              <p
                                className={`text-sm sm:text-[15px] font-semibold tracking-[-0.012em] leading-[1.34] ${
                                  isLocked
                                    ? 'text-[#6E6E73] group-hover:text-[#1D1D1F]'
                                    : 'text-[#1D1D1F]'
                                }`}
                              >
                                <span className="tabular-nums text-[#6E6E73] mr-1.5">
                                  {getMiniStepCode(node.step_id)}
                                </span>
                                {getMiniStepCopy(node.step_id).shortTitle}
                              </p>

                              {!isCompleted && waitingSet.has(node.step_id) && (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5F5F7] border border-[rgba(0,0,0,0.07)] text-[11px] font-semibold text-[#1D1D1F] w-fit">
                                  <span
                                    aria-hidden="true"
                                    className="w-1.5 h-1.5 rounded-full bg-[#66BB6A]"
                                  />
                                  <span>Waiting on External Partner</span>
                                </div>
                              )}

                              {/* Row 3: Timing / Prereq Helper + Sole Primary Accent Action Pill */}
                              <div className="flex items-center justify-between gap-2 pt-0.5">
                                <span
                                  className={`text-xs tabular-nums truncate ${
                                    node.dueDateIso === '2027-01-29' &&
                                    !isCompleted
                                      ? 'text-[#1D1D1F] font-medium'
                                      : 'text-[#6E6E73] font-normal'
                                  }`}
                                >
                                  {isLocked
                                    ? `${node.unmetPrerequisites.length} prereq${node.unmetPrerequisites.length === 1 ? '' : 's'}`
                                    : node.dueDateIso === '2027-01-29'
                                      ? '4 PM Cutoff'
                                      : node.dueDateIso === '2027-01-31'
                                        ? 'Q1 Goal Day'
                                        : `Start ${node.recommendedStartShort}`}
                                </span>

                                {isCompleted ? (
                                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[rgba(165,214,167,0.28)] text-[#1B4332] border border-[rgba(102,187,106,0.35)] text-xs font-semibold shrink-0">
                                    <CheckIcon className="w-3 h-3" />
                                    Done
                                  </span>
                                ) : isUnlocked ? (
                                  <span className="inline-flex items-center justify-center px-3.5 py-1 rounded-xl bg-[#A5D6A7] text-[#1B4332] border-t border-x border-b-[3px] border-solid border-[#81C784] border-b-[#66BB6A] text-xs font-semibold tracking-[-0.008em] shadow-[0_3px_10px_rgba(102,187,106,0.22)] group-hover:bg-[#81C784] group-hover:border-b-[#4CAF50] group-active:translate-y-[1px] transition-all duration-150 shrink-0">
                                    {node.one_word_action}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F5F5F7] text-[#6E6E73] border border-[rgba(0,0,0,0.06)] group-hover:bg-[#EBEBF0] group-hover:text-[#1D1D1F] text-xs font-medium transition-colors duration-150 shrink-0">
                                    <LockIcon className="w-3 h-3" />
                                    Unlock
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
