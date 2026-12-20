// oxlint-disable anti-slop/no-runtime-typeof -- 构建期解码 Lottie JSON 的数值、向量、路径联合格式。
/** 仅采样原版五枚播放器图标所用的 Lottie 路径与变换；不支持的结构立即报错。 */
const coordinate = (value, index) => Array.isArray(value) ? value[index] ?? value[0] : value;
const cubic = (a, b, t) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;

function easing(key, progress, index = 0) {
  if (!key.o || !key.i) return progress;

  const x1 = coordinate(key.o.x, index);
  const x2 = coordinate(key.i.x, index);
  let low = 0;
  let high = 1;

  for (let step = 0; step < 24; step++) {
    const middle = (low + high) / 2;

    if (cubic(x1, x2, middle) < progress) low = middle;
    else high = middle;
  }

  return cubic(coordinate(key.o.y, index), coordinate(key.i.y, index), (low + high) / 2);
}

function interpolate(from, to, fraction) {
  if (Array.isArray(from)) {
    if (!Array.isArray(to) || from.length !== to.length) throw new Error('路径控制点数量发生变化');

    return from.map((value, index) => interpolate(value, to[index], fraction));
  }

  if (typeof from === 'number' && typeof to === 'number') return from + (to - from) * fraction;

  if (from && to && from.v && to.v) {
    if (from.c !== to.c) throw new Error('路径闭合状态发生变化');

    return { c: from.c, v: interpolate(from.v, to.v, fraction), i: interpolate(from.i, to.i, fraction), o: interpolate(from.o, to.o, fraction) };
  }

  throw new Error('不支持的动画属性');
}

/** 以源动画帧号读取数值、向量或路径，保留关键帧的时间缓动。 */
export function sampleProperty(property, frame) {
  if (!property.a) return property.k;

  const keys = property.k;
  let index = 0;

  while (index + 1 < keys.length && frame >= keys[index + 1].t) index++;

  const key = keys[index];
  const next = keys[index + 1];

  if (!next || frame <= key.t || key.h === 1) return key.s;

  const progress = Math.max(0, Math.min(1, (frame - key.t) / (next.t - key.t)));
  const end = key.e ?? next.s;

  if (key.s.every(value => typeof value === 'number')) return key.s.map((value, dimension) => interpolate(value, end[dimension], easing(key, progress, dimension)));

  return interpolate(key.s, end, easing(key, progress));
}

const numeric = value => Math.round(value * 1e5) / 1e5;
const scalar = value => Array.isArray(value) ? value[0] : value;

function transform(properties, frame) {
  const position = sampleProperty(properties.p, frame);
  const anchor = sampleProperty(properties.a, frame);
  const scale = sampleProperty(properties.s, frame);
  const rotation = scalar(sampleProperty(properties.r, frame));

  if (properties.sk && scalar(sampleProperty(properties.sk, frame)) !== 0) throw new Error('不支持倾斜变换');

  return `translate(${numeric(position[0])} ${numeric(position[1])}) rotate(${numeric(rotation)}) scale(${numeric(scale[0] / 100)} ${numeric(scale[1] / 100)}) translate(${numeric(-anchor[0])} ${numeric(-anchor[1])})`;
}

/** 将 Lottie 的相对贝塞尔控制点展开为 SVG 的绝对路径。 */
export function contourPath(contour) {
  if (!contour.v.length || contour.i.length !== contour.v.length || contour.o.length !== contour.v.length) throw new Error('路径控制点不完整');

  let path = `M${contour.v[0].map(numeric).join(' ')}`;
  const length = contour.c ? contour.v.length : contour.v.length - 1;

  for (let index = 0; index < length; index++) {
    const next = (index + 1) % contour.v.length;
    const first = contour.v[index].map((value, axis) => numeric(value + contour.o[index][axis]));
    const second = contour.v[next].map((value, axis) => numeric(value + contour.i[next][axis]));
    path += ` C${first.join(' ')} ${second.join(' ')} ${contour.v[next].map(numeric).join(' ')}`;
  }

  return path + (contour.c ? ' Z' : '');
}

function renderPaths(items, frame, parentTransform, parentOpacity, owner) {
  const allowed = new Set(['gr', 'sh', 'st', 'fl', 'tr']);

  if (items.some(item => !allowed.has(item.ty))) throw new Error('图标包含未实现的 Lottie 图形');

  const local = items.find(item => item.ty === 'tr');
  const chain = local ? `${parentTransform} ${transform(local, frame)}` : parentTransform;
  const opacity = parentOpacity * (local ? scalar(sampleProperty(local.o, frame)) / 100 : 1);
  const result = items.filter(item => item.ty === 'gr').flatMap(group => renderPaths(group.it, frame, chain, opacity, `${owner}g${items.indexOf(group)}`));

  const paths = items.filter(item => item.ty === 'sh').map(item => {
    const value = sampleProperty(item.ks, frame);

    return contourPath(Array.isArray(value) ? value[0] : value);
  }).join(' ');

  if (!paths) return result;

  for (const paint of items.filter(item => item.ty === 'st' || item.ty === 'fl')) {
    if (JSON.stringify(sampleProperty(paint.c, frame)) !== '[1,1,1,1]') throw new Error('仅允许原版用于主题取色的白色占位符');

    result.push({ id: `${owner}p${items.indexOf(paint)}`, d: paths, transform: chain, opacity: numeric(opacity * scalar(sampleProperty(paint.o, frame)) / 100), strokeWidth: paint.ty === 'st' ? scalar(sampleProperty(paint.w, frame)) : 0, fillRule: paint.r === 2 ? 'evenodd' : 'nonzero' });
  }

  return result;
}

/** 将经过检查的源图标生成逐帧 SVG 数据，帧号保持包含首尾关键帧。 */
export function controlFrames(animation) {
  if (animation.assets.length || animation.layers.some(layer => layer.ty !== 4 || layer.parent || layer.ef?.length)) throw new Error('图标依赖不支持的图层或效果');

  return {
    width: animation.w, height: animation.h, fps: animation.fr, first: animation.ip, last: animation.op,
    frames: Array.from({ length: animation.op - animation.ip + 1 }, (_, offset) => {
      const frame = animation.ip + offset;

      return animation.layers.toReversed().filter(layer => frame >= layer.ip && frame <= layer.op).flatMap(layer => {
        const masks = layer.masksProperties ?? [];

        if (masks.length > 1 || masks.some(mask => mask.inv || mask.mode !== 'a' || scalar(sampleProperty(mask.o, frame)) !== 100 || scalar(sampleProperty(mask.x, frame)) !== 0)) throw new Error('图标使用不支持的遮罩');

        const mask = masks[0];
        const value = mask ? sampleProperty(mask.pt, frame) : null;
        const clip = value ? { d: contourPath(Array.isArray(value) ? value[0] : value), transform: transform(layer.ks, frame) } : null;

        return renderPaths(layer.shapes, frame, transform(layer.ks, frame), scalar(sampleProperty(layer.ks.o, frame)) / 100, `l${layer.ind}`).map(path => ({ ...path, clip }));
      });
    }),
  };
}
