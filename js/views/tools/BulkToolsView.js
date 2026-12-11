import ExportPanel from './ExportPanel.js';
import ImportPanel from './ImportPanel.js';

export default {
  name: 'BulkToolsView',
  components: { ExportPanel, ImportPanel },
  template: /* html */ `
    <div class="max-w-2xl">
      <h1 class="font-display font-semibold text-xl text-ink mb-1">{{ $t('tools.title') }}</h1>
      <p class="text-sm text-inksoft mb-5">{{ $t('tools.subtitle') }}</p>

      <div class="space-y-5">
        <ExportPanel />
        <ImportPanel />
      </div>
    </div>
  `,
};
