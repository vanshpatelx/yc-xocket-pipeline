import { useMemo } from "react";
import {
  DndContext, PointerSensor, useSensor, useSensors, useDroppable, useDraggable,
  DragEndEvent,
} from "@dnd-kit/core";
import { Link } from "react-router-dom";
import { usePeople, updatePerson } from "@/hooks/usePeople";
import { ACTIVE_STAGES, stageMeta } from "@/lib/stages";
import type { Person, PersonStage } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

function Card({ p }: { p: Person }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: p.id });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 50 }
    : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`bg-white rounded-md border border-slate-200 p-3 shadow-sm cursor-grab active:cursor-grabbing ${isDragging ? "opacity-60" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <Link to={`/contact/${p.id}`} onClick={(e) => e.stopPropagation()}
          className="text-sm font-medium text-slate-900 hover:text-brand-700 truncate">
          {p.full_name}
        </Link>
        {p.priority === 1 && <Badge className="bg-rose-50 text-rose-700 border-rose-200">P1</Badge>}
      </div>
      <div className="mt-1 text-xs text-slate-600 truncate">
        {p.role || "—"} @ {p.companies?.name ?? "—"}
      </div>
      {p.companies?.batch && <div className="mt-1 text-[10px] text-slate-400">{p.companies.batch}</div>}
    </div>
  );
}

function Column({ stage, people }: { stage: PersonStage; people: Person[] }) {
  const m = stageMeta(stage);
  const { isOver, setNodeRef } = useDroppable({ id: stage });
  return (
    <div className="w-72 shrink-0 flex flex-col bg-slate-100/60 rounded-lg">
      <div className={`px-3 py-2 border-b border-slate-200 rounded-t-lg ${isOver ? "bg-brand-50" : ""}`}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">{m.label}</span>
          <span className="text-xs font-medium text-slate-500 bg-white rounded-full px-2 py-0.5 border border-slate-200">
            {people.length}
          </span>
        </div>
      </div>
      <div ref={setNodeRef} className="flex-1 p-2 space-y-2 overflow-y-auto min-h-[200px]">
        {people.map(p => <Card key={p.id} p={p} />)}
        {people.length === 0 && <div className="text-xs text-slate-400 text-center py-8">No contacts</div>}
      </div>
    </div>
  );
}

export function Kanban() {
  const { data, reload } = usePeople({ stage: ACTIVE_STAGES as PersonStage[] });
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const byStage = useMemo(() => {
    const m: Record<string, Person[]> = {};
    ACTIVE_STAGES.forEach(s => (m[s] = []));
    data.forEach(p => { (m[p.stage] ?? (m[p.stage] = [])).push(p); });
    return m;
  }, [data]);

  async function onDragEnd(e: DragEndEvent) {
    const id = String(e.active.id);
    const newStage = String(e.over?.id) as PersonStage | undefined;
    if (!newStage) return;
    const person = data.find(p => p.id === id);
    if (!person || person.stage === newStage) return;
    await updatePerson(id, { stage: newStage, last_touch_at: new Date().toISOString() });
    reload();
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Pipeline board</h1>
        <p className="text-sm text-slate-500 mt-1">Drag cards between columns to move them through the pipeline.</p>
      </div>
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {ACTIVE_STAGES.map(s => (
            <Column key={s} stage={s} people={byStage[s] || []} />
          ))}
        </div>
      </DndContext>
    </div>
  );
}
