import type { DownloadState, DownloadTask } from './service';

/** 同一个任务的进度回调很多，只在最终状态变化时记录一次。 */
export function createDownloadDiagnostics(initial: DownloadTask[], emit: (event: 'download.failed' | 'download.completed') => void) {
  let previous = new Map<string, DownloadState>(initial.map(task => [task.id, task.state]));

  return (tasks: DownloadTask[]) => {
    for (const task of tasks) {
      const before = previous.get(task.id);

      if (before !== task.state && task.state === 'failed') emit('download.failed');

      if (before !== task.state && task.state === 'completed') emit('download.completed');
    }

    previous = new Map(tasks.map(task => [task.id, task.state]));
  };
}
