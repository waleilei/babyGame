/** 复制文本；优先 Clipboard API，失败或非安全上下文降级为 textarea + execCommand。 */
export async function copyText(text) {
  const value = String(text ?? '');
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // 继续降级
    }
  }
  const area = document.createElement('textarea');
  area.value = value;
  area.readOnly = true;
  area.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
  document.body.append(area);
  try {
    area.select();
    area.setSelectionRange(0, value.length);
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}
