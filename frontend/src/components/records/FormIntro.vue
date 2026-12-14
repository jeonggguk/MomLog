<script setup>
import { inject } from 'vue'

// 기록 페이지가 수정 중일 때만 내려 준다. 새 기록에는 없다.
const editor = inject('recordEditor', null)
</script>

<template>
  <div class="form-card-head">
    <slot name="save" />
    <!-- 연필로 연 저장된 기록에서만 저장 오른쪽에 삭제를 둔다. -->
    <button
      v-if="editor?.canDelete"
      class="record-delete"
      type="button"
      :disabled="editor.busy"
      @click="editor.remove()"
    >
      <svg class="record-save-icon" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.15" fill="none" stroke="currentColor" stroke-width="1.7" />
        <path d="M6.05 6.05 9.95 9.95M9.95 6.05 6.05 9.95" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      </svg>
      {{ editor.deleting ? '삭제 중' : '기록 삭제' }}
    </button>
  </div>
</template>
