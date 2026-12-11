import {
  createElement,
  ArrowRight,
  BatteryFull,
  BatteryPlus,
  Check,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  Clock,
  CodeXml,
  Drone,
  GitBranch,
  GitPullRequest,
  House,
  Inbox,
  Info,
  ListChecks,
  Lock,
  NotebookPen,
  Pause,
  Pencil,
  Plane,
  Play,
  PlaneTakeoff,
  Plus,
  Rocket,
  RotateCcw,
  ShieldCheck,
  SquareKanban,
  Tag,
  Trash2,
  TriangleAlert,
  Undo2,
  Wrench,
  X,
} from 'lucide';

type IconNode = Parameters<typeof createElement>[0];

/**
 * VTOL (quadplane: kanatlı, dikey kalkışlı) uçak, üstten görünüş. Lucide'de karşılığı
 * olmadığı için aynı 24'lük ızgara ve çizgi diliyle çizildi: gövde, kanat, kuyruk ve
 * kanadı kesen iki kolun uçlarında dört rotor.
 */
const Vtol: IconNode = [
  ['path', { d: 'M12 3v18' }],
  ['path', { d: 'M3 11h18' }],
  ['path', { d: 'M9.5 20.5h5' }],
  ['path', { d: 'M6 8v6M18 8v6' }],
  ['circle', { cx: '6', cy: '5.5', r: '2.5' }],
  ['circle', { cx: '18', cy: '5.5', r: '2.5' }],
  ['circle', { cx: '6', cy: '16.5', r: '2.5' }],
  ['circle', { cx: '18', cy: '16.5', r: '2.5' }],
];

/** Projede kullanılan ikon seti (Lucide, ISC lisansı). Tek çizgi kalınlığı, tek ızgara. */
export const Icons = {
  ArrowRight,
  BatteryFull,
  BatteryPlus,
  Check,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  Clock,
  CodeXml,
  Drone,
  GitBranch,
  GitPullRequest,
  House,
  Inbox,
  Info,
  ListChecks,
  Lock,
  NotebookPen,
  Pause,
  Pencil,
  Plane,
  Play,
  PlaneTakeoff,
  Plus,
  Rocket,
  RotateCcw,
  ShieldCheck,
  SquareKanban,
  Tag,
  Trash2,
  TriangleAlert,
  Undo2,
  Vtol,
  Wrench,
  X,
} satisfies Record<string, IconNode>;

/** Dekoratif ikon: ekran okuyucudan gizlenir, anlamı yanındaki metin taşır. */
export function icon(
  node: IconNode,
  size = 20,
  className = 'icon',
  strokeWidth = 1.75,
): SVGElement {
  return createElement(node, {
    width: size,
    height: size,
    'stroke-width': strokeWidth,
    class: className,
    'aria-hidden': 'true',
    focusable: 'false',
  });
}
