/** 下载封面独立串行执行，移除任务时取消并等待正在写入的文件。 */
export function createCoverQueue<T extends { id: string; state: string }>(deps: {
  cache(task: T, signal: AbortSignal): Promise<boolean>;
  remove(id: string): Promise<void>;
}) {
  let tasks: T[] = [];
  const attempted = new Set<string>();
  const outcomes = new Map<string, boolean>();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach(listener => listener());
  let active: { id: string; controller: AbortController; done: Promise<void> } | undefined;
  function pump() {
    if (active) return;
    const task = tasks.find(item => item.state === 'completed' && !attempted.has(item.id));
    if (!task) return;
    attempted.add(task.id);
    const controller = new AbortController();
    const done = Promise.resolve().then(() => deps.cache(task, controller.signal)).catch(() => false).then(result => {
      if (!controller.signal.aborted) outcomes.set(task.id, result);
    }).finally(() => { active = undefined; pump(); notify(); });
    active = { id: task.id, controller, done };
    notify();
  }
  return {
    sync(next: T[]) {
      tasks = next;
      const ids = new Set(next.filter(task => task.state === 'completed').map(task => task.id));
      for (const id of attempted) if (!ids.has(id)) { attempted.delete(id); outcomes.delete(id); }
      if (active && !ids.has(active.id)) active.controller.abort();
      pump();
      notify();
    },
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    snapshot() {
      const total = tasks.filter(task => task.state === 'completed').length;
      const succeeded = [...outcomes.values()].filter(Boolean).length;
      const failed = outcomes.size - succeeded;
      return { total, succeeded, failed, busy: !!active || total > outcomes.size };
    },
    retry() {
      for (const [id, success] of outcomes) if (!success) { outcomes.delete(id); attempted.delete(id); }
      pump();
      notify();
    },
    async remove(id: string) {
      if (active?.id === id) {
        const operation = active;
        operation.controller.abort();
        await operation.done;
      }
      await deps.remove(id);
    },
  };
}
