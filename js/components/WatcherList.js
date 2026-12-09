import { computed, ref } from 'vue';

/**
 * Elenco osservatori (watcher) con aggiunta/rimozione — stesso pattern su
 * Task/Issue (add-watcher / remove-watcher nel BE). Il componente non conosce
 * l'API: emette eventi, è il padre a chiamarla.
 *
 * Uso:
 *   <WatcherList :watchers="task.watchers" :users="allUsers" :busy="savingWatcher"
 *     @add="username => addWatcher(username)"
 *     @remove="username => removeWatcher(username)" />
 */
export default {
  name: 'WatcherList',
  props: {
    watchers: { type: Array, default: () => [] }, // array di username (string)
    users: { type: Array, default: () => [] },     // [{ usr_id, name }]
    busy: { type: Boolean, default: false },
  },
  emits: ['add', 'remove'],
  setup(props, { emit }) {
    const selected = ref('');

    const availableUsers = computed(() =>
      props.users.filter((u) => !props.watchers.includes(u.usr_id))
    );

    function nameFor(usrId) {
      return props.users.find((u) => u.usr_id === usrId)?.name || usrId;
    }

    function addSelected() {
      if (!selected.value) return;
      emit('add', selected.value);
      selected.value = '';
    }

    return { selected, availableUsers, nameFor, addSelected };
  },
  template: /* html */ `
    <div class="space-y-3">
      <div class="flex gap-2">
        <select v-model="selected" class="field-input" :disabled="busy || !availableUsers.length">
          <option value="">{{ availableUsers.length ? $t('watchers.add') : $t('watchers.allWatching') }}</option>
          <option v-for="u in availableUsers" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
        </select>
        <button class="btn btn-primary" :disabled="busy || !selected" @click="addSelected">{{ $t('common.add') }}</button>
      </div>

      <p v-if="!watchers.length" class="text-sm text-inksoft">{{ $t('watchers.none') }}</p>

      <ul v-else class="flex flex-wrap gap-2">
        <li
          v-for="username in watchers" :key="username"
          class="inline-flex items-center gap-2 rounded-full bg-paper border border-border pl-3 pr-1.5 py-1 text-sm"
        >
          {{ nameFor(username) }}
          <button
            class="w-5 h-5 rounded-full hover:bg-danger-light hover:text-danger flex items-center justify-center text-xs"
            :disabled="busy"
            @click="$emit('remove', username)"
          >✕</button>
        </li>
      </ul>
    </div>
  `,
};
