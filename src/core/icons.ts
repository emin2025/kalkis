import {
  createElement,
  Check,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  Clock,
  Inbox,
  ListChecks,
  Lock,
  NotebookPen,
  PlaneTakeoff,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Undo2,
  X,
} from 'lucide';

type IconNode = Parameters<typeof createElement>[0];

/** Projede kullanılan ikon seti (Lucide, ISC lisansı). Tek çizgi kalınlığı, tek ızgara. */
export const Icons = {
  Check,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  Clock,
  Inbox,
  ListChecks,
  Lock,
  NotebookPen,
  PlaneTakeoff,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Undo2,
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
