import { describe, expect, it } from 'vitest';
import { createSSRApp, h, resolveComponent } from 'vue';
import { renderToString } from 'vue/server-renderer';

import { registerDefaultComponentProps } from '@/components/Global/defaultComponentProps';

describe.each(['ADatePicker', 'ARangePicker'])('%s 清空按钮', (name) => {
  async function renderPicker(attrs: Record<string, unknown>): Promise<string> {
    const value = name === 'ADatePicker' ? '2026-01-01' : ['2026-01-01', '2026-01-05'];
    const app = createSSRApp({
      render: () => h(resolveComponent(name), { value, valueFormat: 'YYYY-MM-DD', ...attrs }),
    });
    registerDefaultComponentProps(app);
    return renderToString(app);
  }

  it('使用默认配置并允许短横线属性显式关闭', async () => {
    expect(await renderPicker({})).toContain('ant-picker-clear');
    expect(await renderPicker({ 'allow-clear': false })).not.toContain('ant-picker-clear');
  });

  it('透传自定义清空按钮的无障碍名称', async () => {
    const html = await renderPicker({ allowClear: { label: '清除已选日期' } });
    expect(html).toContain('aria-label="清除已选日期"');
  });
});
