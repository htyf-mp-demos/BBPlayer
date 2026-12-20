import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button, Dialog, Divider, Portal, ProgressBar } from 'react-native-paper';
import { addFavoriteVideo, createFavoriteFolder, getAccount, getFavoriteFolders, getFavoriteQueue, removeFavoriteVideos } from '../../../bilibili';
import { readBilibiliCookie, storage } from '../../../storage';
import { diffBilibiliVideos, syncBilibiliVideos } from './local-to-bilibili';

type Step = 'checking' | 'create' | 'diffing' | 'confirm' | 'syncing' | 'success' | 'error';

type Diff = ReturnType<typeof diffBilibiliVideos>;

/** 按原版先匹配同名收藏夹，展示镜像差异并由用户确认后写入。 */
export function SyncToBilibiliDialog({ visible, title, bvids, onClose }: { visible: boolean; title: string; bvids: string[]; onClose: () => void }) {
  const [step, setStep] = useState<Step>('checking');
  const [folderId, setFolderId] = useState<number>();
  const [diff, setDiff] = useState<Diff>();
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const bvidKey = JSON.stringify(bvids);
  const stableBvids = useMemo<string[]>(() => JSON.parse(bvidKey), [bvidKey]);
  const operation = useRef(0);
  const busy = useRef(false);
  const identity = useRef('');
  const request = useRef<AbortController | null>(null);
  const isCurrent = (id: number) => operation.current === id && readBilibiliCookie() === identity.current;

  useEffect(() => {
    if (!visible) return;
    const id = ++operation.current;
    const controller = new AbortController();
    request.current = controller;
    busy.current = false;
    identity.current = readBilibiliCookie();
    setStep('checking');
    setFolderId(undefined);
    setDiff(undefined);
    setMessage('');
    setProgress(0);

    const listener = storage.addOnValueChangedListener(() => {
      if (identity.current && readBilibiliCookie() !== identity.current && operation.current === id) {
        controller.abort();
        operation.current += 1;
        setMessage('B 站账号已变化，请关闭后重新操作');
        setStep('error');
      }
    });

    void (async () => {
      if (!identity.current) throw new Error('未登录 B 站，请先登录');

      const account = await getAccount(controller.signal);

      if (!account.isLogin) throw new Error('未登录 B 站，请先登录');

      const folders = await getFavoriteFolders(account.mid, controller.signal);

      if (!isCurrent(id)) return;

      const folder = folders.find(item => item.title.trim() === title.trim());

      if (!folder) {
        setStep('create');

        return;
      }

      setFolderId(folder.id);
      setStep('diffing');

      const remote = await getFavoriteQueue(folder.id, controller.signal);

      if (!isCurrent(id)) return;
      setDiff(diffBilibiliVideos(stableBvids, remote.map(item => item.bvid)));
      setStep('confirm');
    })().catch(error => { if (isCurrent(id)) { setMessage(error instanceof Error ? error.message : '同步准备失败'); setStep('error'); } });

    return () => {
      controller.abort();

      if (request.current === controller) request.current = null;
      listener.remove();
      operation.current += 1;
    };
  }, [visible, title, stableBvids]);

  const create = async () => {
    const id = operation.current;
    const controller = request.current;

    if (!controller || !isCurrent(id) || busy.current) return;
    busy.current = true;
    setStep('diffing');

    try {
      await createFavoriteFolder(title);

      if (!isCurrent(id)) return;
      const account = await getAccount(controller.signal);

      if (!isCurrent(id)) return;
      const folders = await getFavoriteFolders(account.mid, controller.signal);

      if (!isCurrent(id)) return;
      const folder = folders.find(item => item.title.trim() === title.trim());

      if (!folder) throw new Error('收藏夹已创建，但未能读取，请重新打开');
      setFolderId(folder.id);
      const remote = await getFavoriteQueue(folder.id, controller.signal);

      if (!isCurrent(id)) return;
      setDiff(diffBilibiliVideos(stableBvids, remote.map(item => item.bvid)));
      setStep('confirm');
    } catch (error) { if (isCurrent(id)) { setMessage(error instanceof Error ? error.message : '创建失败'); setStep('error'); } } finally { if (operation.current === id) busy.current = false; }
  };

  const start = async () => {
    if (!folderId || !diff || busy.current) return;

    const id = operation.current;

    if (!isCurrent(id)) return;
    busy.current = true;
    setStep('syncing');

    try {
      const result = await syncBilibiliVideos({ ...diff, add: bvid => addFavoriteVideo(folderId, bvid), remove: ids => removeFavoriteVideos(folderId, ids), delay: () => new Promise(resolve => setTimeout(resolve, 300)), isCurrent: () => isCurrent(id), onProgress: completed => { if (isCurrent(id)) setProgress(completed); } });

      if (!isCurrent(id)) return;

      setMessage(result.failedAdditions.length ? `${result.failedAdditions.length} 首添加失败，已保留远端多余歌曲，请稍后重试。` : '同步成功');
      setStep('success');
    } catch (error) { if (isCurrent(id)) { setMessage(error instanceof Error ? error.message : '同步失败'); setStep('error'); } } finally { if (operation.current === id) busy.current = false; }
  };

  return <Portal><Dialog visible={visible} dismissable={step !== 'syncing' && step !== 'diffing'} onDismiss={onClose}>
    <Dialog.Title>{step === 'confirm' ? '同步确认' : step === 'success' ? '同步完成' : step === 'error' ? '出错了' : '同步到 B 站'}</Dialog.Title>
    <Dialog.Content>
      {step === 'checking' || step === 'diffing' || step === 'syncing' ? <View style={{ alignItems: 'center', justifyContent: 'center', width: '100%' }}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 20 }}>{step === 'checking' ? '正在查找远程收藏夹…' : step === 'diffing' ? '正在对比列表差异…' : '同步中…'}</Text>
        {step === 'checking' ? <Text style={{ marginTop: 10, color: 'red', fontSize: 12 }}>警告：此功能由于 B 站 API 限制，极易触发风控导致 IP 被暂时封禁，谨慎使用。</Text> : null}
        {step === 'syncing' ? <><ProgressBar progress={progress / Math.max(1, (diff?.toAdd.length ?? 0) + (diff?.toRemove.length ?? 0))} style={{ width: '100%', marginTop: 10 }} /><Text style={{ marginTop: 5 }}>{progress} / {(diff?.toAdd.length ?? 0) + (diff?.toRemove.length ?? 0)}</Text></> : null}
      </View> : null}
      {step === 'create' ? <><Text>未找到名为“{title}”的 B 站收藏夹。</Text><Text style={{ marginTop: 8, color: 'gray' }}>是否创建一个新的公开收藏夹？</Text></> : null}
      {step === 'confirm' && diff ? diff.toAdd.length || diff.toRemove.length ? <>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}><Text>新增歌曲</Text><Text style={{ color: 'green', fontWeight: 'bold' }}>+{diff.toAdd.length}</Text></View>
        <Divider style={{ marginVertical: 4 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}><Text>移除歌曲（远端多余）</Text><Text style={{ color: 'red', fontWeight: 'bold' }}>-{diff.toRemove.length}</Text></View>
        <Text style={{ marginTop: 10, color: 'gray', fontWeight: 'bold' }}>注意：这是镜像同步操作。本地没有的视频将从远端收藏夹移除。</Text>
      </> : <><Text>无需同步</Text><Text style={{ marginTop: 8, color: 'gray' }}>当前本地列表与远程收藏夹已完全一致。</Text></> : null}
      {step === 'error' || step === 'success' ? <View style={{ alignItems: 'center', width: '100%' }}><Text style={{ color: step === 'error' ? 'red' : message === '同步成功' ? 'green' : 'orange', marginBottom: 10 }}>{message}</Text></View> : null}
    </Dialog.Content>
    <Dialog.Actions>{step === 'create' ? <><Button onPress={onClose}>取消</Button><Button mode="contained" onPress={() => void create()}>创建并继续</Button></> : step === 'confirm' && diff && (diff.toAdd.length || diff.toRemove.length) ? <><Button onPress={onClose}>取消</Button><Button mode="contained" onPress={() => void start()}>开始同步</Button></> : step === 'confirm' ? <Button onPress={onClose}>关闭</Button> : step === 'error' || step === 'success' ? <Button mode={step === 'success' ? 'contained' : 'text'} onPress={onClose}>{step === 'success' ? '我知道了' : '关闭'}</Button> : null}</Dialog.Actions>
  </Dialog></Portal>;
}
